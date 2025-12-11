import React, { useState, useEffect } from 'react';
import { getStudentAttendance } from '../../services/api';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import { useAuth } from '../../contexts/AuthContext';
import './AttendanceReport.css';

const AttendanceReport = ({ studentId, timeframe = 'month' }) => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    fetchAttendanceData();
  }, []);

  // Listen for real-time attendance updates
  useSocketEvent('attendance_updated', (data) => {
    if (data.studentId === user._id) {
      fetchAttendanceData(); // Refresh attendance data
    }
  });

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      const response = await getStudentAttendance();
      setAttendanceData(response.data);
    } catch (error) {
      console.error('Error fetching attendance report:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return new Date(timeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      present: 'status-badge present',
      partial: 'status-badge partial',
      absent: 'status-badge absent'
    };
    return <span className={statusClasses[status]}>{status}</span>;
  };

  const handleViewLocation = (record) => {
    setSelectedRecord(record);
  };

  const closeLocationModal = () => {
    setSelectedRecord(null);
  };

  if (loading) {
    return <div className="loading">Loading attendance report...</div>;
  }

  return (
    <div className="attendance-report-container">
      <div className="report-header">
        <h2>My Attendance Report</h2>
        <div className="report-controls">
          <div className="connection-status">
            Live Updates: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </div>
          <button onClick={fetchAttendanceData} className="refresh-btn">
            Refresh
          </button>
        </div>
      </div>

      {user.role === 'student' ? (
        <div className="student-attendance">
          <h3>My Attendance Records</h3>
          {attendanceData.length === 0 ? (
            <div className="no-records">
              <p>No attendance records found.</p>
            </div>
          ) : (
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Scheduled Date & Time</th>
                  <th>Entry Time</th>
                  <th>Exit Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceData.map(record => (
                  <tr key={record._id}>
                    <td className="subject-cell">
                      {record.scheduleId?.subject || 'N/A'}
                    </td>
                    <td className="schedule-cell">
                      <div className="schedule-info">
                        <div className="date">{formatDate(record.scheduleId?.date)}</div>
                        <div className="time">
                          {record.scheduleId?.startTime} - {record.scheduleId?.endTime}
                        </div>
                        {record.scheduleStatus === 'over' && (
                          <div className="class-status over">Class Over</div>
                        )}
                        {record.scheduleStatus === 'ongoing' && (
                          <div className="class-status ongoing">Ongoing</div>
                        )}
                      </div>
                    </td>
                    <td className="entry-cell">
                      {formatTime(record.entryScan?.scanAt)}
                    </td>
                    <td className="exit-cell">
                      {formatTime(record.exitScan?.scanAt)}
                    </td>
                    <td className="status-cell">
                      {getStatusBadge(record.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="teacher-attendance">
          <h3>Student Attendance Records</h3>
          {attendanceData.length === 0 ? (
            <div className="no-records">
              <p>No attendance records found.</p>
            </div>
          ) : (
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll No</th>
                  <th>Subject</th>
                  <th>Date Marked</th>
                  <th>Status</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {attendanceData.map(record => (
                  <tr key={record._id}>
                    <td className="student-cell">
                      {record.studentId?.name || 'N/A'}
                    </td>
                    <td className="roll-cell">
                      {record.studentId?.rollNo || 'N/A'}
                    </td>
                    <td className="subject-cell">
                      {record.scheduleId?.subject || 'N/A'}
                    </td>
                    <td className="date-cell">
                      {formatDate(record.createdAt)}
                    </td>
                    <td className="status-cell">
                      {getStatusBadge(record.status)}
                    </td>
                    <td className="location-cell">
                      {(record.entryScan?.coordinates || record.exitScan?.coordinates) ? (
                        <button 
                          className="view-location-btn"
                          onClick={() => handleViewLocation(record)}
                        >
                          View
                        </button>
                      ) : (
                        <span className="no-location">No location</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Location Modal */}
      {selectedRecord && (
        <div className="location-modal-overlay" onClick={closeLocationModal}>
          <div className="location-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Location Details</h3>
              <button className="close-btn" onClick={closeLocationModal}>×</button>
            </div>
            <div className="modal-content">
              <div className="student-info">
                <p><strong>Student:</strong> {selectedRecord.studentId?.name}</p>
                <p><strong>Roll No:</strong> {selectedRecord.studentId?.rollNo}</p>
                <p><strong>Subject:</strong> {selectedRecord.scheduleId?.subject}</p>
              </div>
              {selectedRecord.entryScan?.coordinates && (
                <div className="location-info">
                  <h4>Entry Location</h4>
                  <p><strong>Latitude:</strong> {selectedRecord.entryScan.coordinates.lat}</p>
                  <p><strong>Longitude:</strong> {selectedRecord.entryScan.coordinates.lng}</p>
                  <p><strong>Time:</strong> {formatTime(selectedRecord.entryScan.scanAt)}</p>
                </div>
              )}
              {selectedRecord.exitScan?.coordinates && (
                <div className="location-info">
                  <h4>Exit Location</h4>
                  <p><strong>Latitude:</strong> {selectedRecord.exitScan.coordinates.lat}</p>
                  <p><strong>Longitude:</strong> {selectedRecord.exitScan.coordinates.lng}</p>
                  <p><strong>Time:</strong> {formatTime(selectedRecord.exitScan.scanAt)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceReport;