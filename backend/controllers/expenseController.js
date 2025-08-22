const Expense = require('../models/Expense');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all expense records
// @route   GET /api/expenses
// @access  Private
const getExpenses = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Expense.countDocuments({ user: req.user._id });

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

  // Filter by essential expenses
  if (req.query.isEssential !== undefined) {
    query.isEssential = req.query.isEssential === 'true';
  }

  const expenses = await Expense.find(query)
    .sort({ date: -1, createdAt: -1 })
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
    count: expenses.length,
    pagination,
    data: expenses
  });
});

// @desc    Get single expense record
// @route   GET /api/expenses/:id
// @access  Private
const getExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({
      success: false,
      message: 'Expense record not found'
    });
  }

  // Check ownership
  if (expense.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this expense record'
    });
  }

  res.json({
    success: true,
    data: expense
  });
});

// @desc    Create new expense record
// @route   POST /api/expenses
// @access  Private
const createExpense = asyncHandler(async (req, res) => {
  const payload = { ...req.body, user: req.user._id };
  // Normalize empty budgetId to undefined to avoid ObjectId cast errors
  if (!payload.budgetId) {
    delete payload.budgetId;
  }
  const expense = await Expense.create(payload);

  res.status(201).json({
    success: true,
    data: expense
  });
});

// @desc    Update expense record
// @route   PUT /api/expenses/:id
// @access  Private
const updateExpense = asyncHandler(async (req, res) => {
  let expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({
      success: false,
      message: 'Expense record not found'
    });
  }

  // Check ownership
  if (expense.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to update this expense record'
    });
  }

  const updatePayload = { ...req.body };
  if (!updatePayload.budgetId) {
    delete updatePayload.budgetId;
  }
  expense = await Expense.findByIdAndUpdate(req.params.id, updatePayload, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: expense
  });
});

// @desc    Delete expense record
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({
      success: false,
      message: 'Expense record not found'
    });
  }

  // Check ownership
  if (expense.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this expense record'
    });
  }

  await expense.deleteOne();

  res.json({
    success: true,
    message: 'Expense record deleted successfully'
  });
});

// @desc    Get expense analytics
// @route   GET /api/expenses/analytics
// @access  Private
const getExpenseAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const end = endDate ? new Date(endDate) : new Date();

  // Get total expenses
  const totalExpenses = await Expense.getTotalExpenses(req.user._id, start, end);

  // Get expenses by category
  const expensesByCategory = await Expense.getExpensesByCategory(req.user._id, start, end);

  // Get daily expenses
  const dailyExpenses = await Expense.getDailyExpenses(req.user._id, start, end);

  // Get top spending categories
  const topCategories = await Expense.aggregate([
    {
      $match: {
        user: req.user._id,
        date: { $gte: start, $lte: end }
      }
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        average: { $avg: '$amount' }
      }
    },
    {
      $sort: { total: -1 }
    },
    {
      $limit: 5
    }
  ]);

  // Get essential vs non-essential expenses
  const essentialBreakdown = await Expense.aggregate([
    {
      $match: {
        user: req.user._id,
        date: { $gte: start, $lte: end }
      }
    },
    {
      $group: {
        _id: '$isEssential',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      totalExpenses,
      expensesByCategory,
      dailyExpenses,
      topCategories,
      essentialBreakdown,
      period: {
        start,
        end
      }
    }
  });
});

// @desc    Duplicate expense record
// @route   POST /api/expenses/:id/duplicate
// @access  Private
const duplicateExpense = asyncHandler(async (req, res) => {
  // Ensure we fetch only from the current user's documents
  const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });

  if (!expense) {
    return res.status(404).json({
      success: false,
      message: 'Expense record not found'
    });
  }

  // Explicitly construct the duplicate to avoid immutable fields and casting issues
  const duplicatedExpense = await Expense.create({
    user: req.user._id,
    title: expense.title,
    amount: expense.amount,
    currency: expense.currency,
    category: expense.category,
    subcategory: expense.subcategory,
    date: new Date(),
    paymentMethod: expense.paymentMethod,
    description: expense.description,
    location: expense.location,
    isRecurring: expense.isRecurring,
    recurringFrequency: expense.recurringFrequency,
    tags: Array.isArray(expense.tags) ? [...expense.tags] : [],
    attachments: Array.isArray(expense.attachments)
      ? expense.attachments.map(a => ({ filename: a.filename, url: a.url, uploadedAt: a.uploadedAt || new Date() }))
      : [],
    isEssential: expense.isEssential,
    budgetId: expense.budgetId || undefined
  });

  res.status(201).json({
    success: true,
    data: duplicatedExpense
  });
});

module.exports = {
  getExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseAnalytics,
  duplicateExpense
};
