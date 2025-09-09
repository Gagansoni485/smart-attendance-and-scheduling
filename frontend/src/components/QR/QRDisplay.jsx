import React from 'react';
import './QRDisplay.css';

const QRDisplay = ({ qrCode, shortCode, schedule, onClose }) => {
  if (!qrCode) {
    return null;
  }

  return (
    <div className="qr-display-overlay">
      <div className="qr-display-modal">
        <div className="qr-display-header">
          <h3>QR Code Generated</h3>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="qr-display-content">
          <div className="qr-code-container">
            <img src={qrCode} alt="QR Code" className="qr-code-image" />
            {shortCode && (
              <div className="qr-shortcode" style={{ marginTop: 8, fontSize: 24, fontWeight: 700 }}>
                Code: {shortCode}
              </div>
            )}
          </div>
          
          {schedule && (
            <div className="schedule-info">
              <h4>Schedule Details</h4>
              <p><strong>Subject:</strong> {schedule.subject}</p>
              <p><strong>Time:</strong> {schedule.startTime} - {schedule.endTime}</p>
              <p><strong>Date:</strong> {new Date(schedule.date).toLocaleDateString()}</p>
              <p><strong>Room:</strong> {schedule.room}</p>
            </div>
          )}
          
          <div className="qr-instructions">
            <h4>Instructions</h4>
            <ul>
              <li>Students can scan this QR code to mark attendance</li>
              <li>QR code is valid only during class hours</li>
              <li>Students must be within the classroom geofence</li>
            </ul>
          </div>
        </div>
        
        <div className="qr-display-actions">
          <button onClick={() => window.print()} className="print-btn">
            Print QR Code
          </button>
          <button onClick={onClose} className="done-btn">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default QRDisplay;