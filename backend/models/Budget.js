const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Food',
      'Transport',
      'Rent',
      'Utilities',
      'Entertainment',
      'Shopping',
      'Healthcare',
      'Education',
      'Insurance',
      'Travel',
      'Subscriptions',
      'Other'
    ]
  },
  amount: {
    type: Number,
    required: [true, 'Budget amount is required'],
    min: [0, 'Budget amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
  },
  period: {
    type: String,
    enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'],
    default: 'Monthly'
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required'],
    default: Date.now
  },
  endDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  color: {
    type: String,
    default: '#007bff',
    match: [/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color']
  },
  icon: {
    type: String,
    default: '💰'
  },
  notifications: {
    enabled: {
      type: Boolean,
      default: true
    },
    threshold: {
      type: Number,
      default: 80, // percentage
      min: 0,
      max: 100
    }
  },
  rollover: {
    enabled: {
      type: Boolean,
      default: false
    },
    maxRollover: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted amount
budgetSchema.virtual('formattedAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.amount);
});

// Virtual for current month/year
budgetSchema.virtual('currentMonth').get(function() {
  return new Date().getMonth() + 1;
});

budgetSchema.virtual('currentYear').get(function() {
  return new Date().getFullYear();
});

// Virtual for budget status
budgetSchema.virtual('status').get(function() {
  // This will be calculated based on actual spending vs budget
  return 'normal'; // default status
});

// Indexes for better query performance
budgetSchema.index({ user: 1, category: 1 });
budgetSchema.index({ user: 1, isActive: 1 });
budgetSchema.index({ user: 1, startDate: -1 });

// Compound index for efficient queries
budgetSchema.index({ user: 1, category: 1, isActive: 1 });

// Pre-save middleware to ensure currency matches user preference
budgetSchema.pre('save', async function(next) {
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
  
  // Set end date if not provided
  if (!this.endDate) {
    const startDate = new Date(this.startDate);
    switch (this.period) {
      case 'Weekly':
        this.endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'Monthly':
        this.endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
        break;
      case 'Quarterly':
        this.endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 3, 0);
        break;
      case 'Yearly':
        this.endDate = new Date(startDate.getFullYear(), 11, 31);
        break;
    }
  }
  
  next();
});

// Static method to get total budget for a user
budgetSchema.statics.getTotalBudget = async function(userId) {
  const result = await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        isActive: true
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

// Static method to get budget by category
budgetSchema.statics.getBudgetByCategory = async function(userId) {
  return await this.find({
    user: userId,
    isActive: true
  }).sort({ category: 1 });
};

// Static method to get budget utilization
budgetSchema.statics.getBudgetUtilization = async function(userId, startDate, endDate) {
  const budgets = await this.find({
    user: userId,
    isActive: true
  });

  const Expense = mongoose.model('Expense');
  const utilization = [];

  for (const budget of budgets) {
    const expenses = await Expense.aggregate([
      {
        $match: {
          user: mongoose.Types.ObjectId(userId),
          category: budget.category,
          date: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' }
        }
      }
    ]);

    const spent = expenses.length > 0 ? expenses[0].total : 0;
    const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;

    utilization.push({
      budget: budget,
      spent: spent,
      remaining: Math.max(0, budget.amount - spent),
      percentage: Math.min(100, percentage),
      status: percentage > 100 ? 'over' : percentage > 80 ? 'warning' : 'normal'
    });
  }

  return utilization;
};

// Instance method to check if budget is exceeded
budgetSchema.methods.isExceeded = async function(startDate, endDate) {
  const Expense = mongoose.model('Expense');
  const expenses = await Expense.aggregate([
    {
      $match: {
        user: this.user,
        category: this.category,
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' }
      }
    }
  ]);

  const spent = expenses.length > 0 ? expenses[0].total : 0;
  return spent > this.amount;
};

// Instance method to get remaining budget
budgetSchema.methods.getRemaining = async function(startDate, endDate) {
  const Expense = mongoose.model('Expense');
  const expenses = await Expense.aggregate([
    {
      $match: {
        user: this.user,
        category: this.category,
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' }
      }
    }
  ]);

  const spent = expenses.length > 0 ? expenses[0].total : 0;
  return Math.max(0, this.amount - spent);
};

// Instance method to duplicate budget
budgetSchema.methods.duplicate = function() {
  const duplicate = new this.constructor({
    ...this.toObject(),
    _id: undefined,
    startDate: new Date(),
    endDate: undefined,
    createdAt: undefined,
    updatedAt: undefined
  });
  return duplicate;
};

module.exports = mongoose.model('Budget', budgetSchema);
