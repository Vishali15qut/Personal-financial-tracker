import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Form, Alert, Badge, Modal } from 'react-bootstrap';
import { FaUser, FaEnvelope, FaCalendar, FaGlobe, FaEdit, FaKey, FaTrash, FaSave } from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user, token, updateProfile, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Profile form state
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    currency: 'USD',
    timezone: 'UTC'
  });

  // Password change form state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' }
  ];

  const timezones = [
    'UTC',
    'Asia/Kolkata',
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
    'Europe/London', 'Europe/Paris', 'Europe/Berlin',
    'Asia/Tokyo', 'Asia/Shanghai'
  ];

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        currency: user.currency || 'USD',
        timezone: user.timezone || 'UTC'
      });
    }
  }, [user]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await updateProfile(profileData);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    
    try {
      await axios.put('/api/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Password changed successfully');
      setShowPasswordModal(false);
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountDelete = async () => {
    setLoading(true);
    
    try {
      await axios.delete('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Account deleted successfully');
      logout();
    } catch (error) {
      toast.error('Failed to delete account');
    } finally {
      setLoading(false);
      setShowDeleteModal(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getCurrencySymbol = (currencyCode) => {
    const currency = currencies.find(c => c.code === currencyCode);
    return currency ? currency.symbol : currencyCode;
  };

  if (!user) {
    return (
      <Container className="mt-4">
        <Alert variant="warning">
          Please log in to view your profile.
        </Alert>
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <Row className="mb-4">
        <Col>
          <h2>Profile Settings</h2>
          <p className="text-muted">Manage your account information and preferences</p>
        </Col>
      </Row>

      <Row>
        {/* Profile Information */}
        <Col md={8}>
          <Card className="mb-4">
            <Card.Header>
              <h5 className="mb-0">
                <FaUser className="me-2" />
                Personal Information
              </h5>
            </Card.Header>
            <Card.Body>
              <Form onSubmit={handleProfileUpdate}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Full Name *</Form.Label>
                      <Form.Control
                        type="text"
                        value={profileData.name}
                        onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Email Address *</Form.Label>
                      <Form.Control
                        type="email"
                        value={profileData.email}
                        onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Preferred Currency</Form.Label>
                      <Form.Select
                        value={profileData.currency}
                        onChange={(e) => setProfileData({...profileData, currency: e.target.value})}
                      >
                        {currencies.map(currency => (
                          <option key={currency.code} value={currency.code}>
                            {currency.symbol} {currency.name} ({currency.code})
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Timezone</Form.Label>
                      <Form.Select
                        value={profileData.timezone}
                        onChange={(e) => setProfileData({...profileData, timezone: e.target.value})}
                      >
                        {timezones.map(timezone => (
                          <option key={timezone} value={timezone}>
                            {timezone}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>
                <Button 
                  variant="primary" 
                  type="submit" 
                  disabled={loading}
                  className="me-2"
                >
                  <FaSave className="me-2" />
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </Form>
            </Card.Body>
          </Card>

          {/* Account Security */}
          <Card className="mb-4">
            <Card.Header>
              <h5 className="mb-0">
                <FaKey className="me-2" />
                Security Settings
              </h5>
            </Card.Header>
            <Card.Body>
              <Row className="align-items-center">
                <Col>
                  <h6>Password</h6>
                  <p className="text-muted mb-0">Update your password to keep your account secure</p>
                </Col>
                <Col xs="auto">
                  <Button 
                    variant="outline-primary" 
                    onClick={() => setShowPasswordModal(true)}
                  >
                    <FaKey className="me-2" />
                    Change Password
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {/* Account Management */}
          <Card className="mb-4">
            <Card.Header>
              <h5 className="mb-0 text-danger">
                <FaTrash className="me-2" />
                Danger Zone
              </h5>
            </Card.Header>
            <Card.Body>
              <Row className="align-items-center">
                <Col>
                  <h6>Delete Account</h6>
                  <p className="text-muted mb-0">
                    Permanently delete your account and all associated data. This action cannot be undone.
                  </p>
                </Col>
                <Col xs="auto">
                  <Button 
                    variant="outline-danger" 
                    onClick={() => setShowDeleteModal(true)}
                  >
                    <FaTrash className="me-2" />
                    Delete Account
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>

        {/* Account Summary */}
        <Col md={4}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Account Summary</h5>
            </Card.Header>
            <Card.Body>
              <div className="text-center mb-4">
                <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center" 
                     style={{ width: '80px', height: '80px', fontSize: '2rem' }}>
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <h5 className="mt-3 mb-1">{user.name}</h5>
                <p className="text-muted mb-0">{user.email}</p>
              </div>

              <div className="mb-3">
                <div className="d-flex align-items-center mb-2">
                  <FaCalendar className="me-2 text-muted" />
                  <span className="text-muted">Member since</span>
                </div>
                <div className="fw-bold">{formatDate(user.createdAt)}</div>
              </div>

              <div className="mb-3">
                <div className="d-flex align-items-center mb-2">
                  <FaGlobe className="me-2 text-muted" />
                  <span className="text-muted">Last login</span>
                </div>
                <div className="fw-bold">{formatDate(user.lastLogin)}</div>
              </div>

              <div className="mb-3">
                <div className="d-flex align-items-center mb-2">
                  <span className="me-2 text-muted">💰</span>
                  <span className="text-muted">Currency</span>
                </div>
                <div className="fw-bold">
                  {getCurrencySymbol(user.currency)} {user.currency}
                </div>
              </div>

              <div className="mb-3">
                <div className="d-flex align-items-center mb-2">
                  <span className="me-2 text-muted">🕐</span>
                  <span className="text-muted">Timezone</span>
                </div>
                <div className="fw-bold">{user.timezone || 'UTC'}</div>
              </div>

              <div>
                <div className="d-flex align-items-center mb-2">
                  <span className="me-2 text-muted">📊</span>
                  <span className="text-muted">Status</span>
                </div>
                <Badge bg={user.isActive ? 'success' : 'secondary'}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Password Change Modal */}
      <Modal show={showPasswordModal} onHide={() => setShowPasswordModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Change Password</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handlePasswordChange}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Current Password *</Form.Label>
              <Form.Control
                type="password"
                value={passwordData.currentPassword}
                onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>New Password *</Form.Label>
              <Form.Control
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                required
              />
              <Form.Text className="text-muted">
                Password must be at least 6 characters long
              </Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Confirm New Password *</Form.Label>
              <Form.Control
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowPasswordModal(false)}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              type="submit"
              disabled={loading}
            >
              {loading ? 'Changing...' : 'Change Password'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Account Modal */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title className="text-danger">Delete Account</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Alert variant="danger">
            <h6>⚠️ Warning: This action cannot be undone!</h6>
            <p className="mb-0">
              Deleting your account will permanently remove all your data including:
            </p>
            <ul className="mb-0 mt-2">
              <li>All income and expense records</li>
              <li>Budget settings and goals</li>
              <li>Account preferences and settings</li>
              <li>All associated data and analytics</li>
            </ul>
          </Alert>
          <p>
            Are you absolutely sure you want to delete your account? 
            This action cannot be reversed.
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="danger" 
            onClick={handleAccountDelete}
            disabled={loading}
          >
            {loading ? 'Deleting...' : 'Yes, Delete My Account'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Profile;
