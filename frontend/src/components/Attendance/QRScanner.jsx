import React, { useState, useEffect } from 'react';
// import { QrReader } from 'react-qr-reader';
import { scanQR } from '../../services/api';
import { useSocket, useSocketEvent } from '../../hooks/useSocket';
import { useLocation } from 'react-router-dom';
import './QRScanner.css';

const QRScanner = () => {
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [rollNo, setRollNo] = useState('');
  const [shortCode, setShortCode] = useState(''); // 5-digit code
  const [liveQR, setLiveQR] = useState(null); // Live QR from teacher
  const { socket, isConnected } = useSocket();
  const location = useLocation();

// Check camera permissions on component mount
  useEffect(() => {
    const checkCameraPermission = async () => {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          stream.getTracks().forEach(track => track.stop());
          setHasCameraPermission(true);
        } else {
          setHasCameraPermission(false);
          setError('Camera not supported on this device');
        }
      } catch (err) {
        setHasCameraPermission(false);
        setError('Camera permission denied');
      }
    };

    checkCameraPermission();
  }, []);

  // Listen for QR scan events (for demonstration/feedback)
  useSocketEvent('qr_scanned', (data) => {
    console.log('QR scan event received:', data);
  });

  // Listen for live QR codes from teacher
  useSocketEvent('qr_generated', (data) => {
    setLiveQR(data);
    // Auto-fill the short code if available
    if (data.shortCode) {
      setShortCode(data.shortCode);
    }
  });

  useSocketEvent('qr_generated_all', (data) => {
    setLiveQR(data);
    // Auto-fill the short code if available
    if (data.shortCode) {
      setShortCode(data.shortCode);
    }
  });

  const submitScan = async () => {
    const code = (shortCode || '').trim();
    if (!/^\d{5}$/.test(code)) {
      setError('Please enter the 5-digit code shown by your teacher');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get current location (best-effort)
      let coordinates = undefined;
      try {
        const position = await getCurrentPosition();
        coordinates = { lat: position.coords.latitude, lng: position.coords.longitude };
      } catch {}

      const params = new URLSearchParams(location.search);
      const sid = params.get('sid');
      const type = params.get('type') || 'entry';

      const response = await scanQR({
        scheduleId: sid || undefined,
        shortCode: code,
        type,
        rollNo: rollNo || undefined,
        deviceId: localStorage.getItem('deviceId') || undefined,
        coordinates
      });

      setScanResult(response.data);
      setTimeout(() => setScanResult(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Scan failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async (result) => {
    if (result && !loading) {
      setLoading(true);
      setError(null);
      
      try {
        // Get current location
        const position = await getCurrentPosition();
        const coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };

        // Camera scanning disabled. Use manual code entry.
      } catch (err) {
        setError(err.response?.data?.message || 'Scan failed. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
      }
      
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    });
  };

  const handleError = (err) => {
    console.error('QR Scanner Error:', err);
    setError('Failed to access camera. Please check permissions.');
  };

  const toggleCamera = () => {
    setFacingMode(facingMode === 'environment' ? 'user' : 'environment');
  };

  if (hasCameraPermission === null) {
    return <div className="scanner-container">Checking camera permissions...</div>;
  }

  if (hasCameraPermission === false) {
    return (
      <div className="scanner-container">
        <div className="permission-error">
          <h2>Camera Access Required</h2>
          <p>Please enable camera permissions to use the QR scanner</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="scanner-container">
      <div className="scanner-header">
        <h2>Scan QR Code</h2>
        <div className="connection-status">
          Live: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {scanResult ? (
        <div className="scan-success">
          <div className="success-icon">✅</div>
          <h3>Success!</h3>
          <p>{scanResult.message}</p>
          <p>Status: {scanResult.data.attendance.status}</p>
        </div>
      ) : (
        <>
          {/* Live QR Display */}
          {liveQR && (
            <div className="live-qr-section">
              <h3>Live QR Code • {liveQR.subjectName}</h3>
              <div className="live-qr-container">
                {liveQR.dataUrl && (
                  <img 
                    src={liveQR.dataUrl} 
                    alt="Live QR Code" 
                    className="live-qr-image"
                  />
                )}
                <div className="qr-info">
                  <p>QR Code is live for 10 minutes</p>
                  <p>Code auto-filled below</p>
                </div>
              </div>
            </div>
          )}

          <div className="qr-reader-wrapper">
            <div className="manual-qr-input">
              <label htmlFor="shortCode">Enter 5-digit Code</label>
              <input id="shortCode" type="text" maxLength="5" value={shortCode} onChange={(e) => setShortCode(e.target.value)} placeholder="e.g., 48320" />
              <div className="manual-actions">
                <button disabled={loading} onClick={submitScan}>Submit Attendance</button>
              </div>
            </div>
          </div>
          
          <div className="scanner-controls">
            <div className="rollno-input">
              <label htmlFor="rollNo">Roll No</label>
              <input
                id="rollNo"
                type="text"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="Enter your roll number"
              />
            </div>

            {/* Camera toggle hidden in manual mode */}
            {/* <button onClick={toggleCamera} className="camera-toggle">Switch Camera</button> */}
            
            {loading && (
              <div className="scanning-overlay">
                <div className="spinner"></div>
                <p>Processing QR code...</p>
              </div>
            )}
          </div>

          <div className="scanner-instructions">
            <h3>How to scan:</h3>
            <ol>
              <li>Position the QR code within the frame</li>
              <li>Ensure good lighting</li>
              <li>Hold steady until scanned</li>
              <li>Location services must be enabled</li>
            </ol>
            
            <div className="privacy-note">
              <p>
                <strong>Privacy Note:</strong> Your location is only used to verify 
                you're in the classroom and is not stored long-term.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default QRScanner;