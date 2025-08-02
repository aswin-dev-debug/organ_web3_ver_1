import React, { useState } from 'react';
import './Auth.css';

const Login = ({ onLogin, onSwitchToRegister }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'donor'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Try to connect to backend
      const response = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        onLogin(data);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Invalid credentials');
      }
    } catch (err) {
      // If backend is not running, use mock data for testing
      console.log('Backend not available, using mock login');
      
      // Mock user data for testing
      const mockUsers = {
        'donor@example.com': {
          user: {
            id: 1,
            email: 'donor@example.com',
            role: 'donor',
            name: 'John Doe',
            bloodGroup: 'O+',
            isActive: true
          },
          token: 'mock-jwt-token'
        },
        'recipient@example.com': {
          user: {
            id: 2,
            email: 'recipient@example.com',
            role: 'recipient',
            name: 'Jane Smith',
            bloodGroup: 'A+',
            organNeeded: 'kidney',
            urgencyLevel: 3,
            isActive: true
          },
          token: 'mock-jwt-token'
        },
        'hospital@example.com': {
          user: {
            id: 3,
            email: 'hospital@example.com',
            role: 'hospital',
            name: 'City General Hospital',
            isActive: true
          },
          token: 'mock-jwt-token'
        }
      };

      const mockUser = mockUsers[formData.email];
      if (mockUser && formData.password === 'password') {
        onLogin(mockUser);
      } else {
        setError('Invalid credentials. Use: donor@example.com, recipient@example.com, or hospital@example.com with password: "password"');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>🫀 Welcome to LifeLink</h2>
        <p className="auth-subtitle">Sign in to your account</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="role">Login as</label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              <option value="donor">Organ Donor</option>
              <option value="recipient">Organ Recipient</option>
              <option value="hospital">Hospital Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          
          <button 
            type="submit" 
            className="auth-button primary"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        
        <div className="auth-footer">
          <p>Don't have an account? 
            <button 
              className="link-button" 
              onClick={onSwitchToRegister}
            >
              Register here
            </button>
          </p>
          <p style={{ fontSize: '0.8rem', marginTop: '1rem', color: '#95a5a6' }}>
            <strong>Test Accounts:</strong><br/>
            donor@example.com / password<br/>
            recipient@example.com / password<br/>
            hospital@example.com / password
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login; 