import React, { useState, useEffect } from 'react';
import { getClassAttendance, exportAttendanceCSV } from '../../services/api';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import './AttendanceList.css';

const AttendanceList = ({ attendance, schedule, onRefresh }) => {
  const [filteredAttendance, setFilteredAttendance] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [loadingExport, setLoadingExport] = useState(false);
  const { socket, isConnected } = useSocket();

  // Listen for real-time attendance updates
  useSocketEvent('attendance_updated', (data) => {
    if (schedule && data.scheduleId === schedule._id) {
      onRefresh(); // Refresh the attendance list
    }
  });

  useSocketEvent('qr_scanned', (data) => {
    if (schedule && data.scheduleId === schedule._id) {
      onRefresh(); // Refresh the attendance list
    }
  });

  useSocketEvent('student_present', (data) => {
    if (schedule && data.schedule._id === schedule._id) {
      onRefresh(); // Refresh the attendance list
    }
  });

  useEffect(() => {
    let result = [...attendance];
    
    // Apply status filter
    if (filterStatus !== 'all') {
      result = result.filter(item => item.status === filterStatus);
    }
    
    // Apply sorting
    result.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'name':
          aValue = a.studentId?.name || '';
          bValue = b.studentId?.name || '';
          break;
        case 'rollNo':
          aValue = a.studentId?.rollNo || '';
          bValue = b.studentId?.rollNo || '';
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'entryTime':
          aValue = a.entryScan?.scanAt ? new Date(a.entryScan.scanAt) : new Date(0);
          bValue = b.entryScan?.scanAt ? new Date(b.entryScan.scanAt) : new Date(0);
          break;
        case 'exitTime':
          aValue = a.exitScan?.scanAt ? new Date(a.exitScan.scanAt) : new Date(0);
          bValue = b.exitScan?.scanAt ? new Date(b.exitScan.scanAt) : new Date(0);
          break;
        default:
          aValue = a.studentId?.name || '';
          bValue = b.studentId?.name || '';
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
    
    setFilteredAttendance(result);
  }, [attendance, filterStatus, sortBy, sortOrder]);

  const handleExport = async () => {
    try {
      setLoadingExport(true);
      const response = await exportAttendanceCSV(schedule._id);
      
      // Create download link
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `attendance-${schedule.subjectId?.name}-${schedule.date}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting attendance:', error);
      alert('Failed to export attendance data');
    } finally {
      setLoadingExport(false);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      present: 'status-badge present',
      partial: 'status-badge partial',
      absent: 'status-badge absent'
    };
    
    return <span className={statusClasses[status]}>{status}</span>;
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return new Date(timeString).toLocaleTimeString();
  };

  const getSortIcon = (field) => {
    if (sortBy !== field) return '↕️';
    return sortOrder === 'asc' ? '↑' : '↓';
  };

  return (
    <div className="attendance-list-container">
      <div className="attendance-header">
        <h2>
          Attendance for {schedule.subjectId?.name} - {schedule.date}
        </h2>
        <div className="header-actions">
          <div className="connection-status">
            Live Updates: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </div>
          <div className="filters">
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="partial">Partial</option>
              <option value="absent">Absent</option>
            </select>
            
            <button 
              onClick={onRefresh} 
              className="refresh-btn"
              title="Refresh attendance data"
            >
              🔄
            </button>
            
            <button 
              onClick={handleExport} 
              disabled={loadingExport}
              className="export-btn"
            >
              {loadingExport ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>
      </div>

      <div className="attendance-table-container">
        <table className="attendance-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('rollNo')}>
                Roll No {getSortIcon('rollNo')}
              </th>
              <th onClick={() => handleSort('name')}>
                Name {getSortIcon('name')}
              </th>
              <th onClick={() => handleSort('status')}>
                Status {getSortIcon('status')}
              </th>
              <th onClick={() => handleSort('entryTime')}>
                Entry Time {getSortIcon('entryTime')}
              </th>
              <th>Entry Device</th>
              <th>Entry Location</th>
              <th onClick={() => handleSort('exitTime')}>
                Exit Time {getSortIcon('exitTime')}
              </th>
              <th>Exit Device</th>
              <th>Exit Location</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            {filteredAttendance.length === 0 ? (
              <tr>
                <td colSpan="10" className="no-data">
                  No attendance records found
                </td>
              </tr>
            ) : (
              filteredAttendance.map((record) => {
                const entryTime = record.entryScan?.scanAt ? new Date(record.entryScan.scanAt) : null;
                const exitTime = record.exitScan?.scanAt ? new Date(record.exitScan.scanAt) : null;
                const entryDevice = record.entryScan?.deviceId || '-';
                const exitDevice = record.exitScan?.deviceId || '-';
                const fmtCoords = (lat, lng) => (lat && lng) ? `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}` : '-';
                const entryLoc = fmtCoords(record.entryScan?.lat, record.entryScan?.lng);
                const exitLoc = fmtCoords(record.exitScan?.lat, record.exitScan?.lng);
                
                let duration = '-';
                if (entryTime && exitTime) {
                  const diffMs = exitTime - entryTime;
                  const hours = Math.floor(diffMs / (1000 * 60 * 60));
                  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                  duration = `${hours}h ${minutes}m`;
                }
                
                return (
                  <tr key={record._id} className="attendance-row">
                    <td>{record.studentId?.rollNo || '-'}</td>
                    <td>{record.studentId?.name || 'Unknown Student'}</td>
                    <td>{getStatusBadge(record.status)}</td>
                <td>{formatTime(record.entryScan?.scanAt)}</td>
                <td>{entryDevice}</td>
                <td>{entryLoc}</td>
                <td>{formatTime(record.exitScan?.scanAt)}</td>
                <td>{exitDevice}</td>
                <td>{exitLoc}</td>
                <td>{duration}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="attendance-summary">
        <div className="summary-item">
          <span className="summary-label">Total Students:</span>
          <span className="summary-value">{attendance.length}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Present:</span>
          <span className="summary-value">
            {attendance.filter(a => a.status === 'present').length}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Partial:</span>
          <span className="summary-value">
            {attendance.filter(a => a.status === 'partial').length}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Absent:</span>
          <span className="summary-value">
            {attendance.filter(a => a.status === 'absent').length}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Attendance Rate:</span>
          <span className="summary-value">
            {attendance.length > 0 
              ? `${Math.round((attendance.filter(a => a.status !== 'absent').length / attendance.length) * 100)}%` 
              : '0%'
            }
          </span>
        </div>
      </div>
    </div>
  );
};

export default AttendanceList;