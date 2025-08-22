import React from 'react';
import { Navbar, Nav, Container, NavDropdown } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaChartLine, FaMoneyBillWave, FaCreditCard, FaPiggyBank, FaUser } from 'react-icons/fa';

const NavigationBar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={Link} to="/dashboard">
          <FaChartLine className="me-2" />
          Personal Finance Manager
        </Navbar.Brand>
        
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/dashboard">
              <FaChartLine className="me-1" />
              Dashboard
            </Nav.Link>
            <Nav.Link as={Link} to="/income">
              <FaMoneyBillWave className="me-1" />
              Income
            </Nav.Link>
            <Nav.Link as={Link} to="/expenses">
              <FaCreditCard className="me-1" />
              Expenses
            </Nav.Link>
            <Nav.Link as={Link} to="/budget">
              <FaChartLine className="me-1" />
              Budget
            </Nav.Link>
            <Nav.Link as={Link} to="/goals">
              <FaPiggyBank className="me-1" />
              Goals
            </Nav.Link>
          </Nav>
          
          <Nav>
            <NavDropdown 
              title={
                <span>
                  <FaUser className="me-1" />
                  {user?.name || 'User'}
                </span>
              } 
              id="basic-nav-dropdown"
            >
              <NavDropdown.Item as={Link} to="/profile">
                <FaUser className="me-2" />
                Profile
              </NavDropdown.Item>
              <NavDropdown.Divider />
              <NavDropdown.Item onClick={handleLogout}>
                Logout
              </NavDropdown.Item>
            </NavDropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default NavigationBar;
