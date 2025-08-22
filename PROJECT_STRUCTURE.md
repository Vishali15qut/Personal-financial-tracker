# Personal Finance Manager - Project Structure

## Overview
This is a full-stack Personal Finance Manager (PFM) application built with Node.js, Express, MongoDB, and React.js. The application provides comprehensive financial management features including income tracking, expense management, budget planning, and savings goal tracking.

## Project Structure

```
FM/
├── backend/                          # Backend API Server
│   ├── config/                       # Configuration files
│   │   └── database.js              # MongoDB connection setup
│   ├── controllers/                  # Route controllers
│   │   ├── authController.js        # Authentication logic
│   │   ├── incomeController.js      # Income CRUD operations
│   │   ├── expenseController.js     # Expense CRUD operations
│   │   ├── budgetController.js      # Budget management
│   │   └── goalController.js        # Savings goals
│   ├── middleware/                   # Custom middleware
│   │   ├── auth.js                  # JWT authentication
│   │   └── errorHandler.js          # Error handling
│   ├── models/                       # MongoDB schemas
│   │   ├── User.js                  # User model
│   │   ├── Income.js                # Income model
│   │   ├── Expense.js               # Expense model
│   │   ├── Budget.js                # Budget model
│   │   └── Goal.js                  # Goal model
│   ├── routes/                       # API routes
│   │   ├── auth.js                  # Authentication routes
│   │   ├── income.js                # Income routes
│   │   ├── expenses.js              # Expense routes
│   │   ├── budget.js                # Budget routes
│   │   └── goals.js                 # Goal routes
│   ├── tests/                        # Test files
│   │   ├── auth.test.js             # Authentication tests
│   │   └── setup.js                 # Test configuration
│   ├── .env.example                  # Environment variables template
│   ├── env.example                   # Environment variables template
│   ├── jest.config.js               # Jest test configuration
│   ├── package.json                 # Backend dependencies
│   └── server.js                    # Main server file
│
├── frontend/                         # React Frontend Application
│   ├── public/                       # Static files
│   │   ├── index.html               # Main HTML file
│   │   └── manifest.json            # PWA manifest
│   ├── src/                          # Source code
│   │   ├── components/              # Reusable components
│   │   │   ├── auth/                # Authentication components
│   │   │   │   └── PrivateRoute.js  # Protected route wrapper
│   │   │   └── layout/              # Layout components
│   │   │       └── Navbar.js        # Navigation bar
│   │   ├── context/                 # React context
│   │   │   └── AuthContext.js       # Authentication context
│   │   ├── pages/                   # Page components
│   │   │   ├── auth/                # Authentication pages
│   │   │   │   ├── Login.js         # Login page
│   │   │   │   └── Register.js      # Registration page
│   │   │   ├── Dashboard.js         # Main dashboard
│   │   │   ├── Income.js            # Income management
│   │   │   ├── Expenses.js          # Expense tracking
│   │   │   ├── Budget.js            # Budget management
│   │   │   ├── Goals.js             # Savings goals
│   │   │   └── Profile.js           # User profile
│   │   ├── App.js                   # Main app component
│   │   ├── index.js                 # App entry point
│   │   └── index.css                # Global styles
│   ├── env.example                   # Environment variables template
│   └── package.json                 # Frontend dependencies
│
├── .github/                          # GitHub configuration
│   └── workflows/                    # GitHub Actions
│       └── ci-cd.yml                # CI/CD pipeline
│
├── README.md                         # Project documentation
├── PROJECT_STRUCTURE.md              # This file
└── .gitignore                        # Git ignore rules
```

## Backend Architecture

### Models (MongoDB Schemas)
- **User**: Authentication and user profile data
- **Income**: Income records with categories and sources
- **Expense**: Expense records with categories and payment methods
- **Budget**: Monthly budget settings by category
- **Goal**: Savings goals with progress tracking

### Controllers
- **authController**: User registration, login, profile management
- **incomeController**: Income CRUD operations and analytics
- **expenseController**: Expense CRUD operations and analytics
- **budgetController**: Budget management and utilization tracking
- **goalController**: Goal management and progress tracking

### Middleware
- **auth**: JWT token validation and user authentication
- **errorHandler**: Centralized error handling and response formatting

### Routes
- **/api/auth**: Authentication endpoints
- **/api/income**: Income management endpoints
- **/api/expenses**: Expense management endpoints
- **/api/budget**: Budget management endpoints
- **/api/goals**: Goal management endpoints

## Frontend Architecture

### Components
- **PrivateRoute**: Route protection for authenticated users
- **Navbar**: Main navigation with user menu
- **AuthContext**: Global authentication state management

### Pages
- **Dashboard**: Financial overview with charts and analytics
- **Income**: Income management interface
- **Expenses**: Expense tracking interface
- **Budget**: Budget setup and monitoring
- **Goals**: Savings goal tracking
- **Profile**: User profile management

### Features
- **Authentication**: JWT-based login/registration
- **Responsive Design**: Bootstrap-based UI
- **Charts**: Chart.js integration for data visualization
- **Form Validation**: React Hook Form integration
- **Toast Notifications**: React Toastify for user feedback

## Key Features

### 1. Income Management
- Track multiple income sources
- Categorize income (Salary, Freelance, Investment, etc.)
- Income analytics and reporting
- Recurring income tracking

### 2. Expense Tracking
- Comprehensive expense categories
- Payment method tracking
- Essential vs non-essential expenses
- Expense analytics and trends

### 3. Budget Management
- Monthly budget by category
- Budget vs actual spending tracking
- Budget utilization alerts
- Budget rollover settings

### 4. Savings Goals
- Goal creation and tracking
- Progress visualization
- Milestone achievements
- Goal categories and priorities

### 5. Dashboard Analytics
- Financial overview
- Income vs expense charts
- Budget utilization progress
- Recent transactions
- Savings rate calculation

## Technology Stack

### Backend
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **MongoDB**: Database
- **Mongoose**: ODM for MongoDB
- **JWT**: Authentication
- **bcryptjs**: Password hashing
- **express-validator**: Input validation
- **Jest**: Testing framework

### Frontend
- **React.js**: UI library
- **React Router**: Client-side routing
- **Bootstrap**: CSS framework
- **Chart.js**: Data visualization
- **Axios**: HTTP client
- **React Hook Form**: Form management
- **React Toastify**: Notifications

### DevOps
- **GitHub Actions**: CI/CD pipeline
- **Docker**: Containerization (planned)
- **AWS EC2**: Deployment (planned)

## Security Features
- JWT-based authentication
- Password hashing with bcrypt
- Input validation and sanitization
- CORS configuration
- Helmet.js security headers
- Rate limiting (planned)

## Testing Strategy
- Unit tests for controllers
- Integration tests for API endpoints
- Frontend component testing
- E2E testing (planned)

## Deployment
- **Development**: Local development with hot reload
- **Staging**: Automated deployment from develop branch
- **Production**: Automated deployment from main branch
- **AWS EC2**: Production hosting (planned)

## Future Enhancements
- Mobile app (React Native)
- Advanced analytics and reporting
- Export functionality (PDF, Excel)
- Email notifications
- Multi-currency support
- Bank account integration
- Investment tracking
- Tax reporting features
