import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import { generateQRCode } from '../../services/api';
import QRDisplay from './QRDisplay';
import './QRGenerator.css';

const QRGenerator = ({ schedules = [] }) => {
  const [selectedSchedule, setSelectedSchedule] = useState('');
  const [qrType, setQrType] = useState('entry');
  const [generatedQR, setGeneratedQR] = useState(null); // { url, shortCode }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [localSchedules, setLocalSchedules] = useState([]);
  const { socket, isConnected } = useSocket();
  const location = useLocation();

  // Preselect schedule from URL query (?sid=...)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sid = params.get('sid');
    if (sid) setSelectedSchedule(sid);
  }, [location.search]);

  // If schedules not provided via props (route usage), fetch teacher schedules
  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const mod = await import('../../services/api');
        const resp = await mod.getTeacherSchedule();
        setLocalSchedules(resp.data || []);
      } catch (e) {
        console.error('Failed to load schedules for QR generator', e);
      }
    };
    if (!schedules || schedules.length === 0) fetchSchedules();
  }, [schedules]);

  // Listen for QR generation events (if needed for real-time updates in the future)
  useSocketEvent('qr_generated', (data) => {
    console.log('QR generated event received:', data);
  });

  const handleGenerateQR = async () => {
    if (!selectedSchedule) {
      setError('Please select a schedule');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await generateQRCode(selectedSchedule, qrType);
      const url = response?.data?.dataUrl || response?.data;
      const shortCode = response?.data?.shortCode;
      setGeneratedQR({ url, shortCode });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseQR = () => {
    setGeneratedQR(null);
  };

  const list = (schedules && schedules.length > 0) ? schedules : localSchedules;

  const getUpcomingSchedules = () => {
    const now = new Date();
    return list.filter(schedule => {
      const scheduleDate = new Date(`${schedule.date}T${schedule.startTime}`);
      return scheduleDate > now;
    });
  };

  const upcomingSchedules = getUpcomingSchedules();

  return (
    <div className="qr-generator">
      <h2>Generate QR Code</h2>

      <div className="qr-generator-form">
        <div className="form-group">
          <label htmlFor="schedule">Select Class Schedule</label>
          <select
            id="schedule"
            value={selectedSchedule}
            onChange={(e) => setSelectedSchedule(e.target.value)}
          >
            <option value="">Choose a schedule</option>
            {upcomingSchedules.map(schedule => (
              <option key={schedule._id} value={schedule._id}>
                {schedule.subjectId?.name || schedule.subject?.name || schedule.subject} - {schedule.date} ({schedule.startTime} to {schedule.endTime})
              </option>
            ))}
          </select>
          {upcomingSchedules.length === 0 && (
            <small>No upcoming schedules found. Create one with a future time.</small>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="qrType">QR Type</label>
          <select
            id="qrType"
            value={qrType}
            onChange={(e) => setQrType(e.target.value)}
          >
            <option value="entry">Entry QR</option>
            <option value="exit">Exit QR</option>
          </select>
        </div>

        <button
          onClick={handleGenerateQR}
          disabled={loading || !selectedSchedule}
          className="generate-btn"
        >
          {loading ? 'Generating...' : 'Generate QR Code'}
        </button>

        {error && <div className="error-message">{error}</div>}

        <div className="connection-status">
          Status: {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {generatedQR && (
        <QRDisplay qrCode={generatedQR.url} shortCode={generatedQR.shortCode} schedule={schedules.find(s => s._id === selectedSchedule)} onClose={handleCloseQR} />
      )}
    </div>
  );
};

export default QRGenerator;