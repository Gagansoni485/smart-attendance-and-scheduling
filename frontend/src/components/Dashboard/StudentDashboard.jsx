import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import { getStudentSchedule, getStudentAttendance, getNotifications } from '../../services/api';
import ScheduleCalendar from '../Schedule/ScheduleCalendar';
import AttendanceReport from '../Attendance/AttendanceReport';
import QRScanner from '../Attendance/QRScanner';
import NotificationList from '../Notifications/NotificationList';
import './Dashboard.css';

const StudentDashboard = () => {
  const [activeTab, setActiveTab] = useState('schedule');
  const [schedules, setSchedules] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalClasses: 0,
    present: 0,
    partial: 0,
    absent: 0,
    attendanceRate: 0
  });

  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Listen for real-time notifications
  useSocketEvent('notification', (data) => {
    if (data.target === 'students' || data.userId === user._id) {
      setNotifications(prev => [data, ...prev]);
    }
  });

  // Listen for class status changes
  useSocketEvent('class_status_changed', (data) => {
    setSchedules(prev => prev.map(schedule => 
      schedule._id === data.scheduleId 
        ? { ...schedule, status: data.status, statusBadge: getStatusBadge(data.status) }
        : schedule
    ));
  });

  // Show live QR when teacher generates for this department
  const [liveQR, setLiveQR] = useState(null);
  useSocketEvent('qr_generated', (data) => {
    // Listen for live QR codes from teacher
    setLiveQR(data);
  });
  useSocketEvent('qr_generated_all', (data) => {
    setLiveQR(data);
  });

  // Listen for QR deactivation
  useSocketEvent('qr_deactivated', (data) => {
    if (liveQR && liveQR.qrId === data.qrId) {
      setLiveQR(null);
    }
  });

  // Listen for attendance updates
  useSocketEvent('attendance_updated', (data) => {
    if (data.studentId === user._id) {
      fetchAttendanceData(); // Refresh attendance data
    }
  });

  // Listen for QR scan success to refresh data
  useSocketEvent('qr_scanned', (data) => {
    if (data.studentId === user._id) {
      fetchAttendanceData(); // Refresh attendance data
    }
  });

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchScheduleData(),
        fetchAttendanceData(),
        fetchNotifications()
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchScheduleData = async () => {
    try {
      const response = await getStudentSchedule();
      setSchedules(response.data);
    } catch (error) {
      console.error('Error fetching schedule:', error);
    }
  };

  const fetchAttendanceData = async () => {
    try {
      const response = await getStudentAttendance();
      setAttendance(response.data);
      
      // Calculate stats
      const total = response.data.length;
      const present = response.data.filter(a => a.status === 'present').length;
      const partial = response.data.filter(a => a.status === 'partial').length;
      const absent = response.data.filter(a => a.status === 'absent').length;
      
      setStats({
        totalClasses: total,
        present,
        partial,
        absent,
        attendanceRate: total > 0 ? Math.round(((present + partial/2) / total) * 100) : 0
      });
    } catch (error) {
      console.error('Error fetching attendance:', error);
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

  const markNotificationAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif._id === notificationId ? { ...notif, isRead: true } : notif
      )
    );
  };

  // Helper function to get status badge info
  const getStatusBadge = (status) => {
    const badges = {
      scheduled: { color: 'blue', text: 'Scheduled', icon: '📅' },
      live: { color: 'green', text: 'Live', icon: '🔴' },
      over: { color: 'gray', text: 'Over', icon: '✅' },
      cancelled: { color: 'red', text: 'Cancelled', icon: '❌' }
    };
    return badges[status] || badges.scheduled;
  };

  const getUpcomingClasses = () => {
    const now = new Date();
    return schedules
      .filter(schedule => {
        const scheduleDate = new Date(`${schedule.date}T${schedule.startTime}`);
        return scheduleDate > now;
      })
      .slice(0, 3); // Show only next 3 classes
  };

  const getTodaysSchedule = () => {
    const today = new Date().toISOString().split('T')[0];
    return schedules.filter(schedule => schedule.date === today);
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="user-welcome">
          <h1>Welcome, {user.name}!</h1>
          <p>Student Dashboard - {user.department} • {user.year}</p>
        </div>
        <div className="connection-status">
          <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
          {isConnected ? 'Live Updates Connected' : 'Disconnected'}
        </div>
      </div>

      {/* Quick Stats */}
      {/* Live QR Display */}
      {liveQR && (
        <div className="live-qr-banner">
          <div className="qr-info-section">
            <div className="stat-icon">📱</div>
            <div className="qr-details">
              <h3>Live QR Code • {liveQR.subjectName || 'Class'}</h3>
              <p><strong>Code:</strong> {liveQR.qrCode?.shortCode || liveQR.shortCode} • <strong>Type:</strong> {liveQR.qrCode?.type || liveQR.type || 'entry'}</p>
              <p><strong>Teacher:</strong> {liveQR.teacherName || 'Unknown'} • Valid for 10 minutes</p>
            </div>
          </div>
          <div className="qr-visual-section">
            {(liveQR.qrCode?.dataUrl || liveQR.qrCode?.qrImageUrl || liveQR.dataUrl) && (
              <img 
                src={liveQR.qrCode?.dataUrl || liveQR.qrCode?.qrImageUrl || liveQR.dataUrl} 
                alt="Live QR Code" 
                className="live-qr-image"
              />
            )}
            <button 
              onClick={() => setActiveTab('scanner')} 
              className="scan-now-btn"
            >
              Scan Now
            </button>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>{stats.attendanceRate}%</h3>
            <p>Attendance Rate</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>{stats.present}</h3>
            <p>Present</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⚠️</div>
          <div className="stat-content">
            <h3>{stats.partial}</h3>
            <p>Partial</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">❌</div>
          <div className="stat-content">
            <h3>{stats.absent}</h3>
            <p>Absent</p>
          </div>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="dashboard-tabs">
        <button 
          className={activeTab === 'schedule' ? 'active' : ''}
          onClick={() => setActiveTab('schedule')}
        >
          📅 My Schedule
        </button>
        <button 
          className={activeTab === 'attendance' ? 'active' : ''}
          onClick={() => setActiveTab('attendance')}
        >
          📊 Attendance
        </button>
        <button 
          className={activeTab === 'scanner' ? 'active' : ''}
          onClick={() => setActiveTab('scanner')}
        >
          📱 QR Scanner
        </button>
        <button 
          className={activeTab === 'notifications' ? 'active' : ''}
          onClick={() => setActiveTab('notifications')}
        >
          🔔 Notifications
        </button>
      </div>

      <div className="dashboard-content">
        {activeTab === 'schedule' && (
          <div className="schedule-content">
            <div className="today-schedule">
              <h3>Today's Classes</h3>
              {getTodaysSchedule().length > 0 ? (
                <div className="class-list">
                  {getTodaysSchedule().map(schedule => {
                    const badge = getStatusBadge(schedule.status || 'scheduled');
                    return (
                      <div key={schedule._id} className="class-item">
                        <div className="class-time">
                          {schedule.startTime} - {schedule.endTime}
                        </div>
                        <div className="class-details">
                          <h4>{schedule.subjectId?.name}</h4>
                          <p>{schedule.location?.building || 'N/A'}, Room {schedule.location?.room || 'N/A'}</p>
                        </div>
                        <div className="class-status">
                          <span className={`status-badge ${badge.color}`}>
                            {badge.icon} {badge.text}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="no-classes">No classes scheduled for today</p>
              )}
            </div>

            <div className="upcoming-classes">
              <h3>Upcoming Classes</h3>
              {getUpcomingClasses().length > 0 ? (
                <div className="class-list">
                  {getUpcomingClasses().map(schedule => {
                    const badge = getStatusBadge(schedule.status || 'scheduled');
                    return (
                      <div key={schedule._id} className="class-item">
                        <div className="class-date">
                          {new Date(schedule.date).toLocaleDateString('en-US', { 
                            weekday: 'short', 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </div>
                        <div className="class-time">
                          {schedule.startTime} - {schedule.endTime}
                        </div>
                        <div className="class-details">
                          <h4>{schedule.subjectId?.name}</h4>
                          <p>{schedule.location?.building || 'N/A'}, Room {schedule.location?.room || 'N/A'}</p>
                        </div>
                        <div className="class-status">
                          <span className={`status-badge ${badge.color}`}>
                            {badge.icon} {badge.text}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="no-classes">No upcoming classes</p>
              )}
            </div>

            <div className="full-schedule">
              <h3>Full Schedule</h3>
              <ScheduleCalendar 
                schedules={schedules} 
                view="student"
              />
            </div>
          </div>
        )}

        {activeTab === 'attendance' && (
          <AttendanceReport 
            studentId={user._id}
            timeframe="month"
          />
        )}

        {activeTab === 'scanner' && (
          <div className="scanner-content">
            <QRScanner />
            <div className="scanner-info">
              <h3>How to mark attendance:</h3>
              <ol>
                <li>Attend your class at the scheduled time</li>
                <li>Open the QR scanner when the teacher generates the code</li>
                <li>Scan the entry QR code when you arrive</li>
                <li>Scan the exit QR code when you leave</li>
                <li>Your attendance will be recorded automatically</li>
              </ol>
              
              <div className="attendance-tips">
                <h4>Important:</h4>
                <ul>
                  <li>Ensure location services are enabled</li>
                  <li>You must be within the classroom geofence (50m radius)</li>
                  <li>QR codes expire after 30 seconds</li>
                  <li>Contact your teacher if you face any issues</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <NotificationList 
            notifications={notifications}
            onMarkAsRead={markNotificationAsRead}
          />
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;