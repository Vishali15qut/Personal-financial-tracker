# Personal Finance Manager (PFM)

A full-stack web application for managing personal finances with income tracking, expense management, budget planning, and savings goals.

## 🚀 Features

- **Income Management**: Track and categorize income sources
- **Expense Tracking**: Monitor expenses with categories (Food, Transport, Rent, etc.)
- **Budget Setup**: Set monthly budgets by category
- **Savings Goal Tracker**: Create and track progress towards financial goals
- **Dashboard Analytics**: Visual summaries with charts and progress indicators
- **JWT Authentication**: Secure user authentication and authorization

## 🛠️ Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT for authentication
- bcrypt for password hashing

### Frontend
- React.js with functional components and hooks
- Axios for API calls
- React Router for navigation
- Chart.js for data visualization
- Bootstrap for styling

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd FM
```

### 2. Install Dependencies
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Configuration
Create `.env` files in both backend and frontend directories:

**Backend (.env)**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/pfm_db
JWT_SECRET=your_jwt_secret_key_here
NODE_ENV=development
```

**Frontend (.env)**
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Start the Application
```bash
# Start backend server (from backend directory)
npm run dev

# Start frontend (from frontend directory, in a new terminal)
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 👤 Test Credentials

- **Username**: demo@example.com
- **Password**: demo123

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Income
- `GET /api/income` - Get all income records
- `POST /api/income` - Create new income record
- `PUT /api/income/:id` - Update income record
- `DELETE /api/income/:id` - Delete income record

### Expenses
- `GET /api/expenses` - Get all expense records
- `POST /api/expenses` - Create new expense record
- `PUT /api/expenses/:id` - Update expense record
- `DELETE /api/expenses/:id` - Delete expense record

### Budget
- `GET /api/budget` - Get budget settings
- `POST /api/budget` - Create budget setting
- `PUT /api/budget/:id` - Update budget setting
- `DELETE /api/budget/:id` - Delete budget setting

### Goals
- `GET /api/goals` - Get all savings goals
- `POST /api/goals` - Create new savings goal
- `PUT /api/goals/:id` - Update savings goal
- `DELETE /api/goals/:id` - Delete savings goal

## 🏗️ Project Structure

```
FM/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   └── App.js
│   └── package.json
├── .github/
│   └── workflows/
└── README.md
```

## 🚀 Deployment

### AWS EC2 Deployment
The application is configured for deployment on AWS EC2:

1. **Backend Deployment**:
   - Deploy to EC2 instance
   - Configure environment variables
   - Use PM2 for process management

2. **Frontend Deployment**:
   - Build production version
   - Serve static files via Nginx
   - Configure reverse proxy

### GitHub Actions CI/CD
The repository includes GitHub Actions workflow for:
- Automated testing
- Dependency installation
- Build verification
- Deployment to staging/production

## 📈 Monitoring & Analytics

- Real-time expense tracking
- Monthly budget vs actual spending
- Savings goal progress visualization
- Income vs expense charts
- Category-wise spending analysis

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Protected API routes
- Input validation and sanitization
- CORS configuration

## 🧪 Testing

```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
cd frontend
npm test
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🤝 Support

For support and questions:
- Create an issue in the repository
- Contact the development team

## 📊 SysML Model Diagrams

### Requirements Diagram
[Placeholder for Requirements Diagram - to be generated]

### Block Definition Diagram (BDD)
[Placeholder for BDD - to be generated]

### Parametric Diagram
[Placeholder for Parametric Diagram - to be generated]

---

**Note**: This application is designed for personal use and educational purposes. For production use, additional security measures and compliance considerations should be implemented.
