import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, ProgressBar, Spinner } from 'react-bootstrap';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement,
} from 'chart.js';
import axiosInstance from '../config/axios';
import { FaDollarSign, FaChartLine, FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement
);

const Dashboard = () => {
  const { token, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    income: { total: 0, count: 0 },
    expenses: { total: 0, count: 0 },
    budget: { total: 0, count: 0 },
    goals: { totalTarget: 0, totalCurrent: 0, count: 0 },
    recentTransactions: [],
    budgetUtilization: [],
    monthlyData: []
  });

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const config = { headers: { Authorization: `Bearer ${token}` } };
      // Fire requests in parallel, but don't fail all if one fails
      const results = await Promise.allSettled([
        axiosInstance.get('/income/analytics', config),
        axiosInstance.get('/expenses/analytics', config),
        axiosInstance.get('/budget/utilization', config),
        axiosInstance.get('/goals/analytics', config),
        axiosInstance.get('/income?limit=5', config),
        axiosInstance.get('/expenses?limit=5', config),
        // Full lists for reliable totals/graphs fallback
        axiosInstance.get('/income?limit=1000', config),
        axiosInstance.get('/expenses?limit=1000', config)
      ]);

      const incomeRes = results[0].status === 'fulfilled' ? results[0].value : null;
      const expenseRes = results[1].status === 'fulfilled' ? results[1].value : null;
      const budgetRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const goalRes = results[3].status === 'fulfilled' ? results[3].value : null;
      const recentIncomeRes = results[4].status === 'fulfilled' ? results[4].value : null;
      const recentExpenseRes = results[5].status === 'fulfilled' ? results[5].value : null;
      
      const recentTransactions = [
        ...(recentIncomeRes?.data?.data || []).map(item => ({ ...item, type: 'income' })),
        ...(recentExpenseRes?.data?.data || []).map(item => ({ ...item, type: 'expense' }))
      ]
        .sort((a, b) => {
          const ad = new Date(a.date).getTime();
          const bd = new Date(b.date).getTime();
          if (bd !== ad) return bd - ad;
          // tie-breaker: most recently created first if dates equal
          const ac = new Date(a.createdAt || a.date).getTime();
          const bc = new Date(b.createdAt || b.date).getTime();
          return bc - ac;
        })
        .slice(0, 5);

      // Fallback totals and monthly aggregation from full lists
      const incomesFull = results[6].status === 'fulfilled' ? (results[6].value?.data?.data || []) : [];
      const expensesFull = results[7].status === 'fulfilled' ? (results[7].value?.data?.data || []) : [];

      const incomeFallback = {
        total: incomesFull.reduce((sum, i) => sum + (Number(i.amount) || 0), 0),
        count: incomesFull.length
      };
      const expenseFallback = {
        total: expensesFull.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
        count: expensesFull.length
      };

      // Monthly aggregation for last 12 months from incomes list if analytics missing
      const buildMonthlyFromList = (list) => {
        const end = new Date();
        const start = new Date(end.getFullYear() - 1, end.getMonth(), 1);
        const buckets = new Map();
        list.forEach(item => {
          const d = new Date(item.date);
          if (d >= start && d <= end) {
            const key = `${d.getFullYear()}-${d.getMonth()+1}`;
            buckets.set(key, (buckets.get(key) || 0) + (Number(item.amount) || 0));
          }
        });
        // Convert to _id format used by chart
        const out = [];
        buckets.forEach((total, key) => {
          const [y, m] = key.split('-').map(n => parseInt(n, 10));
          out.push({ _id: { year: y, month: m }, total });
        });
        // Sort ascending by year, month
        out.sort((a, b) => a._id.year - b._id.year || a._id.month - b._id.month);
        return out;
      };

      const monthlyIncomeData = (incomeRes?.data?.data?.monthlyIncome && incomeRes.data.data.monthlyIncome.length > 0)
        ? incomeRes.data.data.monthlyIncome
        : buildMonthlyFromList(incomesFull);

      // Build daily income for last 30 days to show more granularity when multiple entries exist in same month
      const buildDailyFromList = (list) => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 29);
        const buckets = new Map();
        list.forEach(item => {
          const d = new Date(item.date);
          if (d >= start && d <= end) {
            const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
            buckets.set(key, (buckets.get(key) || 0) + (Number(item.amount) || 0));
          }
        });
        const keys = Array.from(buckets.keys()).sort();
        return keys.map(k => ({ date: k, total: buckets.get(k) }));
      };

      const dailyIncomeData = buildDailyFromList(incomesFull);

      setDashboardData({
        income: incomeRes?.data?.data?.totalIncome || incomeFallback,
        expenses: expenseRes?.data?.data?.totalExpenses || expenseFallback,
        budget: {
          total: (budgetRes?.data?.data?.utilization || []).reduce((sum, item) => sum + (item?.budget?.amount || 0), 0),
          count: (budgetRes?.data?.data?.utilization || []).length
        },
        goals: goalRes?.data?.data?.totalGoals || { totalTarget: 0, totalCurrent: 0, count: 0 },
        recentTransactions,
        budgetUtilization: (budgetRes?.data?.data?.utilization || []).map(item => ({
          budget: { category: item?.budget?.category, amount: item?.budget?.amount || 0 },
          spent: item?.spent || 0,
          percentage: item?.percentage || 0,
          status: item?.status || (item?.percentage > 100 ? 'over' : item?.percentage > 80 ? 'warning' : 'normal')
        })),
        monthlyData: monthlyIncomeData,
        // attach daily for chart selection
        dailyIncomeData
      });
      
    } catch (error) {
      // Only show a single error if something unexpected happened outside requests
      console.error('Dashboard data unexpected error:', error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!authLoading && token) {
    loadDashboardData();
    }
  }, [authLoading, token, loadDashboardData]);

  // Listen for expense changes to auto-refresh dashboard
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'pfm:lastExpenseChange' && !authLoading && token) {
    loadDashboardData();
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [authLoading, token, loadDashboardData]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getNetIncome = () => {
    return dashboardData.income.total - dashboardData.expenses.total;
  };

  const getSavingsRate = () => {
    if (dashboardData.income.total === 0) return 0;
    return ((getNetIncome() / dashboardData.income.total) * 100).toFixed(1);
  };

  const getGoalProgress = () => {
    if (dashboardData.goals.totalTarget === 0) return 0;
    return ((dashboardData.goals.totalCurrent / dashboardData.goals.totalTarget) * 100).toFixed(1);
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-4">Dashboard</h2>
      
      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="dashboard-card text-center">
            <Card.Body>
              <FaDollarSign className="text-success mb-2" size={30} />
              <h5>Total Income</h5>
              <h3 className="text-success">{formatCurrency(dashboardData.income.total)}</h3>
              <small className="text-muted">{dashboardData.income.count} transactions</small>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={3}>
          <Card className="dashboard-card text-center">
            <Card.Body>
              <FaChartLine className="text-danger mb-2" size={30} />
              <h5>Total Expenses</h5>
              <h3 className="text-danger">{formatCurrency(dashboardData.expenses.total)}</h3>
              <small className="text-muted">{dashboardData.expenses.count} transactions</small>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={3}>
          <Card className="dashboard-card text-center">
            <Card.Body>
              <FaCheckCircle className="text-primary mb-2" size={30} />
              <h5>Net Income</h5>
              <h3 className={getNetIncome() >= 0 ? 'text-success' : 'text-danger'}>
                {formatCurrency(getNetIncome())}
              </h3>
              <small className="text-muted">{getSavingsRate()}% savings rate</small>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={3}>
          <Card className="dashboard-card text-center">
            <Card.Body>
              <FaExclamationTriangle className="text-warning mb-2" size={30} />
              <h5>Goals Progress</h5>
              <h3 className="text-warning">{getGoalProgress()}%</h3>
              <small className="text-muted">
                {formatCurrency(dashboardData.goals.totalCurrent)} / {formatCurrency(dashboardData.goals.totalTarget)}
              </small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row className="mb-4">
        <Col md={8}>
          <Card>
            <Card.Header>
              <h5>Monthly Overview</h5>
            </Card.Header>
            <Card.Body>
              <div className="chart-container">
                <Line
                  data={{
                    labels: (dashboardData.dailyIncomeData?.length ? dashboardData.dailyIncomeData.map(i => i.date) : dashboardData.monthlyData.map(item => `${item._id.month}/${item._id.year}`)),
                    datasets: [
                      {
                        label: dashboardData.dailyIncomeData?.length ? 'Daily Income (30d)' : 'Monthly Income',
                        data: (dashboardData.dailyIncomeData?.length ? dashboardData.dailyIncomeData.map(i => i.total) : dashboardData.monthlyData.map(item => item.total)),
                        borderColor: 'rgb(75, 192, 192)',
                        backgroundColor: 'rgba(75, 192, 192, 0.5)'
                      }
                    ]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { position: 'top' },
                      title: {
                        display: true,
                        text: dashboardData.dailyIncomeData?.length ? 'Last 30 Days Income' : 'Monthly Income Trend'
                      }
                    },
                    scales: {
                      x: { ticks: { maxTicksLimit: 10 } }
                    }
                  }}
                />
              </div>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4}>
          <Card>
            <Card.Header>
              <h5>Budget Utilization</h5>
            </Card.Header>
            <Card.Body>
              {Array.isArray(dashboardData.budgetUtilization) && dashboardData.budgetUtilization.length > 0 ? (
                dashboardData.budgetUtilization.map((item, index) => (
                  item && item.budget && typeof item.budget.amount === 'number' && item.budget.category ? (
                <div key={index} className="mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <small>{item.budget.category}</small>
                        <small>{typeof item.percentage === 'number' ? item.percentage.toFixed(1) : '0.0'}%</small>
                  </div>
                  <ProgressBar 
                    variant={item.status === 'over' ? 'danger' : item.status === 'warning' ? 'warning' : 'success'}
                        now={typeof item.percentage === 'number' ? item.percentage : 0}
                  />
                  <small className="text-muted">
                    {formatCurrency(item.spent)} / {formatCurrency(item.budget.amount)}
                  </small>
                </div>
                  ) : null
                ))
              ) : (
                <div className="text-center text-muted">No budget utilization data to display.</div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Recent Transactions */}
      <Row>
        <Col md={12}>
          <Card>
            <Card.Header>
              <h5>Recent Transactions</h5>
            </Card.Header>
            <Card.Body>
              {dashboardData.recentTransactions.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Amount</th>
                        <th>Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.recentTransactions.map((transaction) => (
                        <tr key={transaction._id}>
                          <td>{new Date(transaction.date).toLocaleDateString()}</td>
                          <td>{transaction.title}</td>
                          <td>{transaction.category}</td>
                          <td className={transaction.type === 'income' ? 'text-success' : 'text-danger'}>
                            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                          </td>
                          <td>
                            <span className={`badge ${transaction.type === 'income' ? 'bg-success' : 'bg-danger'}`}>
                              {transaction.type}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted text-center">No recent transactions</p>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
