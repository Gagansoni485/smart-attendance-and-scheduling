import React, { useState, useEffect } from 'react';
// import {
//   Chart as ChartJS,
//   CategoryScale,
//   LinearScale,
//   BarElement,
//   ArcElement,
//   Title,
//   Tooltip,
//   Legend,
// } from 'chart.js';
//import { Bar, Doughnut } from 'react-chartjs-2';
import { getAttendanceReport } from '../../services/api';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import './AttendanceReport.css';

// ChartJS.register(
//   CategoryScale,
//   LinearScale,
//   BarElement,
//   ArcElement,
//   Title,
//   Tooltip,
//   Legend
// );

const AttendanceReport = ({ studentId, subjectId, timeframe = 'month' }) => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState(timeframe);
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    fetchReportData();
  }, [studentId, subjectId, timeFilter]);

  // Listen for real-time attendance updates
  useSocketEvent('attendance_updated', (data) => {
    if (!studentId || data.studentId === studentId) {
      fetchReportData(); // Refresh report data
    }
  });

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const params = { timeframe: timeFilter };
      if (studentId) params.studentId = studentId;
      if (subjectId) params.subjectId = subjectId;
      
      const response = await getAttendanceReport(params);
      setReportData(response.data);
    } catch (error) {
      console.error('Error fetching attendance report:', error);
    } finally {
      setLoading(false);
    }
  };

  const getBarChartData = () => {
    if (!reportData?.dailyStats) return { labels: [], datasets: [] };
    
    const labels = reportData.dailyStats.map(stat => {
      const date = new Date(stat.date);
      return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    });
    
    return {
      labels,
      datasets: [
        {
          label: 'Present',
          data: reportData.dailyStats.map(stat => stat.present),
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1,
        },
        {
          label: 'Partial',
          data: reportData.dailyStats.map(stat => stat.partial),
          backgroundColor: 'rgba(255, 206, 86, 0.6)',
          borderColor: 'rgba(255, 206, 86, 1)',
          borderWidth: 1,
        },
        {
          label: 'Absent',
          data: reportData.dailyStats.map(stat => stat.absent),
          backgroundColor: 'rgba(255, 99, 132, 0.6)',
          borderColor: 'rgba(255, 99, 132, 1)',
          borderWidth: 1,
        },
      ],
    };
  };

  const getDoughnutData = () => {
    if (!reportData?.summary) return { labels: [], datasets: [] };
    
    return {
      labels: ['Present', 'Partial', 'Absent'],
      datasets: [
        {
          data: [
            reportData.summary.present,
            reportData.summary.partial,
            reportData.summary.absent
          ],
          backgroundColor: [
            'rgba(75, 192, 192, 0.6)',
            'rgba(255, 206, 86, 0.6)',
            'rgba(255, 99, 132, 0.6)',
          ],
          borderColor: [
            'rgba(75, 192, 192, 1)',
            'rgba(255, 206, 86, 1)',
            'rgba(255, 99, 132, 1)',
          ],
          borderWidth: 1,
        },
      ],
    };
  };

  const barOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Daily Attendance Overview',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Number of Students',
        },
      },
      x: {
        title: {
          display: true,
          text: 'Date',
        },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Attendance Distribution',
      },
    },
  };

  if (loading) {
    return <div className="loading">Loading attendance report...</div>;
  }

  if (!reportData) {
    return <div className="error">Failed to load attendance report</div>;
  }

  return (
    <div className="attendance-report-container">
      <div className="report-header">
        <h2>Attendance Report</h2>
        <div className="report-controls">
          <div className="connection-status">
            Live Updates: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </div>
          <select 
            value={timeFilter} 
            onChange={(e) => setTimeFilter(e.target.value)}
            className="time-filter"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
            <option value="year">Last Year</option>
          </select>
          <button onClick={fetchReportData} className="refresh-btn">
            Refresh
          </button>
        </div>
      </div>

      <div className="report-summary">
        <div className="summary-card">
          <h3>Total Classes</h3>
          <p className="summary-value">{reportData.summary.total}</p>
        </div>
        <div className="summary-card">
          <h3>Present</h3>
          <p className="summary-value present">{reportData.summary.present}</p>
          <p className="summary-percent">
            {Math.round((reportData.summary.present / reportData.summary.total) * 100)}%
          </p>
        </div>
        <div className="summary-card">
          <h3>Partial</h3>
          <p className="summary-value partial">{reportData.summary.partial}</p>
          <p className="summary-percent">
            {Math.round((reportData.summary.partial / reportData.summary.total) * 100)}%
          </p>
        </div>
        <div className="summary-card">
          <h3>Absent</h3>
          <p className="summary-value absent">{reportData.summary.absent}</p>
          <p className="summary-percent">
            {Math.round((reportData.summary.absent / reportData.summary.total) * 100)}%
          </p>
        </div>
        <div className="summary-card">
          <h3>Attendance Rate</h3>
          <p className="summary-value rate">
            {Math.round(reportData.summary.attendanceRate * 100)}%
          </p>
        </div>
      </div>

      <div className="charts-container">
        <div className="chart-wrapper">
          <Bar data={getBarChartData()} options={barOptions} />
        </div>
        <div className="chart-wrapper">
          <Doughnut data={getDoughnutData()} options={doughnutOptions} />
        </div>
      </div>

      {reportData.recentRecords && reportData.recentRecords.length > 0 && (
        <div className="recent-records">
          <h3>Recent Attendance Records</h3>
          <table className="records-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Entry Time</th>
                <th>Exit Time</th>
              </tr>
            </thead>
            <tbody>
              {reportData.recentRecords.map(record => (
                <tr key={record._id}>
                  <td>{new Date(record.scheduleId?.date).toLocaleDateString()}</td>
                  <td>{record.subjectId?.name || 'N/A'}</td>
                  <td>
                    <span className={`status-badge ${record.status}`}>
                      {record.status}
                    </span>
                  </td>
                  <td>
                    {record.entryScan?.scanAt 
                      ? new Date(record.entryScan.scanAt).toLocaleTimeString() 
                      : '-'
                    }
                  </td>
                  <td>
                    {record.exitScan?.scanAt 
                      ? new Date(record.exitScan.scanAt).toLocaleTimeString() 
                      : '-'
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AttendanceReport;