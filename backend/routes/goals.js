const express = require('express');
const { body } = require('express-validator');
const {
  getGoals,
  getGoal,
  createGoal,
  updateGoal,
  deleteGoal,
  addContribution,
  getGoalAnalytics
} = require('../controllers/goalController');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Validation middleware
const validateGoal = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('targetAmount')
    .isFloat({ min: 0 })
    .withMessage('Target amount must be a positive number'),
  body('targetDate')
    .isISO8601()
    .withMessage('Invalid target date format'),
  body('category')
    .optional()
    .isIn(['Emergency Fund', 'Vacation', 'Home', 'Vehicle', 'Education', 'Wedding', 'Retirement', 'Investment', 'Other'])
    .withMessage('Invalid category'),
  body('priority')
    .optional()
    .isIn(['Low', 'Medium', 'High', 'Critical'])
    .withMessage('Invalid priority'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('currency')
    .optional()
    .isIn(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])
    .withMessage('Invalid currency'),
  body('color')
    .optional()
    .matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Color must be a valid hex color')
];

const validateContribution = [
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Contribution amount must be a positive number')
];

// Apply authentication middleware to all routes
router.use(protect);

// Routes
router.route('/')
  .get(asyncHandler(getGoals))
  .post(validateGoal, asyncHandler(createGoal));

// Place analytics before dynamic :id route
router.get('/analytics', asyncHandler(getGoalAnalytics));

router.route('/:id')
  .get(asyncHandler(getGoal))
  .put(validateGoal, asyncHandler(updateGoal))
  .delete(asyncHandler(deleteGoal));

router.post('/:id/contribute', validateContribution, asyncHandler(addContribution));

module.exports = router;
