const Goal = require('../models/Goal');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all goal records
// @route   GET /api/goals
// @access  Private
const getGoals = asyncHandler(async (req, res) => {
  const goals = await Goal.find({ user: req.user._id })
    .sort({ priority: -1, targetDate: 1 });

  res.json({
    success: true,
    count: goals.length,
    data: goals
  });
});

// @desc    Get single goal record
// @route   GET /api/goals/:id
// @access  Private
const getGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({
      success: false,
      message: 'Goal record not found'
    });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this goal record'
    });
  }

  res.json({
    success: true,
    data: goal
  });
});

// @desc    Create new goal record
// @route   POST /api/goals
// @access  Private
const createGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.create({
    ...req.body,
    user: req.user._id
  });

  res.status(201).json({
    success: true,
    data: goal
  });
});

// @desc    Update goal record
// @route   PUT /api/goals/:id
// @access  Private
const updateGoal = asyncHandler(async (req, res) => {
  let goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({
      success: false,
      message: 'Goal record not found'
    });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to update this goal record'
    });
  }

  goal = await Goal.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: goal
  });
});

// @desc    Delete goal record
// @route   DELETE /api/goals/:id
// @access  Private
const deleteGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({
      success: false,
      message: 'Goal record not found'
    });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this goal record'
    });
  }

  await goal.deleteOne();

  res.json({
    success: true,
    message: 'Goal record deleted successfully'
  });
});

// @desc    Add contribution to goal
// @route   POST /api/goals/:id/contribute
// @access  Private
const addContribution = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  const goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({
      success: false,
      message: 'Goal record not found'
    });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to contribute to this goal'
    });
  }

  await goal.addContribution(amount);

  res.json({
    success: true,
    data: goal
  });
});

// @desc    Get goal analytics
// @route   GET /api/goals/analytics
// @access  Private
const getGoalAnalytics = asyncHandler(async (req, res) => {
  const totalGoals = await Goal.getTotalGoals(req.user._id);
  const goalsByCategory = await Goal.getGoalsByCategory(req.user._id);
  const overdueGoals = await Goal.getOverdueGoals(req.user._id);

  res.json({
    success: true,
    data: {
      totalGoals,
      goalsByCategory,
      overdueGoals
    }
  });
});

module.exports = {
  getGoals,
  getGoal,
  createGoal,
  updateGoal,
  deleteGoal,
  addContribution,
  getGoalAnalytics
};
