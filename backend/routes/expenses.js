const express = require('express');
const { body } = require('express-validator');
const {
  getExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseAnalytics,
  duplicateExpense
} = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Validation middleware
const validateExpense = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('category')
    .isIn(['Food', 'Transport', 'Rent', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Education', 'Insurance', 'Travel', 'Subscriptions', 'Other'])
    .withMessage('Invalid category'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('paymentMethod')
    .optional()
    .isIn(['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Digital Wallet', 'Other'])
    .withMessage('Invalid payment method'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('currency')
    .optional()
    .isIn(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])
    .withMessage('Invalid currency')
];

// Apply authentication middleware to all routes
router.use(protect);

// Routes
router.route('/')
  .get(asyncHandler(getExpenses))
  .post(validateExpense, asyncHandler(createExpense));

// Place analytics before dynamic :id route to avoid route conflicts
router.get('/analytics', asyncHandler(getExpenseAnalytics));

router.route('/:id')
  .get(asyncHandler(getExpense))
  .put(validateExpense, asyncHandler(updateExpense))
  .delete(asyncHandler(deleteExpense));

router.post('/:id/duplicate', asyncHandler(duplicateExpense));

module.exports = router;
