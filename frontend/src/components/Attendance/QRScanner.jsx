import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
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
  const [timeRemaining, setTimeRemaining] = useState(0); // Time remaining in seconds
  const [scanMode, setScanMode] = useState('manual'); // 'camera' or 'manual'
  const { socket, isConnected } = useSocket();
  const location = useLocation();
  const scannerRef = useRef(null);
  const html5QrcodeScanner = useRef(null);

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
    console.log('QR Generated Event:', data);
    setLiveQR(data);
    // Auto-fill the short code if available
    if (data.shortCode) {
      setShortCode(data.shortCode);
    }
    
    // Set countdown timer
    if (data.expiresAt) {
      const expiryTime = new Date(data.expiresAt).getTime();
      const currentTime = new Date().getTime();
      const timeUntilExpiry = Math.max(0, Math.floor((expiryTime - currentTime) / 1000));
      setTimeRemaining(timeUntilExpiry);
    }
  });

  useSocketEvent('qr_generated_all', (data) => {
    console.log('QR Generated All Event:', data);
    setLiveQR(data);
    // Auto-fill the short code if available
    if (data.shortCode) {
      setShortCode(data.shortCode);
    }
    
    // Set countdown timer
    if (data.expiresAt) {
      const expiryTime = new Date(data.expiresAt).getTime();
      const currentTime = new Date().getTime();
      const timeUntilExpiry = Math.max(0, Math.floor((expiryTime - currentTime) / 1000));
      setTimeRemaining(timeUntilExpiry);
    }
  });

  // Listen for QR deactivation
  useSocketEvent('qr_deactivated', (data) => {
    console.log('QR Deactivated Event:', data);
    if (liveQR && liveQR.qrId === data.qrId) {
      setLiveQR(null);
      setShortCode(''); // Clear the code
      setTimeRemaining(0);
    }
  });

  // Initialize camera scanner
  useEffect(() => {
    if (scanMode === 'camera' && hasCameraPermission && scannerRef.current) {
      initializeScanner();
    }
    
    return () => {
      if (html5QrcodeScanner.current) {
        html5QrcodeScanner.current.clear().catch(console.error);
      }
    };
  }, [scanMode, hasCameraPermission]);

  // Countdown timer effect
  useEffect(() => {
    let interval = null;
    if (timeRemaining > 0 && liveQR) {
      interval = setInterval(() => {
        setTimeRemaining(time => {
          if (time <= 1) {
            setLiveQR(null);
            setShortCode('');
            return 0;
          }
          return time - 1;
        });
      }, 1000);
    } else if (timeRemaining === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timeRemaining, liveQR]);

  const initializeScanner = () => {
    if (html5QrcodeScanner.current) {
      html5QrcodeScanner.current.clear().catch(console.error);
    }

    html5QrcodeScanner.current = new Html5QrcodeScanner(
      "qr-reader",
      { 
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
        preferredCamera: facingMode === 'environment' ? 'back' : 'front'
      },
      false
    );

    html5QrcodeScanner.current.render(onScanSuccess, onScanFailure);
  };

  const onScanSuccess = async (decodedText, decodedResult) => {
    console.log(`QR Code detected: ${decodedText}`);
    
    try {
      // Parse QR code data
      let qrData;
      try {
        qrData = JSON.parse(decodedText);
      } catch {
        // If not JSON, treat as plain text (token or shortCode)
        qrData = { qrToken: decodedText };
      }

      // Clear scanner
      if (html5QrcodeScanner.current) {
        html5QrcodeScanner.current.clear();
      }

      // Process the scan
      await handleQRScan(qrData);
    } catch (error) {
      setError('Failed to process QR code');
      console.error('QR processing error:', error);
    }
  };

  const onScanFailure = (error) => {
    // Handle scan failure silently - this fires frequently during scanning
    console.debug('QR Scan failed:', error);
  };

  const handleQRScan = async (qrData) => {
    const roll = (rollNo || '').trim();
    
    if (!roll) {
      setError('Please enter your roll number first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🎯 Submitting attendance with:', {
        rollNo: roll,
        shortCode: qrData.shortCode,
        qrToken: qrData.qrToken
      });

      const params = new URLSearchParams(location.search);
      const sid = params.get('sid');
      const type = params.get('type') || 'entry';

      const response = await scanQR({
        scheduleId: sid || liveQR?.scheduleId,
        token: qrData.qrToken || qrData.shortCode,
        shortCode: qrData.shortCode,
        type: type || liveQR?.type || 'entry',
        rollNo: roll,
        deviceId: localStorage.getItem('deviceId') || undefined
        // Removed coordinates - no geolocation required
      });

      console.log('✅ Attendance submitted successfully:', response.data);
      setScanResult(response.data);
      setTimeout(() => setScanResult(null), 3000);
    } catch (err) {
      console.error('❌ Attendance submission failed:', err);
      setError(err.response?.data?.message || err.message || 'Scan failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitScan = async () => {
    const code = (shortCode || '').trim();
    
    if (!/^\d{5}$/.test(code)) {
      setError('Please enter the 5-digit code shown by your teacher');
      return;
    }

    await handleQRScan({ shortCode: code });
  };

  const toggleScanMode = () => {
    if (scanMode === 'manual') {
      if (hasCameraPermission) {
        setScanMode('camera');
      } else {
        setError('Camera permission required for QR scanning');
      }
    } else {
      setScanMode('manual');
      if (html5QrcodeScanner.current) {
        html5QrcodeScanner.current.clear().catch(console.error);
      }
    }
  };

  // Geolocation function removed - no longer needed
  // const getCurrentPosition = () => { ... }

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
          {liveQR && (
            <div className="live-qr-section">
              <h3>Live QR Code from Teacher</h3>
              <div className="qr-display">
                <img 
                  src={liveQR.qrCode?.dataUrl || liveQR.qrCode?.qrImageUrl || liveQR.qrImageUrl} 
                  alt="Live QR Code" 
                  className="qr-image"
                />
                <p className="qr-code-text">Code: {liveQR.qrCode?.shortCode || liveQR.shortCode}</p>
                {timeRemaining > 0 && (
                  <p className="qr-timer">
                    Expires in: {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="qr-reader-wrapper">
            <div className="scan-mode-toggle">
              <button 
                onClick={toggleScanMode}
                className={`mode-btn ${scanMode === 'camera' ? 'active' : ''}`}
                disabled={!hasCameraPermission}
              >
                📷 Camera Scan
              </button>
              <button 
                onClick={toggleScanMode}
                className={`mode-btn ${scanMode === 'manual' ? 'active' : ''}`}
              >
                ⌨️ Manual Entry
              </button>
            </div>

            {scanMode === 'camera' ? (
              <div className="camera-scanner">
                <div id="qr-reader" ref={scannerRef}></div>
                <p className="scanner-instructions">Point your camera at the QR code</p>
              </div>
            ) : (
              <div className="manual-qr-input">
                <label htmlFor="shortCode">Enter 5-digit Code</label>
                <input 
                  id="shortCode" 
                  type="text" 
                  maxLength="5" 
                  value={shortCode} 
                  onChange={(e) => setShortCode(e.target.value)} 
                  placeholder="e.g., 48320" 
                />
                <div className="manual-actions">
                  <button disabled={loading} onClick={submitScan}>Submit Attendance</button>
                </div>
              </div>
            )}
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
            <h3>How to mark attendance:</h3>
            <ol>
              <li>Enter your roll number first</li>
              <li>Choose camera scan or manual entry mode</li>
              <li>For camera: Point at QR code and hold steady</li>
              <li>For manual: Enter the 5-digit code from teacher</li>
            </ol>
            
            <div className="error-help">
              <h4>Common Issues:</h4>
              <ul>
                <li><strong>Invalid code:</strong> Code may be expired (10 min limit)</li>
                <li><strong>Already marked:</strong> You can only mark attendance once per session</li>
                <li><strong>Wrong code:</strong> Make sure you entered the correct 5-digit code</li>
                <li><strong>Device mismatch:</strong> Use the same device you registered with</li>
              </ul>
            </div>
            
            <div className="privacy-note">
              <p>
                <strong>Note:</strong> Simply enter the 5-digit code shown by your teacher. 
                No location tracking required.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default QRScanner;