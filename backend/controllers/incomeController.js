const Income = require('../models/Income');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all income records
// @route   GET /api/income
// @access  Private
const getIncomes = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Income.countDocuments({ user: req.user._id });

  // Build query
  let query = { user: req.user._id };

  // Filter by category
  if (req.query.category) {
    query.category = req.query.category;
  }

  // Filter by date range
  if (req.query.startDate && req.query.endDate) {
    query.date = {
      $gte: new Date(req.query.startDate),
      $lte: new Date(req.query.endDate)
    };
  }

  // Filter by amount range
  if (req.query.minAmount || req.query.maxAmount) {
    query.amount = {};
    if (req.query.minAmount) query.amount.$gte = parseFloat(req.query.minAmount);
    if (req.query.maxAmount) query.amount.$lte = parseFloat(req.query.maxAmount);
  }

  const incomes = await Income.find(query)
    .sort({ date: -1 })
    .limit(limit)
    .skip(startIndex);

  // Pagination result
  const pagination = {};

  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit
    };
  }

  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit
    };
  }

  res.json({
    success: true,
    count: incomes.length,
    pagination,
    data: incomes
  });
});

// @desc    Get single income record
// @route   GET /api/income/:id
// @access  Private
const getIncome = asyncHandler(async (req, res) => {
  const income = await Income.findById(req.params.id);

  if (!income) {
    return res.status(404).json({
      success: false,
      message: 'Income record not found'
    });
  }

  // Check ownership
  if (income.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this income record'
    });
  }

  res.json({
    success: true,
    data: income
  });
});

// @desc    Create new income record
// @route   POST /api/income
// @access  Private
const createIncome = asyncHandler(async (req, res) => {
  // Enforce isRecurring from frequency
  const payload = {
    ...req.body,
    isRecurring: req.body.frequency ? req.body.frequency !== 'One-time' : !!req.body.isRecurring,
    user: req.user._id
  };
  const income = await Income.create(payload);

  res.status(201).json({
    success: true,
    data: income
  });
});

// @desc    Update income record
// @route   PUT /api/income/:id
// @access  Private
const updateIncome = asyncHandler(async (req, res) => {
  let income = await Income.findById(req.params.id);

  if (!income) {
    return res.status(404).json({
      success: false,
      message: 'Income record not found'
    });
  }

  // Check ownership
  if (income.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to update this income record'
    });
  }

  // Ensure server enforces isRecurring from frequency if provided
  const updatePayload = { ...req.body };
  if (Object.prototype.hasOwnProperty.call(updatePayload, 'frequency')) {
    updatePayload.isRecurring = updatePayload.frequency !== 'One-time';
  }

  income = await Income.findByIdAndUpdate(req.params.id, updatePayload, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: income
  });
});

// @desc    Delete income record
// @route   DELETE /api/income/:id
// @access  Private
const deleteIncome = asyncHandler(async (req, res) => {
  const income = await Income.findById(req.params.id);

  if (!income) {
    return res.status(404).json({
      success: false,
      message: 'Income record not found'
    });
  }

  // Check ownership
  if (income.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this income record'
    });
  }

  await income.deleteOne();

  res.json({
    success: true,
    message: 'Income record deleted successfully'
  });
});

// @desc    Get income analytics
// @route   GET /api/income/analytics
// @access  Private
const getIncomeAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const end = endDate ? new Date(endDate) : new Date();

  // Get total income
  const totalIncome = await Income.getTotalIncome(req.user._id, start, end);

  // Get income by category
  const incomeByCategory = await Income.getIncomeByCategory(req.user._id, start, end);

  // Get monthly income for the last 12 months
  const monthlyIncome = await Income.aggregate([
    {
      $match: {
        user: req.user._id,
        date: {
          $gte: new Date(new Date().getFullYear() - 1, 0, 1),
          $lte: new Date()
        }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' }
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1 }
    }
  ]);

  // Get top income sources
  const topSources = await Income.aggregate([
    {
      $match: {
        user: req.user._id,
        date: { $gte: start, $lte: end }
      }
    },
    {
      $group: {
        _id: '$source',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { total: -1 }
    },
    {
      $limit: 5
    }
  ]);

  res.json({
    success: true,
    data: {
      totalIncome,
      incomeByCategory,
      monthlyIncome,
      topSources,
      period: {
        start,
        end
      }
    }
  });
});

// @desc    Duplicate income record
// @route   POST /api/income/:id/duplicate
// @access  Private
const duplicateIncome = asyncHandler(async (req, res) => {
  // Fetch ensuring ownership in the query to avoid edge-case mismatches
  const income = await Income.findOne({ _id: req.params.id, user: req.user._id });

  if (!income) {
    return res.status(404).json({
      success: false,
      message: 'Income record not found'
    });
  }

  // Create a clean duplicate explicitly with whitelisted fields
  const duplicatedIncome = await Income.create({
    user: req.user._id,
    title: income.title,
    amount: income.amount,
    currency: income.currency,
    category: income.category,
    source: income.source,
    date: new Date(),
    frequency: income.frequency,
    description: income.description,
    isRecurring: income.isRecurring,
    tags: Array.isArray(income.tags) ? [...income.tags] : [],
    attachments: Array.isArray(income.attachments) ? income.attachments.map(a => ({
      filename: a.filename,
      url: a.url,
      uploadedAt: a.uploadedAt || new Date()
    })) : []
  });

  res.status(201).json({
    success: true,
    data: duplicatedIncome
  });
});

module.exports = {
  getIncomes,
  getIncome,
  createIncome,
  updateIncome,
  deleteIncome,
  getIncomeAnalytics,
  duplicateIncome
};
