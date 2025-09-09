import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import { 
  getSystemStats, 
  getRecentActivities, 
  getUsers, 
  getNotifications,
  exportData 
} from '../../services/api.js';
import './Dashboard.css';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalAttendance: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState('week');

  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  // Listen for real-time system updates
  useSocketEvent('attendance_updated', (data) => {
    fetchSystemStats(); // Refresh stats
    fetchRecentActivities(); // Refresh activities
  });

  useSocketEvent('qr_generated', (data) => {
    fetchRecentActivities(); // Refresh activities
  });

  useSocketEvent('qr_scanned', (data) => {
    fetchSystemStats(); // Refresh stats
    fetchRecentActivities(); // Refresh activities
  });

  useSocketEvent('notification', (data) => {
    if (data.target === 'admin' || data.userId === user._id) {
      setNotifications(prev => [data, ...prev]);
    }
  });

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchSystemStats(),
        fetchRecentActivities(),
        fetchUsers(),
        fetchNotifications()
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSystemStats = async () => {
    try {
      const response = await getSystemStats({ timeRange });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching system stats:', error);
    }
  };

  const fetchRecentActivities = async () => {
    try {
      const response = await getRecentActivities();
      setRecentActivities(response.data);
    } catch (error) {
      console.error('Error fetching recent activities:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await getUsers();
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await getNotifications();
      setNotifications(response.data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const handleExport = async (type) => {
    try {
      const response = await exportData(type, timeRange);
      
      // Create download link
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${type}-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export data');
    }
  };

  const markNotificationAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif._id === notificationId ? { ...notif, isRead: true } : notif
      )
    );
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const getRecentRegistrations = () => {
    return users
      .filter(u => new Date(u.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .slice(0, 5);
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="user-welcome">
          <h1>Admin Dashboard</h1>
          <p>System Overview & Management</p>
        </div>
        <div className="header-controls">
          <div className="connection-status">
            <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
            {isConnected ? 'Live Updates Connected' : 'Disconnected'}
          </div>
          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)}
            className="time-filter"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="stats-grid">
        <div className="stat-card admin">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <h3>{formatNumber(stats.totalUsers)}</h3>
            <p>Total Users</p>
            <div className="stat-breakdown">
              <span>{stats.totalStudents} Students</span>
              <span>{stats.totalTeachers} Teachers</span>
            </div>
          </div>
        </div>
        <div className="stat-card admin">
          <div className="stat-icon">📚</div>
          <div className="stat-content">
            <h3>{formatNumber(stats.totalClasses)}</h3>
            <p>Classes Conducted</p>
            <div className="stat-breakdown">
              <span>This {timeRange}</span>
            </div>
          </div>
        </div>
        <div className="stat-card admin">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>{formatNumber(stats.totalAttendance)}</h3>
            <p>Attendance Records</p>
            <div className="stat-breakdown">
              <span>This {timeRange}</span>
            </div>
          </div>
        </div>
        <div className="stat-card admin">
          <div className="stat-icon">📱</div>
          <div className="stat-content">
            <h3>{(stats.totalAttendance / stats.totalClasses || 0).toFixed(1)}</h3>
            <p>Avg. Attendance/Class</p>
            <div className="stat-breakdown">
              <span>This {timeRange}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="dashboard-tabs">
        <button 
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button 
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          👥 Users
        </button>
        <button 
          className={activeTab === 'activities' ? 'active' : ''}
          onClick={() => setActiveTab('activities')}
        >
          📝 Activities
        </button>
        <button 
          className={activeTab === 'notifications' ? 'active' : ''}
          onClick={() => setActiveTab('notifications')}
        >
          🔔 Notifications
        </button>
        <button 
          className={activeTab === 'exports' ? 'active' : ''}
          onClick={() => setActiveTab('exports')}
        >
          📤 Exports
        </button>
      </div>

      <div className="dashboard-content">
        {activeTab === 'overview' && (
          <div className="overview-content">
            <div className="recent-activities">
              <h3>Recent Activities</h3>
              <div className="activities-list">
                {recentActivities.slice(0, 10).map(activity => (
                  <div key={activity._id} className="activity-item">
                    <div className="activity-icon">
                      {activity.action === 'login' && '🔐'}
                      {activity.action === 'qr_generate' && '📱'}
                      {activity.action === 'qr_scan' && '📲'}
                      {activity.action === 'attendance_marked' && '✅'}
                    </div>
                    <div className="activity-details">
                      <p>
                        <strong>{activity.actorId?.name}</strong> ({activity.role}) 
                        {activity.action === 'login' && ' logged in'}
                        {activity.action === 'qr_generate' && ' generated a QR code'}
                        {activity.action === 'qr_scan' && ' scanned a QR code'}
                        {activity.action === 'attendance_marked' && ' marked attendance'}
                      </p>
                      <span className="activity-time">
                        {new Date(activity.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="recent-registrations">
              <h3>Recent Registrations</h3>
              {getRecentRegistrations().length > 0 ? (
                <div className="registrations-list">
                  {getRecentRegistrations().map(user => (
                    <div key={user._id} className="user-item">
                      <div className="user-avatar">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="user-details">
                        <h4>{user.name}</h4>
                        <p>{user.role} • {user.department}</p>
                        <span className="registration-date">
                          Joined {new Date(user.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No recent registrations</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="users-content">
            <h3>User Management</h3>
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user._id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar small">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          {user.name}
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span className={`role-badge ${user.role}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>{user.department || '-'}</td>
                      <td>
                        <span className="status-badge active">Active</span>
                      </td>
                      <td>
                        <button className="action-btn view">View</button>
                        <button className="action-btn edit">Edit</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <div className="activities-content">
            <h3>System Activities</h3>
            <div className="activities-filters">
              <select>
                <option>All Actions</option>
                <option>Login</option>
                <option>QR Generation</option>
                <option>QR Scan</option>
                <option>Attendance</option>
              </select>
              <select>
                <option>All Users</option>
                <option>Students</option>
                <option>Teachers</option>
                <option>Admins</option>
              </select>
              <input type="date" placeholder="From Date" />
              <input type="date" placeholder="To Date" />
              <button className="filter-btn">Apply Filters</button>
            </div>
            <div className="activities-list full">
              {recentActivities.map(activity => (
                <div key={activity._id} className="activity-item detailed">
                  <div className="activity-icon">
                    {activity.action === 'login' && '🔐'}
                    {activity.action === 'qr_generate' && '📱'}
                    {activity.action === 'qr_scan' && '📲'}
                    {activity.action === 'attendance_marked' && '✅'}
                  </div>
                  <div className="activity-details">
                    <p>
                      <strong>{activity.actorId?.name}</strong> ({activity.role}) 
                      {activity.action === 'login' && ' logged in from '}
                      {activity.action === 'qr_generate' && ' generated a QR code for '}
                      {activity.action === 'qr_scan' && ' scanned a QR code for '}
                      {activity.action === 'attendance_marked' && ' marked attendance for '}
                      {activity.details?.scheduleId && 'a class'}
                    </p>
                    <div className="activity-meta">
                      <span>IP: {activity.details?.ip || 'N/A'}</span>
                      <span>Device: {activity.details?.deviceId || 'N/A'}</span>
                      <span className="activity-time">
                        {new Date(activity.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="notifications-content">
            <h3>System Notifications</h3>
            <NotificationList 
              notifications={notifications}
              onMarkAsRead={markNotificationAsRead}
              adminView={true}
            />
          </div>
        )}

        {activeTab === 'exports' && (
          <div className="exports-content">
            <h3>Data Export</h3>
            <div className="export-options">
              <div className="export-card">
                <h4>Attendance Data</h4>
                <p>Export attendance records for all users</p>
                <button 
                  onClick={() => handleExport('attendance')}
                  className="export-btn"
                >
                  Export CSV
                </button>
              </div>
              <div className="export-card">
                <h4>User Data</h4>
                <p>Export all user information</p>
                <button 
                  onClick={() => handleExport('users')}
                  className="export-btn"
                >
                  Export CSV
                </button>
              </div>
              <div className="export-card">
                <h4>Class Schedule</h4>
                <p>Export all class schedules</p>
                <button 
                  onClick={() => handleExport('schedules')}
                  className="export-btn"
                >
                  Export CSV
                </button>
              </div>
              <div className="export-card">
                <h4>System Logs</h4>
                <p>Export system activity logs</p>
                <button 
                  onClick={() => handleExport('logs')}
                  className="export-btn"
                >
                  Export CSV
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;