import React, { useState, useEffect } from 'react';
import { getTeacherSchedule, getClassAttendance, generateQRCode, deactivateQR, getTeacherNotifications, cancelSchedule } from '../../services/api';
import ScheduleCalendar from '../Schedule/ScheduleCalendar.jsx';
import ScheduleForm from '../Schedule/ScheduleForm.jsx';
import QRGenerator from '../QR/QRGenerator.jsx';
import AttendanceList from '../Attendance/AttendanceList.jsx';
import './Dashboard.css';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';

const TeacherDashboard = () => {
  const [activeTab, setActiveTab] = useState('schedule');
  const [schedules, setSchedules] = useState([]);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    fetchSchedules();
  }, []);

  // Listen for attendance updates to refresh data
  useSocketEvent('attendance_updated', (data) => {
    if (selectedSchedule && data.scheduleId === selectedSchedule._id) {
      fetchAttendance(selectedSchedule._id); // Refresh attendance for current schedule
    }
  });

  useSocketEvent('qr_scanned', (data) => {
    if (selectedSchedule && data.scheduleId === selectedSchedule._id) {
      fetchAttendance(selectedSchedule._id); // Refresh attendance for current schedule
    }
  });

  useSocketEvent('student_scanned', (data) => {
    if (selectedSchedule && data.scheduleId === selectedSchedule._id) {
      fetchAttendance(selectedSchedule._id); // Refresh attendance for current schedule
      // Show notification
      console.log(`${data.studentName} (${data.rollNo}) marked attendance: ${data.status}`);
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

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const response = await getTeacherSchedule();
      setSchedules(response.data);
    } catch (error) {
      console.error('Error fetching schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await getTeacherNotifications();
      setNotifications(response.data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchAttendance = async (scheduleId) => {
    try {
      setLoading(true);
      const response = await getClassAttendance(scheduleId);
      setAttendance(response.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async (scheduleId, type) => {
    try {
      const response = await generateQRCode(scheduleId, type);
      // Show QR code to teacher
      console.log('QR Generated:', response.data);
      
      // Refresh schedules to show updated status
      fetchSchedules();
    } catch (error) {
      console.error('Error generating QR:', error);
    }
  };

  const handleCancelSchedule = async (scheduleId, reason = 'Cancelled by teacher') => {
    try {
      await cancelSchedule(scheduleId, reason);
      // Refresh schedules to show updated status
      fetchSchedules();
    } catch (error) {
      console.error('Error cancelling schedule:', error);
    }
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

  const handleSelectSchedule = (schedule) => {
    setSelectedSchedule(schedule);
    fetchAttendance(schedule._id);
    setActiveTab('attendance');
  };

  const handleScheduleCreated = (newSchedule) => {
    setSchedules(prev => [...prev, newSchedule]);
    setActiveTab('schedule');
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="user-welcome">
          <h1>Teacher Dashboard</h1>
          <p>Class Schedules, Attendance and QR</p>
        </div>
        <div className="header-controls"></div>
      </div>
      <div className="dashboard-tabs">
          <button 
            className={activeTab === 'schedule' ? 'active' : ''}
            onClick={() => setActiveTab('schedule')}
          >
            My Schedule
          </button>
          <button 
            className={activeTab === 'create' ? 'active' : ''}
            onClick={() => setActiveTab('create')}
          >
            Create Schedule
          </button>
          <button 
            className={activeTab === 'attendance' ? 'active' : ''}
            onClick={() => setActiveTab('attendance')}
          >
            Attendance
          </button>
          <button 
            className={activeTab === 'qr' ? 'active' : ''}
            onClick={() => setActiveTab('qr')}
          >
            QR Generator
          </button>
        </div>
      <div className="dashboard-content">
        {activeTab === 'schedule' && (
          <div className="schedule-content">
            <div className="schedule-header">
              <h3>My Classes</h3>
            </div>
            <div className="schedule-list">
              {schedules.map(schedule => {
                const badge = getStatusBadge(schedule.status || 'scheduled');
                const now = new Date();
                const scheduleDate = new Date(`${schedule.date}T${schedule.startTime}`);
                const endTime = new Date(`${schedule.date}T${schedule.endTime}`);
                
                return (
                  <div key={schedule._id} className="schedule-item">
                    <div className="schedule-time">
                      <div className="date">{new Date(schedule.date).toLocaleDateString()}</div>
                      <div className="time">{schedule.startTime} - {schedule.endTime}</div>
                    </div>
                    <div className="schedule-details">
                      <h4>{schedule.subjectId?.name}</h4>
                      <p>{schedule.location?.building || 'N/A'}, Room {schedule.location?.room || 'N/A'}</p>
                    </div>
                    <div className="schedule-status">
                      <span className={`status-badge ${badge.color}`}>
                        {badge.icon} {badge.text}
                      </span>
                    </div>
                    <div className="schedule-actions">
                      {schedule.status === 'scheduled' && now >= scheduleDate && now <= endTime && (
                        <button 
                          onClick={() => handleGenerateQR(schedule._id, 'entry')}
                          className="btn-generate-qr"
                        >
                          Start Class
                        </button>
                      )}
                      {schedule.status === 'live' && (
                        <button 
                          onClick={() => handleSelectSchedule(schedule)}
                          className="btn-view-attendance"
                        >
                          View Attendance
                        </button>
                      )}
                      {(schedule.status === 'scheduled' || schedule.status === 'live') && (
                        <button 
                          onClick={() => handleCancelSchedule(schedule._id)}
                          className="btn-cancel"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <ScheduleCalendar 
              schedules={schedules} 
              onSelectSchedule={handleSelectSchedule}
            />
          </div>
        )}

        {activeTab === 'create' && (
          <ScheduleForm 
            onScheduleCreated={handleScheduleCreated}
            onCancel={() => setActiveTab('schedule')}
          />
        )}

        {activeTab === 'attendance' && selectedSchedule && (
          <AttendanceList 
            attendance={attendance}
            schedule={selectedSchedule}
            onRefresh={() => fetchAttendance(selectedSchedule._id)}
          />
        )}

        {activeTab === 'qr' && (
          <QRGenerator 
            schedules={schedules}
            onGenerateQR={handleGenerateQR}
          />
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;