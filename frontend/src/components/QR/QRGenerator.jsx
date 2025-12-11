import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import { generateQRCode, API_BASE_URL } from '../../services/api';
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
    console.log('🔗 Frontend API_BASE_URL:', API_BASE_URL);
    console.log('📋 Schedules prop length:', schedules?.length || 0);
    
    const fetchSchedules = async () => {
      console.log('🔄 Fetching teacher schedules...');
      try {
        const mod = await import('../../services/api');
        console.log('📡 Making API call to getTeacherSchedule');
        const resp = await mod.getTeacherSchedule();
        console.log('✅ Teacher schedules response:', resp);
        setLocalSchedules(resp.data || []);
      } catch (e) {
        console.error('❌ Failed to load schedules for QR generator:', e);
        console.error('❌ Error details:', {
          message: e.message,
          status: e.response?.status,
          data: e.response?.data,
          url: e.config?.url
        });
        setError('Failed to load schedules. Please refresh the page.');
      }
    };
    if (!schedules || schedules.length === 0) fetchSchedules();
  }, [schedules]);

  // Listen for QR generation events
  useSocketEvent('qr_generated', (data) => {
    console.log('🔔 Socket event - QR generated:', data);
  });
  
  useSocketEvent('connect', () => {
    console.log('🔌 Socket connected in QR Generator');
  });
  
  useSocketEvent('disconnect', (reason) => {
    console.log('🔌 Socket disconnected in QR Generator:', reason);
  });

  const handleGenerateQR = async () => {
    console.log('🎯 Starting QR generation...');
    console.log('📝 Selected schedule ID:', selectedSchedule);
    console.log('🏷️ QR Type:', qrType);
    console.log('🌐 Socket connected:', isConnected);
    
    if (!selectedSchedule) {
      console.warn('⚠️ No schedule selected');
      setError('Please select a schedule');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('📡 Calling generateQRCode API...');
      const response = await generateQRCode(selectedSchedule, qrType);
      console.log('✅ QR Generation Response:', response);
      console.log('📊 Response structure:', {
        hasData: !!response?.data,
        hasSuccess: !!response?.data?.success,
        dataKeys: response?.data ? Object.keys(response.data) : [],
        fullResponse: response
      });
      
      // Handle different response formats
      let qrData, url, shortCode;
      
      if (response?.data?.success) {
        // Controller-based response format
        qrData = response.data.data.qrCode;
        url = qrData?.dataUrl || qrData?.qrImageUrl;
        shortCode = qrData?.shortCode;
      } else if (response?.data?.dataUrl) {
        // Route-based response format
        url = response.data.dataUrl;
        shortCode = response.data.shortCode;
        qrData = response.data;
      } else {
        // Fallback parsing
        qrData = response?.data?.qrCode || response?.data;
        url = qrData?.dataUrl || qrData?.qrImageUrl || response?.data?.dataUrl;
        shortCode = qrData?.shortCode || response?.data?.shortCode;
      }
      
      if (!url) {
        console.error('No QR URL found in response:', response);
        throw new Error('No QR code image received from server');
      }
      
      if (!shortCode) {
        console.error('No short code found in response:', response);
        throw new Error('No QR code short code received from server');
      }
      
      console.log('🎉 QR Generation Success:', { 
        urlPreview: url.substring(0, 50) + '...', 
        shortCode,
        urlLength: url.length,
        qrDataKeys: qrData ? Object.keys(qrData) : []
      });
      setGeneratedQR({ url, shortCode, qrData });
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to generate QR code';
      setError(errorMessage);
      console.error('❌ QR Generation Error Details:', {
        errorType: err.name,
        message: err.message,
        status: err.response?.status,
        statusText: err.response?.statusText,
        responseData: err.response?.data,
        requestURL: err.config?.url,
        requestMethod: err.config?.method,
        baseURL: err.config?.baseURL,
        isNetworkError: err.code === 'NETWORK_ERROR' || err.code === 'ERR_NETWORK',
        isConnectionRefused: err.code === 'ERR_CONNECTION_REFUSED',
        fullError: err
      });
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