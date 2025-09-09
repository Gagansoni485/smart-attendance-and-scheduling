import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  // Student navigation items
  const studentNavItems = [
    { path: '/student/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/student/schedule', label: 'My Schedule', icon: '📅' },
    { path: '/student/attendance', label: 'Attendance', icon: '✅' },
    { path: '/student/scanner', label: 'QR Scanner', icon: '📱' },
    { path: '/student/notifications', label: 'Notifications', icon: '🔔' },
  ];

  // Teacher navigation items
  const teacherNavItems = [
    { path: '/teacher/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/teacher/schedule/create', label: 'Create Schedule', icon: '➕' },
    { path: '/teacher/schedule/list', label: 'My Schedules', icon: '📅' },
    { path: '/teacher/attendance', label: 'Attendance', icon: '✅' },
    { path: '/teacher/qr/generator', label: 'QR Generator', icon: '📱' },
    { path: '/teacher/notifications', label: 'Notifications', icon: '🔔' },
  ];

  // Admin navigation items
  const adminNavItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/admin/users', label: 'User Management', icon: '👥' },
    { path: '/admin/reports', label: 'Reports', icon: '📈' },
    { path: '/admin/settings', label: 'Settings', icon: '⚙️' },
  ];

  const getNavItems = () => {
    switch (user.role) {
      case 'student': return studentNavItems;
      case 'teacher': return teacherNavItems;
      case 'admin': return adminNavItems;
      default: return [];
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h3>Navigation</h3>
      </div>

      <nav className="sidebar-nav">
        <ul>
          {getNavItems().map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <p className="user-name">{user.name}</p>
            <p className="user-role">{user.role}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;