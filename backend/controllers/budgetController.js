const Budget = require('../models/Budget');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all budget records
// @route   GET /api/budget
// @access  Private
const getBudgets = asyncHandler(async (req, res) => {
  const budgets = await Budget.find({ user: req.user._id, isActive: true })
    .sort({ category: 1 });

  res.json({
    success: true,
    count: budgets.length,
    data: budgets
  });
});

// @desc    Get single budget record
// @route   GET /api/budget/:id
// @access  Private
const getBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findById(req.params.id);

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget record not found'
    });
  }

  if (budget.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this budget record'
    });
  }

  res.json({
    success: true,
    data: budget
  });
});

// @desc    Create new budget record
// @route   POST /api/budget
// @access  Private
const toTitleCase = (value) => {
  if (!value || typeof value !== 'string') return value;
  const lower = value.toLowerCase();
  switch (lower) {
    case 'weekly': return 'Weekly';
    case 'monthly': return 'Monthly';
    case 'quarterly': return 'Quarterly';
    case 'yearly': return 'Yearly';
    default: return value;
  }
};

const createBudget = asyncHandler(async (req, res) => {
  const payload = { ...req.body, user: req.user._id };
  if (payload.period) {
    payload.period = toTitleCase(payload.period);
  }
  const budget = await Budget.create(payload);

  res.status(201).json({
    success: true,
    data: budget
  });
});

// @desc    Update budget record
// @route   PUT /api/budget/:id
// @access  Private
const updateBudget = asyncHandler(async (req, res) => {
  let budget = await Budget.findById(req.params.id);

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget record not found'
    });
  }

  if (budget.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to update this budget record'
    });
  }

  const updatePayload = { ...req.body };
  if (updatePayload.period) {
    updatePayload.period = toTitleCase(updatePayload.period);
  }
  budget = await Budget.findByIdAndUpdate(req.params.id, updatePayload, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: budget
  });
});

// @desc    Delete budget record
// @route   DELETE /api/budget/:id
// @access  Private
const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findById(req.params.id);

  if (!budget) {
    return res.status(404).json({
      success: false,
      message: 'Budget record not found'
    });
  }

  if (budget.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this budget record'
    });
  }

  await budget.deleteOne();

  res.json({
    success: true,
    message: 'Budget record deleted successfully'
  });
});

// @desc    Get budget utilization
// @route   GET /api/budget/utilization
// @access  Private
const getBudgetUtilization = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const end = endDate ? new Date(endDate) : new Date();

  const utilization = await Budget.getBudgetUtilization(req.user._id, start, end);

  res.json({
    success: true,
    data: {
      utilization,
      period: { start, end }
    }
  });
});

module.exports = {
  getBudgets,
  getBudget,
  createBudget,
  updateBudget,
  deleteBudget,
  getBudgetUtilization
};
