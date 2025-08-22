import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Card, Button, Table, Modal, Form, Alert, Badge, Dropdown, ProgressBar } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaChartBar, FaDownload, FaFilter, FaEye, FaExclamationTriangle, FaBell } from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Budget = () => {
  const { token } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [utilization, setUtilization] = useState(null);
  const [showUtilization, setShowUtilization] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAlertModal, setShowAlertModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    currency: 'USD',
    period: 'Monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    isActive: true,
    description: '',
    color: '#007bff',
    icon: '💰',
    notifications: true,
    rollover: false
  });

  const categories = [
    'Food', 'Transport', 'Rent', 'Utilities', 'Entertainment', 'Healthcare', 'Shopping', 'Education', 'Other'
  ];

  const periods = [
    'Weekly', 'Monthly', 'Quarterly', 'Yearly'
  ];

  const currencies = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];

  const colors = [
    '#007bff', '#28a745', '#dc3545', '#ffc107', '#17a2b8', '#6f42c1', '#fd7e14', '#e83e8c', '#6c757d'
  ];

  const icons = ['💰', '🍔', '🚗', '🏠', '⚡', '🎬', '🏥', '🛒', '📚', '🎯'];

  useEffect(() => {
    fetchBudgets();
    fetchExpenses();
  }, []);

  // Top-level useEffect to re-fetch utilization when budgets or expenses change
  useEffect(() => {
    fetchUtilization();
    // eslint-disable-next-line
  }, [budgets, expenses]);

  const fetchBudgets = async () => {
    try {
      const response = await axios.get('/api/budget', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBudgets(response.data.data || []);
    } catch (error) {
      toast.error('Failed to fetch budget records');
      console.error('Error fetching budgets:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenses = async () => {
    try {
      const response = await axios.get('/api/expenses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExpenses(response.data.data || []);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const fetchUtilization = async () => {
    try {
      const response = await axios.get('/api/budget/utilization', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Normalize API shape to what charts expect
      const data = response?.data?.data?.utilization || [];
      const budgetsForCharts = data.map(item => ({
        category: item?.budget?.category,
        amount: item?.budget?.amount || 0,
        spent: item?.spent || 0,
        percentage: item?.percentage || 0
      }));
      setUtilization({ budgets: budgetsForCharts });
    } catch (error) {
      console.error('Error fetching utilization:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const budgetData = {
        ...formData,
        amount: parseFloat(formData.amount)
      };

      if (editingBudget) {
        await axios.put(`/api/budget/${editingBudget._id}`, budgetData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Budget updated successfully');
      } else {
        await axios.post('/api/budget', budgetData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Budget created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchBudgets();
      fetchUtilization();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save budget');
    }
  };

  const handleEdit = (budget) => {
    setEditingBudget(budget);
    setFormData({
      category: budget.category,
      amount: budget.amount.toString(),
      currency: budget.currency,
      period: budget.period,
      startDate: new Date(budget.startDate).toISOString().split('T')[0],
      endDate: budget.endDate ? new Date(budget.endDate).toISOString().split('T')[0] : '',
      isActive: budget.isActive,
      description: budget.description || '',
      color: budget.color || '#007bff',
      icon: budget.icon || '💰',
      notifications: budget.notifications,
      rollover: budget.rollover
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this budget?')) {
      try {
        await axios.delete(`/api/budget/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Budget deleted successfully');
        fetchBudgets();
        fetchUtilization();
      } catch (error) {
        toast.error('Failed to delete budget');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      category: '',
      amount: '',
      currency: 'USD',
      period: 'Monthly',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      isActive: true,
      description: '',
      color: '#007bff',
      icon: '💰',
      notifications: true,
      rollover: false
    });
    setEditingBudget(null);
  };

  const toggleBudgetStatus = async (budget) => {
    try {
      await axios.put(`/api/budget/${budget._id}`, {
        ...budget,
        isActive: !budget.isActive
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Budget ${budget.isActive ? 'deactivated' : 'activated'} successfully`);
      fetchBudgets();
      fetchUtilization();
    } catch (error) {
      toast.error('Failed to update budget status');
    }
  };

  const getBudgetUtilization = (category) => {
    const budget = budgets.find(b => b.category === category && b.isActive);
    if (!budget) return null;

    const categoryExpenses = expenses.filter(e => 
      e.category === category && 
      new Date(e.date) >= new Date(budget.startDate) &&
      (!budget.endDate || new Date(e.date) <= new Date(budget.endDate))
    );
    const totalSpent = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
    const percentage = (totalSpent / budget.amount) * 100;

    return {
      budget: budget.amount,
      spent: totalSpent,
      percentage: Math.min(percentage, 100),
      remaining: Math.max(budget.amount - totalSpent, 0),
      overBudget: totalSpent > budget.amount
    };
  };

  const filteredBudgets = budgets.filter(budget => {
    const matchesFilter = filter === 'all' || 
      (filter === 'active' && budget.isActive) ||
      (filter === 'inactive' && !budget.isActive) ||
      budget.category === filter;
    
    const matchesSearch = budget.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      budget.description?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getStatusBadge = (budget) => {
    if (budget.isActive) {
      return <Badge bg="success">Active</Badge>;
    }
    return <Badge bg="secondary">Inactive</Badge>;
  };

  const getUtilizationVariant = (percentage) => {
    if (percentage > 90) return 'danger';
    if (percentage > 75) return 'warning';
    return 'success';
  };

  // Use useMemo for chartData and utilizationData
  const chartData = useMemo(() => utilization ? {
    labels: utilization.budgets?.map(item => item.category) || [],
    datasets: [{
      label: 'Budget Amount',
      data: utilization.budgets?.map(item => item.amount) || [],
      backgroundColor: 'rgba(54, 162, 235, 0.5)',
      borderColor: 'rgb(54, 162, 235)',
      borderWidth: 1
    }, {
      label: 'Amount Spent',
      data: utilization.budgets?.map(item => item.spent) || [],
      backgroundColor: 'rgba(255, 99, 132, 0.5)',
      borderColor: 'rgb(255, 99, 132)',
      borderWidth: 1
    }]
  } : null, [utilization]);

  const utilizationData = useMemo(() => utilization ? {
    labels: utilization.budgets?.map(item => item.category) || [],
    datasets: [{
      data: utilization.budgets?.map(item => item.percentage) || [],
      backgroundColor: utilization.budgets?.map(item => 
        item.percentage > 90 ? '#dc3545' : item.percentage > 75 ? '#ffc107' : '#28a745'
      ) || []
    }]
  } : null, [utilization]);

  const alertBudgets = budgets
    .map(b => ({
      ...b,
      util: getBudgetUtilization(b.category)
    }))
    .filter(b => b.util && (b.util.percentage > 75 || b.util.overBudget));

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
          <h2>Budget Management</h2>
          <p className="text-muted">Set up and track your monthly budgets by category</p>
        </Col>
        <Col xs="auto">
          <Button variant="primary" onClick={() => setShowModal(true)}>
            <FaPlus /> Add Budget
          </Button>
        </Col>
      </Row>

      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-primary">
                {formatCurrency(budgets.reduce((sum, b) => sum + (b.isActive ? b.amount : 0), 0))}
              </h5>
              <small className="text-muted">Total Budget</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-success">{budgets.filter(b => b.isActive).length}</h5>
              <small className="text-muted">Active Budgets</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-warning">
                {budgets.filter(b => {
                  const util = getBudgetUtilization(b.category);
                  return util && util.percentage > 75;
                }).length}
              </h5>
              <small className="text-muted">Near Limit</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-danger">
                {budgets.filter(b => {
                  const util = getBudgetUtilization(b.category);
                  return util && util.overBudget;
                }).length}
              </h5>
              <small className="text-muted">Over Budget</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Budget Utilization Overview */}
      <Row className="mb-4">
        <Col>
          <Card>
            <Card.Header>
              <Row className="align-items-center">
                <Col>Budget Utilization Overview</Col>
                <Col xs="auto">
                  <Button 
                    variant="outline-secondary" 
                    size="sm"
                    onClick={() => setShowUtilization(!showUtilization)}
                  >
                    <FaChartBar /> {showUtilization ? 'Hide' : 'Show'} Charts
                  </Button>
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              <Row>
                {budgets.filter(b => b.isActive).map(budget => {
                  const util = getBudgetUtilization(budget.category);
                  if (!util) return null;
                  
                  return (
                    <Col md={4} key={budget._id} className="mb-3">
                      <Card className="border-0 shadow-sm">
                        <Card.Body>
                          <div className="d-flex align-items-center mb-2">
                            <span className="fs-4 me-2">{budget.icon}</span>
                            <div>
                              <h6 className="mb-0">{budget.category}</h6>
                              <small className="text-muted">{budget.period}</small>
                            </div>
                          </div>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-muted">Spent</span>
                            <span className="fw-bold">
                              {formatCurrency(util.spent)} / {formatCurrency(util.budget)}
                            </span>
                          </div>
                          <ProgressBar 
                            variant={getUtilizationVariant(util.percentage)}
                            now={util.percentage} 
                            className="mb-2"
                          />
                          <div className="d-flex justify-content-between align-items-center">
                            <small className="text-muted">
                              {util.percentage.toFixed(1)}% used
                            </small>
                            {util.overBudget && (
                              <FaExclamationTriangle className="text-danger" />
                            )}
                          </div>
                          {util.remaining > 0 && (
                            <small className="text-success">
                              {formatCurrency(util.remaining)} remaining
                            </small>
                          )}
                        </Card.Body>
                      </Card>
                    </Col>
                  );
                })}
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Charts */}
      {showUtilization && utilization && utilization.budgets && utilization.budgets.length > 0 ? (
        <Row className="mb-4">
          <Col md={8}>
            <Card>
              <Card.Header>Budget vs Actual Spending</Card.Header>
              <Card.Body>
                <Bar data={chartData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' },
                    title: { display: true, text: 'Budget Comparison' }
                  },
                  scales: {
                    y: {
                      beginAtZero: true
                    }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
          <Col md={4}>
            <Card>
              <Card.Header>Utilization Percentage</Card.Header>
              <Card.Body>
                <Doughnut data={utilizationData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'bottom' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      ) : showUtilization && (
        <Alert variant="info">No budget utilization data to display.</Alert>
      )}

      {/* Filters and Search */}
      <Row className="mb-3">
        <Col md={6}>
          <Form.Control
            type="text"
            placeholder="Search budgets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Budgets</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Button variant="outline-primary" size="sm" onClick={() => {
            const rows = [
              ['Category','Amount','Currency','Period','Start Date','End Date','Active','Description'],
              ...filteredBudgets.map(b => [
                b.category,
                b.amount,
                b.currency,
                b.period,
                new Date(b.startDate).toISOString().slice(0,10),
                b.endDate ? new Date(b.endDate).toISOString().slice(0,10) : '',
                b.isActive ? 'Yes' : 'No',
                (b.description || '').replace(/\n/g,' ')
              ])
            ];
            const csv = '\ufeff' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(',')).join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `budgets_export_${new Date().toISOString().slice(0,10)}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }}>
            <FaDownload /> Export Report
          </Button>
        </Col>
      </Row>

      {/* Budgets Table */}
      <Card>
        <Card.Header>
          <Row className="align-items-center">
            <Col>Budget Records ({filteredBudgets.length})</Col>
            <Col xs="auto">
              <Button variant="outline-secondary" size="sm" onClick={() => setShowAlertModal(true)}>
                <FaBell /> Alerts
              </Button>
            </Col>
          </Row>
        </Card.Header>
        <Card.Body>
          {filteredBudgets.length === 0 ? (
            <Alert variant="info">
              No budget records found. Create your first budget to get started.
            </Alert>
          ) : (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Period</th>
                  <th>Utilization</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBudgets.map(budget => {
                  const util = getBudgetUtilization(budget.category);
                  return (
                    <tr key={budget._id}>
                      <td>
                        <div className="d-flex align-items-center">
                          <span className="me-2">{budget.icon}</span>
                          <div>
                            <div>{budget.category}</div>
                            {budget.description && (
                              <small className="text-muted">{budget.description}</small>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{formatCurrency(budget.amount, budget.currency)}</td>
                      <td>
                        <Badge bg="light" text="dark">{budget.period}</Badge>
                      </td>
                      <td>
                        {util ? (
                          <div>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <small>{formatCurrency(util.spent)}</small>
                              <small className="text-muted">{util.percentage.toFixed(1)}%</small>
                            </div>
                            <ProgressBar 
                              variant={getUtilizationVariant(util.percentage)}
                              now={util.percentage} 
                              style={{ height: '6px' }}
                            />
                          </div>
                        ) : (
                          <span className="text-muted">No expenses</span>
                        )}
                      </td>
                      <td>{getStatusBadge(budget)}</td>
                      <td>
                        <Dropdown>
                          <Dropdown.Toggle variant="outline-secondary" size="sm">
                            Actions
                          </Dropdown.Toggle>
                          <Dropdown.Menu>
                            <Dropdown.Item onClick={() => handleEdit(budget)}>
                              <FaEdit /> Edit
                            </Dropdown.Item>
                            <Dropdown.Item onClick={() => toggleBudgetStatus(budget)}>
                              {budget.isActive ? 'Deactivate' : 'Activate'}
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item 
                              onClick={() => handleDelete(budget._id)}
                              className="text-danger"
                            >
                              <FaTrash /> Delete
                            </Dropdown.Item>
                          </Dropdown.Menu>
                        </Dropdown>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingBudget ? 'Edit Budget' : 'Create New Budget'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Category *</Form.Label>
                  <Form.Select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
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
                  <Form.Label>Period *</Form.Label>
                  <Form.Select
                    value={formData.period}
                    onChange={(e) => setFormData({...formData, period: e.target.value})}
                    required
                  >
                    {periods.map(period => (
                      <option key={period} value={period}>
                        {period.charAt(0).toUpperCase() + period.slice(1)}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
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
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Start Date *</Form.Label>
                  <Form.Control
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>End Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Icon</Form.Label>
                  <Form.Select
                    value={formData.icon}
                    onChange={(e) => setFormData({...formData, icon: e.target.value})}
                  >
                    {icons.map(icon => (
                      <option key={icon} value={icon}>{icon}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Color</Form.Label>
                  <Form.Select
                    value={formData.color}
                    onChange={(e) => setFormData({...formData, color: e.target.value})}
                  >
                    {colors.map(color => (
                      <option key={color} value={color} style={{ backgroundColor: color }}>
                        {color}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  label="Active Budget"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                />
              </Col>
              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  label="Enable Notifications"
                  checked={formData.notifications}
                  onChange={(e) => setFormData({...formData, notifications: e.target.checked})}
                />
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Check
                  type="checkbox"
                  label="Allow Rollover"
                  checked={formData.rollover}
                  onChange={(e) => setFormData({...formData, rollover: e.target.checked})}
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
                placeholder="Optional description for this budget"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingBudget ? 'Update' : 'Create'} Budget
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Alerts Modal */}
      <Modal show={showAlertModal} onHide={() => setShowAlertModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Budget Alerts</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {alertBudgets.length === 0 ? (
            <Alert variant="success">No budgets are near or over their limit.</Alert>
          ) : (
            <Table bordered size="sm">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Spent</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {alertBudgets.map(b => (
                  <tr key={b._id}>
                    <td>{b.category}</td>
                    <td>{formatCurrency(b.amount, b.currency)}</td>
                    <td>{formatCurrency(b.util.spent, b.currency)}</td>
                    <td>
                      {b.util.overBudget ? (
                        <Badge bg="danger">Over Budget</Badge>
                      ) : (
                        <Badge bg="warning">Near Limit</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAlertModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Budget;
