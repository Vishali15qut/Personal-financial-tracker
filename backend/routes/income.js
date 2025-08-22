const express = require('express');
const { body } = require('express-validator');
const {
  getIncomes,
  getIncome,
  createIncome,
  updateIncome,
  deleteIncome,
  getIncomeAnalytics,
  duplicateIncome
} = require('../controllers/incomeController');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Validation middleware
const validateIncome = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('category')
    .isIn(['Salary', 'Freelance', 'Investment', 'Business', 'Rental', 'Bonus', 'Other'])
    .withMessage('Invalid category'),
  body('source')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Source must be between 1 and 100 characters'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('frequency')
    .optional()
    .isIn(['One-time', 'Weekly', 'Bi-weekly', 'Monthly', 'Quarterly', 'Yearly'])
    .withMessage('Invalid frequency'),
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
  .get(asyncHandler(getIncomes))
  .post(validateIncome, asyncHandler(createIncome));

// Place analytics before dynamic :id route to avoid route conflicts
router.get('/analytics', asyncHandler(getIncomeAnalytics));

router.route('/:id')
  .get(asyncHandler(getIncome))
  .put(validateIncome, asyncHandler(updateIncome))
  .delete(asyncHandler(deleteIncome));

router.post('/:id/duplicate', asyncHandler(duplicateIncome));

module.exports = router;
