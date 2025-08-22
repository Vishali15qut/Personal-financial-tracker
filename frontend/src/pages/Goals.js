import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Modal, Form, Alert, Badge, Dropdown, ProgressBar } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaChartBar, FaDownload, FaFilter, FaEye } from 'react-icons/fa';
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

const Goals = () => {
  const { token } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showContributionModal, setShowContributionModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    targetAmount: '',
    currentAmount: '0',
    currency: 'USD',
    targetDate: '',
    startDate: new Date().toISOString().split('T')[0],
    category: '',
    priority: 'medium',
    status: 'active',
    color: '#007bff',
    icon: '🎯',
    isRecurring: false,
    recurringAmount: '',
    recurringFrequency: 'monthly',
    notes: ''
  });

  const [contributionData, setContributionData] = useState({
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: ''
  });

  const categories = [
    'Emergency Fund', 'Vacation', 'Home', 'Car', 'Education', 'Wedding', 'Retirement', 'Business', 'Other'
  ];

  const priorities = [
    { value: 'low', label: 'Low', color: 'success' },
    { value: 'medium', label: 'Medium', color: 'warning' },
    { value: 'high', label: 'High', color: 'danger' }
  ];

  const statuses = [
    { value: 'active', label: 'Active', color: 'success' },
    { value: 'paused', label: 'Paused', color: 'warning' },
    { value: 'completed', label: 'Completed', color: 'info' },
    { value: 'cancelled', label: 'Cancelled', color: 'secondary' }
  ];

  const frequencies = ['daily', 'weekly', 'monthly', 'yearly'];
  const currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
  const icons = ['🎯', '💰', '🏠', '🚗', '✈️', '🎓', '💍', '🏥', '💼', '🎨'];

  // Helper to capitalize first letter
  const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : str;

  // Helper to remove empty string fields from an object
  const cleanObject = (obj) => {
    const cleaned = { ...obj };
    Object.keys(cleaned).forEach(key => {
      if (cleaned[key] === "") {
        delete cleaned[key];
      }
    });
    return cleaned;
  };

  useEffect(() => {
    fetchGoals();
    fetchAnalytics();
  }, []);

  const fetchGoals = async () => {
    try {
      const response = await axios.get('/api/goals', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGoals(response.data.data || []);
    } catch (error) {
      toast.error('Failed to fetch goals');
      console.error('Error fetching goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/goals/analytics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Normalize enums to match backend
      let goalData = {
        ...formData,
        targetAmount: parseFloat(formData.targetAmount),
        currentAmount: parseFloat(formData.currentAmount),
        recurringAmount: formData.recurringAmount ? parseFloat(formData.recurringAmount) : undefined,
        priority: capitalize(formData.priority),
        status: capitalize(formData.status),
        recurringFrequency: formData.recurringFrequency ? capitalize(formData.recurringFrequency) : undefined
      };
      // Remove empty string fields
      goalData = cleanObject(goalData);

      if (editingGoal) {
        await axios.put(`/api/goals/${editingGoal._id}`, goalData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Goal updated successfully');
      } else {
        await axios.post('/api/goals', goalData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Goal created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchGoals();
      fetchAnalytics();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save goal');
    }
  };

  const handleContribution = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`/api/goals/${selectedGoal._id}/contribute`, {
        amount: parseFloat(contributionData.amount),
        date: contributionData.date,
        description: contributionData.description
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Contribution added successfully');
      setShowContributionModal(false);
      setContributionData({ amount: '', date: new Date().toISOString().split('T')[0], description: '' });
      fetchGoals();
      fetchAnalytics();
    } catch (error) {
      toast.error('Failed to add contribution');
    }
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description || '',
      targetAmount: goal.targetAmount.toString(),
      currentAmount: goal.currentAmount.toString(),
      currency: goal.currency,
      targetDate: goal.targetDate ? new Date(goal.targetDate).toISOString().split('T')[0] : '',
      startDate: new Date(goal.startDate).toISOString().split('T')[0],
      category: goal.category,
      priority: goal.priority,
      status: goal.status,
      color: goal.color || '#007bff',
      icon: goal.icon || '🎯',
      isRecurring: goal.isRecurring,
      recurringAmount: goal.recurringAmount?.toString() || '',
      recurringFrequency: goal.recurringFrequency || 'monthly',
      notes: goal.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this goal?')) {
      try {
        await axios.delete(`/api/goals/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Goal deleted successfully');
        fetchGoals();
        fetchAnalytics();
      } catch (error) {
        toast.error('Failed to delete goal');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      targetAmount: '',
      currentAmount: '0',
      currency: 'USD',
      targetDate: '',
      startDate: new Date().toISOString().split('T')[0],
      category: '',
      priority: 'medium',
      status: 'active',
      color: '#007bff',
      icon: '🎯',
      isRecurring: false,
      recurringAmount: '',
      recurringFrequency: 'monthly',
      notes: ''
    });
    setEditingGoal(null);
  };

  const filteredGoals = goals.filter(goal => {
    const matchesFilter = filter === 'all' || 
      goal.status === filter ||
      goal.category === filter ||
      goal.priority === filter;
    
    const matchesSearch = goal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      goal.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      goal.description?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getStatusBadge = (goal) => {
    const status = statuses.find(s => s.value === goal.status);
    return <Badge bg={status?.color || 'secondary'}>{status?.label || goal.status}</Badge>;
  };

  const getPriorityBadge = (goal) => {
    const priority = priorities.find(p => p.value === goal.priority);
    return <Badge bg={priority?.color || 'secondary'}>{priority?.label || goal.priority}</Badge>;
  };

  const calculateProgress = (goal) => {
    return Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
  };

  const getDaysRemaining = (targetDate) => {
    if (!targetDate) return null;
    const today = new Date();
    const target = new Date(targetDate);
    const diffTime = target - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getProgressVariant = (percentage) => {
    if (percentage >= 100) return 'success';
    if (percentage >= 75) return 'info';
    if (percentage >= 50) return 'warning';
    return 'danger';
  };

  const chartData = analytics ? {
    labels: analytics.byCategory?.map(item => item.category) || [],
    datasets: [{
      label: 'Target Amount',
      data: analytics.byCategory?.map(item => item.targetAmount) || [],
      backgroundColor: 'rgba(54, 162, 235, 0.5)',
      borderColor: 'rgb(54, 162, 235)',
      borderWidth: 1
    }, {
      label: 'Current Amount',
      data: analytics.byCategory?.map(item => item.currentAmount) || [],
      backgroundColor: 'rgba(75, 192, 192, 0.5)',
      borderColor: 'rgb(75, 192, 192)',
      borderWidth: 1
    }]
  } : null;

  const progressData = analytics ? {
    labels: goals.map(goal => goal.title).slice(0, 8),
    datasets: [{
      data: goals.map(goal => calculateProgress(goal)).slice(0, 8),
      backgroundColor: goals.slice(0, 8).map(goal => goal.color || '#007bff')
    }]
  } : null;

  // Export handler for goals
  const handleExport = () => {
    const rows = [
      ['Title','Category','Target Amount','Current Amount','Currency','Target Date','Priority','Status','Recurring','Recurring Amount','Recurring Frequency','Description'],
      ...filteredGoals.map(g => [
        g.title,
        g.category,
        g.targetAmount,
        g.currentAmount,
        g.currency,
        g.targetDate ? new Date(g.targetDate).toISOString().slice(0,10) : '',
        g.priority,
        g.status,
        g.isRecurring ? 'Yes' : 'No',
        g.recurringAmount || '',
        g.recurringFrequency || '',
        (g.description || '').replace(/\n/g,' ')
      ])
    ];
    const csv = '\ufeff' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `goals_export_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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
          <h2>Savings Goals</h2>
          <p className="text-muted">Track your savings goals and progress</p>
        </Col>
        <Col xs="auto">
          <Button variant="primary" onClick={() => setShowModal(true)}>
            <FaPlus /> Add Goal
          </Button>
        </Col>
      </Row>

      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-primary">
                {formatCurrency(goals.reduce((sum, g) => sum + g.targetAmount, 0))}
              </h5>
              <small className="text-muted">Total Target</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-success">
                {formatCurrency(goals.reduce((sum, g) => sum + g.currentAmount, 0))}
              </h5>
              <small className="text-muted">Total Saved</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-info">
                {goals.filter(g => g.status === 'completed').length}
              </h5>
              <small className="text-muted">Completed Goals</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-warning">
                {goals.filter(g => {
                  const daysRemaining = getDaysRemaining(g.targetDate);
                  return daysRemaining !== null && daysRemaining <= 30;
                }).length}
              </h5>
              <small className="text-muted">Due Soon</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Goals Overview */}
      <Row className="mb-4">
        <Col>
          <Card>
            <Card.Header>
              <Row className="align-items-center">
                <Col>Goals Overview</Col>
                <Col xs="auto">
                  <Button 
                    variant="outline-secondary" 
                    size="sm"
                    onClick={() => setShowAnalytics(!showAnalytics)}
                  >
                    <FaChartBar /> {showAnalytics ? 'Hide' : 'Show'} Analytics
                  </Button>
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              <Row>
                {goals.filter(g => g.status === 'active').map(goal => {
                  const progress = calculateProgress(goal);
                  const daysRemaining = getDaysRemaining(goal.targetDate);
                  
                  return (
                    <Col md={4} key={goal._id} className="mb-3">
                      <Card className="border-0 shadow-sm">
                        <Card.Body>
                          <div className="d-flex align-items-center mb-2">
                            <span className="fs-4 me-2">{goal.icon}</span>
                            <div>
                              <h6 className="mb-0">{goal.title}</h6>
                              <small className="text-muted">{goal.category}</small>
                            </div>
                          </div>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-muted">Progress</span>
                            <span className="fw-bold">
                              {formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}
                            </span>
                          </div>
                          <ProgressBar 
                            variant={getProgressVariant(progress)}
                            now={progress} 
                            className="mb-2"
                          />
                          <div className="d-flex justify-content-between align-items-center">
                            <small className="text-muted">
                              {progress.toFixed(1)}% complete
                            </small>
                            {daysRemaining !== null && (
                              <small className={daysRemaining <= 30 ? 'text-danger' : 'text-muted'}>
                                {daysRemaining} days left
                              </small>
                            )}
                          </div>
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

      {/* Analytics Charts */}
      {showAnalytics && analytics && Array.isArray(analytics.byCategory) && analytics.byCategory.length > 0 ? (
        <Row className="mb-4">
          <Col md={8}>
            <Card>
              <Card.Header>Goals by Category</Card.Header>
              <Card.Body>
                <Bar data={chartData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' },
                    title: { display: true, text: 'Target vs Current Amount' }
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
              <Card.Header>Progress Overview</Card.Header>
              <Card.Body>
                <Doughnut data={progressData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'bottom' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      ) : showAnalytics && (
        <Alert variant="info">No analytics data to display.</Alert>
      )}

      {/* Filters and Search */}
      <Row className="mb-3">
        <Col md={6}>
          <Form.Control
            type="text"
            placeholder="Search goals..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Goals</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Button variant="outline-primary" size="sm" onClick={handleExport}>
            <FaDownload /> Export
          </Button>
        </Col>
      </Row>

      {/* Goals Table */}
      <Card>
        <Card.Header>
          <Row className="align-items-center">
            <Col>Goals ({filteredGoals.length})</Col>
          </Row>
        </Card.Header>
        <Card.Body>
          {filteredGoals.length === 0 ? (
            <Alert variant="info">
              No goals found. Create your first savings goal to get started.
            </Alert>
          ) : (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Goal</th>
                  <th>Target</th>
                  <th>Progress</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGoals.map(goal => {
                  const progress = calculateProgress(goal);
                  const daysRemaining = getDaysRemaining(goal.targetDate);
                  
                  return (
                    <tr key={goal._id}>
                      <td>
                        <div className="d-flex align-items-center">
                          <span className="me-2">{goal.icon}</span>
                          <div>
                            <div>{goal.title}</div>
                            <small className="text-muted">{goal.category}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{formatCurrency(goal.targetAmount, goal.currency)}</div>
                        <small className="text-muted">
                          {formatCurrency(goal.currentAmount)} saved
                        </small>
                      </td>
                      <td>
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <small>{progress.toFixed(1)}%</small>
                        </div>
                        <ProgressBar 
                          variant={getProgressVariant(progress)}
                          now={progress} 
                          style={{ height: '6px' }}
                        />
                      </td>
                      <td>
                        {goal.targetDate ? (
                          <div>
                            <div>{new Date(goal.targetDate).toLocaleDateString()}</div>
                            {daysRemaining !== null && (
                              <small className={daysRemaining <= 30 ? 'text-danger' : 'text-muted'}>
                                {daysRemaining} days left
                              </small>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted">No deadline</span>
                        )}
                      </td>
                      <td>
                        <div className="mb-1">{getStatusBadge(goal)}</div>
                        <div>{getPriorityBadge(goal)}</div>
                      </td>
                      <td>
                        <Dropdown>
                          <Dropdown.Toggle variant="outline-secondary" size="sm">
                            Actions
                          </Dropdown.Toggle>
                          <Dropdown.Menu>
                            <Dropdown.Item onClick={() => handleEdit(goal)}>
                              <FaEdit /> Edit
                            </Dropdown.Item>
                            <Dropdown.Item onClick={() => {
                              setSelectedGoal(goal);
                              setShowContributionModal(true);
                            }}>
                              <FaPlus /> Add Contribution
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item 
                              onClick={() => handleDelete(goal._id)}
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

      {/* Add/Edit Goal Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingGoal ? 'Edit Goal' : 'Create New Goal'}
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
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Target Amount *</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={formData.targetAmount}
                    onChange={(e) => setFormData({...formData, targetAmount: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Current Amount</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={formData.currentAmount}
                    onChange={(e) => setFormData({...formData, currentAmount: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Target Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={formData.targetDate}
                    onChange={(e) => setFormData({...formData, targetDate: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Priority</Form.Label>
                  <Form.Select
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value})}
                  >
                    {priorities.map(priority => (
                      <option key={priority.value} value={priority.value}>
                        {priority.label}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Status</Form.Label>
                  <Form.Select
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                  >
                    {statuses.map(status => (
                      <option key={status.value} value={status.value}>
                        {status.label}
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
                <Form.Check
                  type="checkbox"
                  label="Recurring Contribution"
                  checked={formData.isRecurring}
                  onChange={(e) => setFormData({...formData, isRecurring: e.target.checked})}
                />
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Recurring Amount</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={formData.recurringAmount}
                    onChange={(e) => setFormData({...formData, recurringAmount: e.target.value})}
                    disabled={!formData.isRecurring}
                  />
                </Form.Group>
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
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingGoal ? 'Update' : 'Create'} Goal
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Add Contribution Modal */}
      <Modal show={showContributionModal} onHide={() => setShowContributionModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Add Contribution</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleContribution}>
          <Modal.Body>
            {selectedGoal && (
              <Alert variant="info">
                Adding contribution to: <strong>{selectedGoal.title}</strong>
              </Alert>
            )}
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Amount *</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={contributionData.amount}
                    onChange={(e) => setContributionData({...contributionData, amount: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={contributionData.date}
                    onChange={(e) => setContributionData({...contributionData, date: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                type="text"
                value={contributionData.description}
                onChange={(e) => setContributionData({...contributionData, description: e.target.value})}
                placeholder="Optional description for this contribution"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowContributionModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Add Contribution
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default Goals;
