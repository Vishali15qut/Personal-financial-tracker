import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Card, Button, Table, Modal, Form, Alert, Badge, Dropdown } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaChartBar, FaDownload, FaFilter, FaEye } from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Line, Doughnut } from 'react-chartjs-2';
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
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Income = () => {
  const { token } = useAuth();
  const [incomes, setIncomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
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
    source: '',
    date: new Date().toISOString().split('T')[0],
    frequency: 'One-time',
    description: '',
    isRecurring: false,
    tags: ''
  });

  const categories = [
    'Salary', 'Freelance', 'Investment', 'Business', 'Rental', 'Bonus', 'Other'
  ];

  const frequencies = [
    'One-time', 'Weekly', 'Bi-weekly', 'Monthly', 'Quarterly', 'Yearly'
  ];

  const currencies = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];

  const totalFromList = useMemo(() => {
    return incomes.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  }, [incomes]);

  useEffect(() => {
    fetchIncomes();
    fetchAnalytics();
  }, []);

  // Build analytics client-side from the current income list (fallback)
  const buildClientAnalytics = (list) => {
    const total = list.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
    const count = list.length;
    // By category
    const byCategoryMap = new Map();
    list.forEach(i => {
      const key = i.category || 'Other';
      byCategoryMap.set(key, (byCategoryMap.get(key) || 0) + (Number(i.amount) || 0));
    });
    const byCategory = Array.from(byCategoryMap.entries()).map(([category, total]) => ({ category, total }));
    // Monthly
    const end = new Date();
    const start = new Date(end.getFullYear() - 1, end.getMonth(), 1);
    const buckets = new Map();
    list.forEach(i => {
      const d = new Date(i.date);
      if (d >= start && d <= end) {
        const key = `${d.getFullYear()}-${d.getMonth()+1}`;
        buckets.set(key, (buckets.get(key) || 0) + (Number(i.amount) || 0));
      }
    });
    const monthlyTrend = Array.from(buckets.entries()).map(([key, total]) => {
      const [year, month] = key.split('-').map(n => parseInt(n, 10));
      return { month: `${month}/${year}`, total };
    }).sort((a,b) => {
      const [am, ay] = a.month.split('/').map(n=>parseInt(n,10));
      const [bm, by] = b.month.split('/').map(n=>parseInt(n,10));
      return ay - by || am - bm;
    });
    // Top source
    const sourceMap = new Map();
    list.forEach(i => {
      const key = i.source || 'Unknown';
      sourceMap.set(key, (sourceMap.get(key) || 0) + (Number(i.amount) || 0));
    });
    let topSource = null;
    sourceMap.forEach((val, key) => {
      if (!topSource || val > topSource.total) topSource = { source: key, total: val };
    });
    return { totalIncome: total, totalIncomeCount: count, byCategory, monthlyTrend, topSource };
  };

  const fetchIncomes = async () => {
    try {
      const response = await axios.get('/api/income', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const list = response.data.data || [];
      setIncomes(list);
      // Optimistically update analytics-derived totals using list
      setAnalytics(prev => {
        const total = list.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
        const merged = prev ? { ...prev, totalIncome: total, totalIncomeCount: list.length } : null;
        return merged || buildClientAnalytics(list);
      });
    } catch (error) {
      toast.error('Failed to fetch income records');
      console.error('Error fetching incomes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/income/analytics', {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = response?.data?.data;
      if (data) {
        const mapped = {
          totalIncome: data.totalIncome?.total || 0,
          totalIncomeCount: data.totalIncome?.count || 0,
          monthlyTrend: (data.monthlyIncome || []).map(item => ({
            month: `${item._id.month}/${item._id.year}`,
            total: item.total
          })),
          byCategory: (data.incomeByCategory || []).map(item => ({
            category: item._id,
            total: item.total
          })),
          topSource: Array.isArray(data.topSources) && data.topSources.length > 0
            ? { source: data.topSources[0]._id, total: data.topSources[0].total }
            : null,
          period: data.period
        };
        // Merge with client fallback so topSource/others still show when server returns empty
        const fallback = buildClientAnalytics(incomes);
        setAnalytics({
          ...mapped,
          monthlyTrend: mapped.monthlyTrend?.length ? mapped.monthlyTrend : fallback.monthlyTrend,
          byCategory: mapped.byCategory?.length ? mapped.byCategory : fallback.byCategory,
          topSource: mapped.topSource || fallback.topSource
        });
      } else {
        setAnalytics(null);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setAnalytics(null);
    }
  };

  const handleToggleAnalytics = async () => {
    if (!analytics || !analytics.monthlyTrend) {
      // Ensure we have client analytics as a fallback
      setAnalytics(prev => prev || buildClientAnalytics(incomes));
    }
    setShowAnalytics(prev => !prev);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const incomeData = {
        ...formData,
        amount: parseFloat(formData.amount),
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag)
      };

      if (editingIncome) {
        await axios.put(`/api/income/${editingIncome._id}`, incomeData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Income updated successfully');
      } else {
        await axios.post('/api/income', incomeData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Income added successfully');
      }

      setShowModal(false);
      resetForm();
      fetchIncomes();
      fetchAnalytics();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save income');
    }
  };

  const handleEdit = (income) => {
    setEditingIncome(income);
    setFormData({
      title: income.title,
      amount: income.amount.toString(),
      currency: income.currency,
      category: income.category,
      source: income.source,
      date: new Date(income.date).toISOString().split('T')[0],
      frequency: income.frequency,
      description: income.description || '',
      isRecurring: income.isRecurring,
      tags: income.tags?.join(', ') || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this income record?')) return;
      try {
        await axios.delete(`/api/income/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Income deleted successfully');
      // Update list locally for instant UI feedback
      const next = incomes.filter(i => i._id !== id);
      setIncomes(next);
      setAnalytics(prev => {
        const total = next.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
        return prev ? { ...prev, totalIncome: total, totalIncomeCount: next.length } : prev;
      });
      // Refresh analytics from server in background
        fetchAnalytics();
      } catch (error) {
        toast.error('Failed to delete income');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      amount: '',
      currency: 'USD',
      category: '',
      source: '',
      date: new Date().toISOString().split('T')[0],
      frequency: 'One-time',
      description: '',
      isRecurring: false,
      tags: ''
    });
    setEditingIncome(null);
  };

  const handleDuplicate = async (income) => {
    try {
      await axios.post(`/api/income/${income._id}/duplicate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Income duplicated successfully');
      fetchIncomes();
      fetchAnalytics();
    } catch (error) {
      toast.error('Failed to duplicate income');
    }
  };

  const filteredIncomes = incomes.filter(income => {
    const matchesFilter = filter === 'all' || 
      (filter === 'recurring' && income.isRecurring) ||
      (filter === 'one-time' && !income.isRecurring) ||
      income.category === filter;
    
    const matchesSearch = income.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      income.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
      income.category.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getStatusBadge = (income) => {
    if (income.isRecurring) {
      return <Badge bg="success">Recurring</Badge>;
    }
    return <Badge bg="secondary">One-time</Badge>;
  };

  const chartData = analytics ? {
    labels: analytics.monthlyTrend?.map(item => item.month) || [],
    datasets: [{
      label: 'Monthly Income',
      data: analytics.monthlyTrend?.map(item => item.total) || [],
      borderColor: 'rgb(75, 192, 192)',
      backgroundColor: 'rgba(75, 192, 192, 0.2)',
      tension: 0.1
    }]
  } : null;

  const categoryData = analytics ? {
    labels: analytics.byCategory?.map(item => item.category) || [],
    datasets: [{
      data: analytics.byCategory?.map(item => item.total) || [],
      backgroundColor: [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'
      ]
    }]
  } : null;

  const handleExport = () => {
    const rows = [
      ['Date', 'Title', 'Category', 'Source', 'Amount', 'Currency', 'Frequency', 'Recurring', 'Description'],
      ...filteredIncomes.map(i => [
        new Date(i.date).toISOString().slice(0,10),
        i.title,
        i.category,
        i.source,
        i.amount,
        i.currency,
        i.frequency,
        i.isRecurring ? 'Yes' : 'No',
        (i.description || '').replace(/\n/g, ' ')
      ])
    ];
    const csv = '\ufeff' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `income_export_${new Date().toISOString().slice(0,10)}.csv`;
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
          <h2>Income Management</h2>
          <p className="text-muted">Track and manage your income sources</p>
        </Col>
        <Col xs="auto">
          <Button variant="primary" onClick={() => setShowModal(true)}>
            <FaPlus /> Add Income
          </Button>
        </Col>
      </Row>

      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-primary">
                {formatCurrency((analytics?.totalIncome ?? totalFromList) || 0)}
              </h5>
              <small className="text-muted">Total Income</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-success">{incomes.length}</h5>
              <small className="text-muted">Total Records</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-info">
                {incomes.filter(i => i.isRecurring).length}
              </h5>
              <small className="text-muted">Recurring Income</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <h5 className="text-warning">
                {analytics?.topSource?.source || 'N/A'}
              </h5>
              <small className="text-muted">Top Source</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filters and Search */}
      <Row className="mb-3">
        <Col md={6}>
          <Form.Control
            type="text"
            placeholder="Search income records..."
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
            <option value="recurring">Recurring</option>
            <option value="one-time">One-time</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Button variant="outline-secondary" onClick={handleToggleAnalytics}>
            <FaChartBar /> Analytics
          </Button>
        </Col>
      </Row>

      {/* Analytics Section */}
      {showAnalytics && analytics && (
        <Row className="mb-4">
          <Col md={8}>
            <Card>
              <Card.Header>Monthly Income Trend</Card.Header>
              <Card.Body>
                <Line data={chartData} options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' },
                    title: { display: true, text: 'Income Trend' }
                  }
                }} />
              </Card.Body>
            </Card>
          </Col>
          <Col md={4}>
            <Card>
              <Card.Header>Income by Category</Card.Header>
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

      {/* Income Table */}
      <Card>
        <Card.Header>
          <Row className="align-items-center">
            <Col>Income Records ({filteredIncomes.length})</Col>
            <Col xs="auto">
              <Button variant="outline-primary" size="sm" onClick={handleExport}>
                <FaDownload /> Export
              </Button>
            </Col>
          </Row>
        </Card.Header>
        <Card.Body>
          {filteredIncomes.length === 0 ? (
            <Alert variant="info">
              No income records found. Add your first income record to get started.
            </Alert>
          ) : (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Amount</th>
                  <th>Category</th>
                  <th>Source</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncomes.map(income => (
                  <tr key={income._id}>
                    <td>{income.title}</td>
                    <td>{formatCurrency(income.amount, income.currency)}</td>
                    <td>
                      <Badge bg="light" text="dark">{income.category}</Badge>
                    </td>
                    <td>{income.source}</td>
                    <td>{new Date(income.date).toLocaleDateString()}</td>
                    <td>{getStatusBadge(income)}</td>
                    <td>
                      <Dropdown>
                        <Dropdown.Toggle variant="outline-secondary" size="sm">
                          Actions
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item onClick={() => handleEdit(income)}>
                            <FaEdit /> Edit
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => handleDuplicate(income)}>
                            <FaEye /> Duplicate
                          </Dropdown.Item>
                          <Dropdown.Divider />
                          <Dropdown.Item 
                            onClick={() => handleDelete(income._id)}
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
            {editingIncome ? 'Edit Income' : 'Add New Income'}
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
                  <Form.Label>Source</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.source}
                    onChange={(e) => setFormData({...formData, source: e.target.value})}
                  />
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
                  <Form.Label>Frequency</Form.Label>
                  <Form.Select
                    value={formData.frequency}
                    onChange={(e) => setFormData({...formData, frequency: e.target.value})}
                  >
                    {frequencies.map(freq => (
                      <option key={freq} value={freq}>{freq.charAt(0).toUpperCase() + freq.slice(1)}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Check
                    type="checkbox"
                    label="Recurring Income"
                    checked={formData.isRecurring}
                    onChange={(e) => setFormData({...formData, isRecurring: e.target.checked})}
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
            <Form.Group className="mb-3">
              <Form.Label>Tags (comma-separated)</Form.Label>
              <Form.Control
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                placeholder="e.g., bonus, freelance, project"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingIncome ? 'Update' : 'Add'} Income
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default Income;
