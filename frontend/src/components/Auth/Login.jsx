import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext.jsx';
import './Auth.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'student'
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login, user } = useAuth();
  const { connectSocket } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already logged in
  useEffect(() => {
    if (user && user.role) {
      const dashboardPath = getDashboardPath(user.role);
      const targetPath = location.state?.from || dashboardPath;
      console.log('User state changed, redirecting to:', targetPath);
      navigate(targetPath, { replace: true });
    }
  }, [user, navigate, location]);

  const getDashboardPath = (role) => {
    switch (role) {
      case 'student':
        return '/student/dashboard';
      case 'teacher':
        return '/teacher/dashboard';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/login';
    }
  };

  const from = location.state?.from?.pathname || (user ? getDashboardPath(user.role) : '/login');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when field is edited
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      console.log('Attempting login with:', { email: formData.email, role: formData.role });
      const response = await login(formData);
      console.log('Login response:', response);
      console.log('Full response structure:', JSON.stringify(response, null, 2));
      
      // Socket connection is handled in the AuthContext after successful login
      // The AuthContext login function already processes the response and sets user state
      // We just need to navigate to the appropriate dashboard
      
      // Multiple ways to get user role, in order of preference:
      let userRole = null;
      
      // Method 1: From response.data.user.role (direct from API)
      if (response?.data?.user?.role) {
        userRole = response.data.user.role;
        console.log('Got user role from response.data.user.role:', userRole);
      }
      // Method 2: From response.data.data.user.role (nested data structure)
      else if (response?.data?.data?.user?.role) {
        userRole = response.data.data.user.role;
        console.log('Got user role from response.data.data.user.role:', userRole);
      }
      // Method 3: From current user state (set by AuthContext)
      else if (user?.role) {
        userRole = user.role;
        console.log('Got user role from current user state:', userRole);
      }
      
      if (userRole) {
        const dashboardPath = getDashboardPath(userRole);
        console.log('Navigating to:', dashboardPath);
        navigate(dashboardPath, { replace: true });
      } else {
        // Final fallback: wait for AuthContext to update user state
        console.log('No user role found, waiting for AuthContext to update...');
        setTimeout(() => {
          if (user?.role) {
            const dashboardPath = getDashboardPath(user.role);
            console.log('Delayed navigation to:', dashboardPath);
            navigate(dashboardPath, { replace: true });
          } else {
            console.error('Unable to determine user role for navigation');
            setErrors({ submit: 'Login successful but unable to redirect. Please refresh the page.' });
          }
        }, 200);
      }
    } catch (error) {
      console.error('Login error:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      
      let errorMessage = 'Login failed. Please try again.';
      
      if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
        errorMessage = `Cannot connect to server at ${API_BASE_URL}. Please ensure the backend is running and accessible.`;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setErrors({
        submit: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role) => {
    const demoAccounts = {
      student: {
        email: 'student@demo.com',
        password: 'demo123',
        role: 'student'
      },
      teacher: {
        email: 'teacher@demo.com',
        password: 'demo123',
        role: 'teacher'
      },
      admin: {
        email: 'admin@demo.com',
        password: 'demo123',
        role: 'admin'
      }
    };

    setFormData(demoAccounts[role]);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Login to Smart Attendance</h2>
          <p>Enter your credentials to access your account</p>
        </div>

        {errors.submit && (
          <div className="error-message">
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="role">I am a</label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className={errors.role ? 'error' : ''}
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="admin">Administrator</option>
            </select>
            {errors.role && <span className="error-text">{errors.role}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? 'error' : ''}
              placeholder="Enter your email"
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-input-container">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={errors.password ? 'error' : ''}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>

          <button 
            type="submit" 
            className="auth-button"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="demo-section">
          <p>Quick Demo Login:</p>
          <div className="demo-buttons">
            <button 
              type="button" 
              className="demo-btn student"
              onClick={() => handleDemoLogin('student')}
            >
              Student Demo
            </button>
            <button 
              type="button" 
              className="demo-btn teacher"
              onClick={() => handleDemoLogin('teacher')}
            >
              Teacher Demo
            </button>
            <button 
              type="button" 
              className="demo-btn admin"
              onClick={() => handleDemoLogin('admin')}
            >
              Admin Demo
            </button>
          </div>
        </div>

        <div className="auth-footer">
          <p>
            Don't have an account? <Link to="/register">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;