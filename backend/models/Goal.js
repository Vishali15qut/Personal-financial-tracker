const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Goal title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  targetAmount: {
    type: Number,
    required: [true, 'Target amount is required'],
    min: [0, 'Target amount cannot be negative']
  },
  currentAmount: {
    type: Number,
    default: 0,
    min: [0, 'Current amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
  },
  targetDate: {
    type: Date,
    required: [true, 'Target date is required']
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  category: {
    type: String,
    enum: [
      'Emergency Fund',
      'Vacation',
      'Home',
      'Vehicle',
      'Education',
      'Wedding',
      'Retirement',
      'Investment',
      'Other'
    ],
    default: 'Other'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['Active', 'Paused', 'Completed', 'Cancelled'],
    default: 'Active'
  },
  color: {
    type: String,
    default: '#28a745',
    match: [/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color']
  },
  icon: {
    type: String,
    default: '🎯'
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringAmount: {
    type: Number,
    min: [0, 'Recurring amount cannot be negative']
  },
  recurringFrequency: {
    type: String,
    enum: ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly'],
    default: 'Monthly'
  },
  milestones: [{
    amount: {
      type: Number,
      required: true,
      min: [0, 'Milestone amount cannot be negative']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Milestone description cannot be more than 200 characters']
    },
    achieved: {
      type: Boolean,
      default: false
    },
    achievedDate: Date
  }],
  notes: [{
    content: {
      type: String,
      trim: true,
      maxlength: [1000, 'Note content cannot be more than 1000 characters']
    },
    date: {
      type: Date,
      default: Date.now
    }
  }],
  attachments: [{
    filename: String,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted amounts
goalSchema.virtual('formattedTargetAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.targetAmount);
});

goalSchema.virtual('formattedCurrentAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.currentAmount);
});

// Virtual for progress percentage
goalSchema.virtual('progressPercentage').get(function() {
  if (this.targetAmount === 0) return 0;
  return Math.min(100, (this.currentAmount / this.targetAmount) * 100);
});

// Virtual for remaining amount
goalSchema.virtual('remainingAmount').get(function() {
  return Math.max(0, this.targetAmount - this.currentAmount);
});

// Virtual for formatted remaining amount
goalSchema.virtual('formattedRemainingAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.remainingAmount);
});

// Virtual for days remaining
goalSchema.virtual('daysRemaining').get(function() {
  const today = new Date();
  const targetDate = new Date(this.targetDate);
  const diffTime = targetDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
});

// Virtual for goal status based on progress and time
goalSchema.virtual('goalStatus').get(function() {
  if (this.status === 'Completed') return 'completed';
  if (this.status === 'Cancelled') return 'cancelled';
  if (this.status === 'Paused') return 'paused';
  
  const progress = this.progressPercentage;
  const daysRemaining = this.daysRemaining;
  
  if (progress >= 100) return 'completed';
  if (daysRemaining <= 0) return 'overdue';
  if (progress >= 75) return 'on-track';
  if (progress >= 50) return 'moderate';
  if (progress >= 25) return 'needs-attention';
  return 'at-risk';
});

// Indexes for better query performance
goalSchema.index({ user: 1, status: 1 });
goalSchema.index({ user: 1, targetDate: 1 });
goalSchema.index({ user: 1, category: 1 });
goalSchema.index({ user: 1, priority: 1 });

// Compound indexes
goalSchema.index({ user: 1, status: 1, targetDate: 1 });

// Pre-save middleware to ensure currency matches user preference
goalSchema.pre('save', async function(next) {
  if (!this.currency) {
    try {
      const User = mongoose.model('User');
      const user = await User.findById(this.user);
      if (user) {
        this.currency = user.currency;
      }
    } catch (error) {
      // Continue with default currency if user lookup fails
    }
  }
  
  // Check and update milestones
  if (this.milestones && this.milestones.length > 0) {
    this.milestones.forEach(milestone => {
      if (!milestone.achieved && this.currentAmount >= milestone.amount) {
        milestone.achieved = true;
        milestone.achievedDate = new Date();
      }
    });
  }
  
  // Auto-complete goal if target is reached
  if (this.currentAmount >= this.targetAmount && this.status === 'Active') {
    this.status = 'Completed';
  }
  
  next();
});

// Static method to get total goals for a user
goalSchema.statics.getTotalGoals = async function(userId) {
  const result = await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        status: { $in: ['Active', 'Paused'] }
      }
    },
    {
      $group: {
        _id: null,
        totalTarget: { $sum: '$targetAmount' },
        totalCurrent: { $sum: '$currentAmount' },
        count: { $sum: 1 }
      }
    }
  ]);
  
  return result.length > 0 ? result[0] : { totalTarget: 0, totalCurrent: 0, count: 0 };
};

// Static method to get goals by category
goalSchema.statics.getGoalsByCategory = async function(userId) {
  return await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        status: { $in: ['Active', 'Paused'] }
      }
    },
    {
      $group: {
        _id: '$category',
        totalTarget: { $sum: '$targetAmount' },
        totalCurrent: { $sum: '$currentAmount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { totalTarget: -1 }
    }
  ]);
};

// Static method to get overdue goals
goalSchema.statics.getOverdueGoals = async function(userId) {
  return await this.find({
    user: userId,
    status: { $in: ['Active', 'Paused'] },
    targetDate: { $lt: new Date() }
  }).sort({ targetDate: 1 });
};

// Instance method to add contribution
goalSchema.methods.addContribution = function(amount) {
  if (amount <= 0) {
    throw new Error('Contribution amount must be positive');
  }
  
  this.currentAmount += amount;
  
  // Add note about contribution
  this.notes.push({
    content: `Added contribution of ${new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: this.currency
    }).format(amount)}`
  });
  
  return this.save();
};

// Instance method to get next milestone
goalSchema.methods.getNextMilestone = function() {
  if (!this.milestones || this.milestones.length === 0) {
    return null;
  }
  
  const unachievedMilestones = this.milestones
    .filter(m => !m.achieved)
    .sort((a, b) => a.amount - b.amount);
  
  return unachievedMilestones.length > 0 ? unachievedMilestones[0] : null;
};

// Instance method to duplicate goal
goalSchema.methods.duplicate = function() {
  const duplicate = new this.constructor({
    ...this.toObject(),
    _id: undefined,
    currentAmount: 0,
    startDate: new Date(),
    status: 'Active',
    notes: [],
    attachments: [],
    createdAt: undefined,
    updatedAt: undefined
  });
  
  // Reset milestones
  if (duplicate.milestones) {
    duplicate.milestones.forEach(milestone => {
      milestone.achieved = false;
      milestone.achievedDate = undefined;
    });
  }
  
  return duplicate;
};

module.exports = mongoose.model('Goal', goalSchema);
