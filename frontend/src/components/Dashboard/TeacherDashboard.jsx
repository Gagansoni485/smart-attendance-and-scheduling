import React, { useState, useEffect } from 'react';
import { generateQRCode, getTeacherSchedule, getClassAttendance } from '../../services/api';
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
    } catch (error) {
      console.error('Error generating QR:', error);
    }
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
          <ScheduleCalendar 
            schedules={schedules} 
            onSelectSchedule={handleSelectSchedule}
          />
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