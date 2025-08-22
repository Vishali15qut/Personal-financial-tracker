const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Income title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Salary',
      'Freelance',
      'Investment',
      'Business',
      'Rental',
      'Bonus',
      'Other'
    ]
  },
  source: {
    type: String,
    required: [true, 'Income source is required'],
    trim: true,
    maxlength: [100, 'Source cannot be more than 100 characters']
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now
  },
  frequency: {
    type: String,
    enum: ['One-time', 'Weekly', 'Bi-weekly', 'Monthly', 'Quarterly', 'Yearly'],
    default: 'One-time'
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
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

// Virtual for formatted amount
incomeSchema.virtual('formattedAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.amount);
});

// Virtual for month and year
incomeSchema.virtual('month').get(function() {
  return this.date.getMonth() + 1;
});

incomeSchema.virtual('year').get(function() {
  return this.date.getFullYear();
});

// Indexes for better query performance
incomeSchema.index({ user: 1, date: -1 });
incomeSchema.index({ user: 1, category: 1 });
incomeSchema.index({ user: 1, 'date': -1, category: 1 });

// Pre-save middleware to ensure currency matches user preference
incomeSchema.pre('save', async function(next) {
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
  // Keep isRecurring consistent with frequency
  if (this.frequency) {
    this.isRecurring = this.frequency !== 'One-time';
  }
  next();
});

// Static method to get total income for a user in a date range
incomeSchema.statics.getTotalIncome = async function(userId, startDate, endDate) {
  const result = await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);
  
  return result.length > 0 ? result[0] : { total: 0, count: 0 };
};

// Static method to get income by category
incomeSchema.statics.getIncomeByCategory = async function(userId, startDate, endDate) {
  return await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { total: -1 }
    }
  ]);
};

// Instance method to duplicate income record
incomeSchema.methods.duplicate = function() {
  const duplicate = new this.constructor({
    ...this.toObject(),
    _id: undefined,
    date: new Date(),
    createdAt: undefined,
    updatedAt: undefined
  });
  return duplicate;
};

module.exports = mongoose.model('Income', incomeSchema);
