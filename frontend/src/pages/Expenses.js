import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Modal, Form, Alert, Badge, Dropdown, ProgressBar } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaChartBar, FaDownload, FaFilter, FaEye, FaExclamationTriangle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Expenses = () => {
  const { token } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    currency: 'USD',
    category: '',
    subcategory: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: '',
    description: '',
    location: '',
    isRecurring: false,
    recurringFrequency: 'Monthly',
    isEssential: false,
    budgetId: '',
    tags: ''
  });

  const categories = [
    'Food', 'Transport', 'Rent', 'Utilities', 'Entertainment', 'Healthcare', 'Shopping', 'Education', 'Other'
  ];

  const subcategories = {
    'Food': ['Groceries', 'Restaurant', 'Takeout', 'Coffee', 'Snacks'],
    'Transport': ['Fuel', 'Public Transport', 'Taxi', 'Maintenance', 'Parking'],
    'Rent': ['Apartment', 'House', 'Office'],
    'Utilities': ['Electricity', 'Water', 'Gas', 'Internet', 'Phone'],
    'Entertainment': ['Movies', 'Games', 'Sports', 'Hobbies', 'Events'],
    'Healthcare': ['Medicine', 'Doctor', 'Dental', 'Insurance'],
    'Shopping': ['Clothes', 'Electronics', 'Books', 'Home'],
    'Education': ['Tuition', 'Books', 'Courses', 'Supplies'],
    'Other': ['Gifts', 'Donations', 'Fees', 'Miscellaneous']
  };

  const paymentMethods = [
    'Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Digital Wallet', 'Check'
  ];

  const frequencies = [
    'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly'
  ];

  const currencies = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];

  useEffect(() => {
    fetchExpenses();
    fetchBudgets();
    fetchAnalytics();
  }, []);

  const fetchExpenses = async () => {
    try {
      const response = await axios.get('/api/expenses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const list = response.data.data || [];
      setExpenses(list);
      // Optimistically compute totals from list
      setAnalytics(prev => {
        const total = list.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        const essential = list.filter(e => e.isEssential).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        const catMap = new Map();
        list.forEach(e => catMap.set(e.category, (catMap.get(e.category) || 0) + (Number(e.amount) || 0)));
        const byCategory = Array.from(catMap.entries()).map(([category, total]) => ({ category, total })).sort((a,b)=>b.total-a.total);
        const topCategory = byCategory.length ? byCategory[0] : null;
        const merged = prev ? { ...prev, totalExpenses: total, essentialTotal: essential, nonEssentialTotal: total - essential, byCategory, topCategory } : null;
        return merged || { totalExpenses: total, essentialTotal: essential, nonEssentialTotal: total - essential, byCategory, topCategory };
      });
    } catch (error) {
      toast.error('Failed to fetch expense records');
      console.error('Error fetching expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBudgets = async () => {
    try {
      const response = await axios.get('/api/budget', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBudgets(response.data.data || []);
    } catch (error) {
      console.error('Error fetching budgets:', error);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/expenses/analytics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = response?.data?.data;
      if (data) {
        // Map backend shape to UI expectations
        // Ensure sorted by total desc for better visuals
        const byCategory = (data.expensesByCategory || [])
          .map(item => ({ category: item._id, total: item.total }))
          .sort((a, b) => b.total - a.total);

        // Daily expenses mapping to date string
        const dailyExpenses = (data.dailyExpenses || [])
          .map(item => ({
            date: `${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(item._id.day).padStart(2, '0')}`,
            total: item.total
          }))
          .sort((a, b) => new Date(a.date) - new Date(b.date));

        // Essential vs Non-essential totals
        let essentialTotal = 0;
        let nonEssentialTotal = 0;
        (data.essentialBreakdown || []).forEach(grp => {
          if (grp._id === true) essentialTotal = grp.total;
          if (grp._id === false) nonEssentialTotal = grp.total;
        });

        // Top category
        const topCategory = Array.isArray(data.topCategories) && data.topCategories.length > 0
          ? { category: data.topCategories[0]._id, total: data.topCategories[0].total }
          : null;

        const mapped = {
          totalExpenses: data.totalExpenses?.total || 0,
          totalExpensesCount: data.totalExpenses?.count || 0,
          byCategory,
          dailyExpenses,
          essentialTotal,
          nonEssentialTotal,
          topCategory,
          period: data.period
        };
        setAnalytics(mapped);
      } else {
        setAnalytics(null);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  // Recompute client-side analytics when raw list changes as a fallback for charts
  useEffect(() => {
    if (!expenses || expenses.length === 0) return;
    setAnalytics(prev => {
      const total = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const essential = expenses.filter(e => e.isEssential).reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const catMap = new Map();
      expenses.forEach(e => {
        catMap.set(e.category, (catMap.get(e.category) || 0) + (Number(e.amount) || 0));
      });
      const byCategory = Array.from(catMap.entries()).map(([category, total]) => ({ category, total })).sort((a,b)=>b.total-a.total);
      const start = new Date(); start.setDate(start.getDate() - 29);
      const dailyMap = new Map();
      expenses.forEach(e => {
        const d = new Date(e.date);
        if (d >= start) {
          const key = d.toISOString().slice(0,10);
          dailyMap.set(key, (dailyMap.get(key) || 0) + (Number(e.amount) || 0));
        }
      });
      const dailyExpenses = Array.from(dailyMap.keys()).sort().map(k => ({ date: k, total: dailyMap.get(k) }));
      // Monthly trend for the last 12 months
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - 11, 1);
      monthStart.setHours(0,0,0,0);
      const monthlyMap = new Map();
      expenses.forEach(e => {
        const d = new Date(e.date);
        if (d >= monthStart) {
          const key = `${d.getFullYear()}-${d.getMonth()+1}`; // YYYY-M
          monthlyMap.set(key, (monthlyMap.get(key) || 0) + (Number(e.amount) || 0));
        }
      });
      const monthlyTrend = Array.from(monthlyMap.keys())
        .map(k => {
          const [y, m] = k.split('-').map(n => parseInt(n,10));
          return { month: `${m}/${y}`, total: monthlyMap.get(k) };
        })
        .sort((a,b) => {
          const [am, ay] = a.month.split('/').map(n=>parseInt(n,10));
          const [bm, by] = b.month.split('/').map(n=>parseInt(n,10));
          return ay - by || am - bm;
        });
      const mapped = {
        ...(prev || {}),
        totalExpenses: total,
        totalExpensesCount: expenses.length,
        essentialTotal: essential,
        nonEssentialTotal: total - essential,
        byCategory,
        dailyExpenses,
        monthlyTrend
      };
      return mapped;
    });
  }, [expenses]);

  const handleExport = () => {
    const rows = [
      ['Date', 'Title', 'Category', 'Subcategory', 'Payment Method', 'Amount', 'Currency', 'Essential', 'Recurring', 'Description'],
      ...filteredExpenses.map(e => [
        new Date(e.date).toISOString().slice(0,10),
        e.title,
        e.category,
        e.subcategory || '',
        e.paymentMethod || '',
        e.amount,
        e.currency,
        e.isEssential ? 'Yes' : 'No',
        e.isRecurring ? 'Yes' : 'No',
        (e.description || '').replace(/\n/g, ' ')
      ])
    ];
    const csv = '\ufeff' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses_export_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const expenseData = {
        ...formData,
        amount: parseFloat(formData.amount),
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
        // Don't send empty budgetId to server; it causes ObjectId cast errors
        budgetId: formData.budgetId ? formData.budgetId : undefined
      };

      if (editingExpense) {
        await axios.put(`/api/expenses/${editingExpense._id}`, expenseData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Expense updated successfully');
      } else {
        await axios.post('/api/expenses', expenseData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Expense added successfully');
      }

      setShowModal(false);
      resetForm();
      // Refresh list and analytics and also ping dashboard via storage event
      await fetchExpenses();
      fetchAnalytics();
      // Notify dashboard to refresh (simple cross-page signal)
      try { localStorage.setItem('pfm:lastExpenseChange', Date.now().toString()); } catch (_) {}
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save expense');
    }
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setFormData({
      title: expense.title,
      amount: expense.amount.toString(),
      currency: expense.currency,
      category: expense.category,
      subcategory: expense.subcategory || '',
      date: new Date(expense.date).toISOString().split('T')[0],
      paymentMethod: expense.paymentMethod || '',
      description: expense.description || '',
      location: expense.location || '',
      isRecurring: expense.isRecurring,
      recurringFrequency: expense.recurringFrequency || 'monthly',
      isEssential: expense.isEssential,
      budgetId: expense.budgetId || '',
      tags: expense.tags?.join(', ') || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this expense record?')) {
      try {
        await axios.delete(`/api/expenses/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Expense deleted successfully');
        const next = expenses.filter(e => e._id !== id);
        setExpenses(next);
        setAnalytics(prev => {
          const total = next.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
          const essential = next.filter(e => e.isEssential).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
          return prev ? { ...prev, totalExpenses: total, essentialTotal: essential, nonEssentialTotal: total - essential } : prev;
        });
        fetchAnalytics();
      } catch (error) {
        toast.error('Failed to delete expense');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      amount: '',
      currency: 'USD',
      category: '',
      subcategory: '',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: '',
      description: '',
      location: '',
      isRecurring: false,
      recurringFrequency: 'Monthly',
      isEssential: false,
      budgetId: '',
      tags: ''
    });
    setEditingExpense(null);
  };

  const handleDuplicate = async (expense) => {
    try {
      await axios.post(`/api/expenses/${expense._id}/duplicate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Expense duplicated successfully');
      fetchExpenses();
      fetchAnalytics();
    } catch (error) {
      toast.error('Failed to duplicate expense');
    }
  };

  const filteredExpenses = expenses.filter(expense => {
    const matchesFilter = filter === 'all' || 
      (filter === 'essential' && expense.isEssential) ||
      (filter === 'non-essential' && !expense.isEssential) ||
      (filter === 'recurring' && expense.isRecurring) ||
      (filter === 'one-time' && !expense.isRecurring) ||
      expense.category === filter;
    
    const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.paymentMethod?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getStatusBadge = (expense) => {
    if (expense.isEssential) {
      return <Badge bg="danger">Essential</Badge>;
    }
    if (expense.isRecurring) {
      return <Badge bg="warning">Recurring</Badge>;
    }
    return <Badge bg="secondary">One-time</Badge>;
  };

  const getBudgetUtilization = (category) => {
    const budget = budgets.find(b => b.category === category && b.isActive);
    if (!budget) return null;

    const categoryExpenses = expenses.filter(e => 
      e.category === category && 
      new Date(e.date).getMonth() === new Date().getMonth()
    );
    const totalSpent = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
    const percentage = (totalSpent / budget.amount) * 100;

    return {
      budget: budget.amount,
      spent: totalSpent,
      percentage: Math.min(percentage, 100),
      remaining: Math.max(budget.amount - totalSpent, 0)
    };
  };

  const chartData = analytics ? {
    labels: analytics.monthlyTrend?.map(item => item.month) || [],
    datasets: [{
      label: 'Monthly Expenses',
      data: analytics.monthlyTrend?.map(item => item.total) || [],
      borderColor: 'rgb(255, 99, 132)',
      backgroundColor: 'rgba(255, 99, 132, 0.2)',
      tension: 0.1
    }]
  } : null;

  const categoryData = analytics ? {
    labels: analytics.byCategory?.map(item => item.category) || [],
    datasets: [{
      data: analytics.byCategory?.map(item => item.total) || [],
      backgroundColor: [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
      ]
    }]
  } : null;

  const essentialVsNonEssentialData = analytics ? {
    labels: ['Essential', 'Non-Essential'],
    datasets: [{
      data: [analytics.essentialTotal || 0, analytics.nonEssentialTotal || 0],
      backgroundColor: ['#FF6384', '#36A2EB']
    }]
  } : null;

  if (loading) {
    return (
      <Container className="mt-4">
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <Row className="mb-4">
        <Col>
          <h2>Expense Tracking</h2>
          <p className="text-muted">Track and manage your expenses</p>
        </Col>
        <Col xs="auto">
          <Button variant="primary" onClick={() => setShowModal(true)}>
            <FaPlus /> Add Expense
          </Button>
        </Col>
      </Row>

      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-danger">
                {formatCurrency(analytics?.totalExpenses || 0)}
              </h5>
              <small className="text-muted">Total Expenses</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-warning">{expenses.length}</h5>
              <small className="text-muted">Total Records</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-info">
                {formatCurrency(analytics?.essentialTotal || 0)}
              </h5>
              <small className="text-muted">Essential Expenses</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-success">
                {analytics?.topCategory?.category || 'N/A'}
              </h5>
              <small className="text-muted">Top Category</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Budget Utilization */}
      {budgets.length > 0 && (
        <Row className="mb-4">
          <Col>
            <Card>
              <Card.Header>Budget Utilization</Card.Header>
              <Card.Body>
                <Row>
                  {budgets.filter(b => b.isActive).map(budget => {
                    const utilization = getBudgetUtilization(budget.category);
                    if (!utilization) return null;
                    
                    return (
                      <Col md={4} key={budget._id} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span>{budget.category}</span>
                          <span className="text-muted">
                            {formatCurrency(utilization.spent)} / {formatCurrency(utilization.budget)}
                          </span>
                        </div>
                        <ProgressBar 
                          variant={utilization.percentage > 90 ? 'danger' : utilization.percentage > 75 ? 'warning' : 'success'}
                          now={utilization.percentage} 
                          className="mb-1"
                        />
                        <small className="text-muted">
                          {utilization.percentage.toFixed(1)}% used
                          {utilization.percentage > 90 && (
                            <FaExclamationTriangle className="text-danger ms-2" />
                          )}
                        </small>
                      </Col>
                    );
                  })}
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Filters and Search */}
      <Row className="mb-3">
        <Col md={6}>
          <Form.Control
            type="text"
            placeholder="Search expense records..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            <option value="essential">Essential</option>
            <option value="non-essential">Non-Essential</option>
            <option value="recurring">Recurring</option>
            <option value="one-time">One-time</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Button variant="outline-secondary" onClick={() => setShowAnalytics(!showAnalytics)}>
            <FaChartBar /> Analytics
          </Button>
        </Col>
      </Row>

      {/* Analytics Section */}
      {showAnalytics && analytics && (
        <Row className="mb-4">
          <Col md={6}>
            <Card>
              <Card.Header>Monthly Expense Trend</Card.Header>
              <Card.Body>
                <Line data={chartData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' },
                    title: { display: true, text: 'Expense Trend' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
          <Col md={6}>
            <Card>
              <Card.Header>Expenses by Category</Card.Header>
              <Card.Body>
                <Doughnut data={categoryData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'bottom' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Essential vs Non-Essential */}
      {showAnalytics && analytics && (
        <Row className="mb-4">
          <Col md={6}>
            <Card>
              <Card.Header>Essential vs Non-Essential</Card.Header>
              <Card.Body>
                <Doughnut data={essentialVsNonEssentialData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'bottom' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
          <Col md={6}>
            <Card>
              <Card.Header>Daily Expenses</Card.Header>
              <Card.Body>
                <Bar data={{
                  labels: analytics.dailyExpenses?.map(item => item.date) || [],
                  datasets: [{
                    label: 'Daily Expenses',
                    data: analytics.dailyExpenses?.map(item => item.total) || [],
                    backgroundColor: 'rgba(54, 162, 235, 0.5)',
                    borderColor: 'rgb(54, 162, 235)',
                    borderWidth: 1
                  }]
                }} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Expenses Table */}
      <Card>
        <Card.Header>
          <Row className="align-items-center">
            <Col>Expense Records ({filteredExpenses.length})</Col>
            <Col xs="auto">
              <Button variant="outline-primary" size="sm" onClick={handleExport}>
                <FaDownload /> Export
              </Button>
            </Col>
          </Row>
        </Card.Header>
        <Card.Body>
          {filteredExpenses.length === 0 ? (
            <Alert variant="info">
              No expense records found. Add your first expense record to get started.
            </Alert>
          ) : (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Amount</th>
                  <th>Category</th>
                  <th>Payment Method</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map(expense => (
                  <tr key={expense._id}>
                    <td>{expense.title}</td>
                    <td>{formatCurrency(expense.amount, expense.currency)}</td>
                    <td>
                      <Badge bg="light" text="dark">{expense.category}</Badge>
                      {expense.subcategory && (
                        <small className="d-block text-muted">{expense.subcategory}</small>
                      )}
                    </td>
                    <td>{expense.paymentMethod || 'N/A'}</td>
                    <td>{new Date(expense.date).toLocaleDateString()}</td>
                    <td>{getStatusBadge(expense)}</td>
                    <td>
                      <Dropdown>
                        <Dropdown.Toggle variant="outline-secondary" size="sm">
                          Actions
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item onClick={() => handleEdit(expense)}>
                            <FaEdit /> Edit
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => handleDuplicate(expense)}>
                            <FaEye /> Duplicate
                          </Dropdown.Item>
                          <Dropdown.Divider />
                          <Dropdown.Item 
                            onClick={() => handleDelete(expense._id)}
                            className="text-danger"
                          >
                            <FaTrash /> Delete
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingExpense ? 'Edit Expense' : 'Add New Expense'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Title *</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Amount *</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Category *</Form.Label>
                  <Form.Select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value, subcategory: ''})}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Subcategory</Form.Label>
                  <Form.Select
                    value={formData.subcategory}
                    onChange={(e) => setFormData({...formData, subcategory: e.target.value})}
                    disabled={!formData.category}
                    required
                  >
                    <option value="">Select Subcategory</option>
                    {formData.category && subcategories[formData.category]?.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Date *</Form.Label>
                  <Form.Control
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Payment Method</Form.Label>
                  <Form.Select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})}
                    required
                  >
                    <option value="">Select Payment Method</option>
                    {paymentMethods.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Currency</Form.Label>
                  <Form.Select
                    value={formData.currency}
                    onChange={(e) => setFormData({...formData, currency: e.target.value})}
                  >
                    {currencies.map(curr => (
                      <option key={curr} value={curr}>{curr}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Budget Category</Form.Label>
                  <Form.Select
                    value={formData.budgetId}
                    onChange={(e) => setFormData({...formData, budgetId: e.target.value})}
                  >
                    <option value="">No Budget</option>
                    {budgets.length === 0 && (
                      <option disabled value="__no_budgets__">No active budgets available</option>
                    )}
                    {budgets.filter(b => b.isActive).map(budget => (
                      <option key={budget._id} value={budget._id}>
                        {budget.category} - {formatCurrency(budget.amount)}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Recurring Frequency</Form.Label>
                  <Form.Select
                    value={formData.recurringFrequency}
                    onChange={(e) => setFormData({...formData, recurringFrequency: e.target.value})}
                    disabled={!formData.isRecurring}
                  >
                    {frequencies.map(freq => (
                      <option key={freq} value={freq}>{freq.charAt(0).toUpperCase() + freq.slice(1)}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Location</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder="e.g., Walmart, Gas Station"
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  label="Recurring Expense"
                  checked={formData.isRecurring}
                  onChange={(e) => setFormData({...formData, isRecurring: e.target.checked})}
                />
              </Col>
              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  label="Essential Expense"
                  checked={formData.isEssential}
                  onChange={(e) => setFormData({...formData, isEssential: e.target.checked})}
                />
              </Col>
            </Row>
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Tags (comma-separated)</Form.Label>
              <Form.Control
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                placeholder="e.g., groceries, fuel, entertainment"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingExpense ? 'Update' : 'Add'} Expense
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default Expenses;
