const express = require('express');
const { body } = require('express-validator');
const {
  getBudgets,
  getBudget,
  createBudget,
  updateBudget,
  deleteBudget,
  getBudgetUtilization
} = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Validation middleware
const validateBudget = [
  body('category')
    .isIn(['Food', 'Transport', 'Rent', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Education', 'Insurance', 'Travel', 'Subscriptions', 'Other'])
    .withMessage('Invalid category'),
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('period')
    .optional()
    .isIn(['Weekly', 'Monthly', 'Quarterly', 'Yearly'])
    .withMessage('Invalid period'),
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid start date format'),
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

// Apply authentication middleware to all routes
router.use(protect);

// Routes
router.route('/')
  .get(asyncHandler(getBudgets))
  .post(validateBudget, asyncHandler(createBudget));

// Place utilization before dynamic :id route
router.get('/utilization', asyncHandler(getBudgetUtilization));

router.route('/:id')
  .get(asyncHandler(getBudget))
  .put(validateBudget, asyncHandler(updateBudget))
  .delete(asyncHandler(deleteBudget));

module.exports = router;
