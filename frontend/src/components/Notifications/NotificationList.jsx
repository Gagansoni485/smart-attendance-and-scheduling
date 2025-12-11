import React, { useState, useEffect } from 'react';
import { useSocketEvent } from '../../hooks/useSocket';
import { markNotificationAsRead, respondToNotification } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import './NotificationList.css';

const NotificationList = ({ notifications, onMarkAsRead, adminView = false }) => {
  const [localNotifications, setLocalNotifications] = useState(notifications || []);
  const [responseText, setResponseText] = useState({});
  const [showResponseForm, setShowResponseForm] = useState({});
  const { user } = useAuth();

  // Update local notifications when prop changes
  useEffect(() => {
    setLocalNotifications(notifications || []);
  }, [notifications]);

  // Listen for real-time notifications
  useSocketEvent('notification', (data) => {
    setLocalNotifications(prev => [data, ...prev]);
  });

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId);
      if (onMarkAsRead) {
        onMarkAsRead(notificationId);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleResponse = async (notificationId) => {
    try {
      const text = responseText[notificationId];
      if (!text || !text.trim()) {
        alert('Please enter a response');
        return;
      }
      
      await respondToNotification(notificationId, text.trim());
      setResponseText(prev => ({ ...prev, [notificationId]: '' }));
      setShowResponseForm(prev => ({ ...prev, [notificationId]: false }));
      alert('Response sent successfully!');
    } catch (error) {
      console.error('Error sending response:', error);
      alert('Failed to send response');
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const getNotificationIcon = (notification) => {
    if (notification.type === 'schedule') return '📅';
    if (notification.type === 'response') return '💬';
    if (notification.type === 'reminder') return '⏰';
    if (notification.type === 'alert') return '⚠️';
    return 'ℹ️';
  };

  return (
    <div className="notification-list">
      <h3>{adminView ? 'System Notifications' : 'Your Notifications'}</h3>
      
      {!localNotifications || localNotifications.length === 0 ? (
        <p className="no-notifications">No notifications yet.</p>
      ) : (
        <div className="notifications-container">
          {localNotifications.map(notification => (
            <div
              key={notification._id}
              className={`notification-item ${notification.isRead ? 'read' : 'unread'} ${notification.type}`}
            >
              <div className="notification-icon">
                {getNotificationIcon(notification)}
              </div>
              
              <div className="notification-content">
                <div className="notification-header">
                  <h4>{notification.title}</h4>
                  {notification.type === 'schedule' && notification.teacherId && (
                    <span className="teacher-name">by {notification.teacherId.name}</span>
                  )}
                  {notification.type === 'response' && notification.respondedBy && (
                    <span className="student-name">
                      from {notification.respondedBy.name} ({notification.respondedBy.rollNo})
                    </span>
                  )}
                </div>
                
                <p className="notification-body">{notification.body}</p>
                
                {notification.scheduleId && (
                  <div className="schedule-info">
                    <span className="schedule-details">
                      📚 {notification.scheduleId.subject} • 
                      📅 {new Date(notification.scheduleId.date).toLocaleDateString()} • 
                      🕐 {notification.scheduleId.startTime} - {notification.scheduleId.endTime}
                    </span>
                  </div>
                )}
                
                {/* Show responses for teachers */}
                {user.role === 'teacher' && notification.responses && notification.responses.length > 0 && (
                  <div className="responses-section">
                    <h5>Student Responses:</h5>
                    {notification.responses.map((response, index) => (
                      <div key={index} className="response-item">
                        <strong>{response.userId?.name} ({response.userId?.rollNo}):</strong>
                        <p>{response.text}</p>
                        <span className="response-time">{formatTime(response.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="notification-footer">
                  <span className="notification-time">
                    {formatTime(notification.sentAt)}
                  </span>
                  
                  <div className="notification-actions">
                    {!notification.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(notification._id)}
                        className="mark-read-btn"
                        title="Mark as read"
                      >
                        ✓ Mark Read
                      </button>
                    )}
                    
                    {/* Response button for students */}
                    {user.role === 'student' && 
                     notification.allowResponses && 
                     notification.type === 'schedule' && (
                      <button
                        onClick={() => setShowResponseForm(prev => ({
                          ...prev, 
                          [notification._id]: !prev[notification._id]
                        }))}
                        className="response-btn"
                      >
                        💬 Respond
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Response form for students */}
                {user.role === 'student' && showResponseForm[notification._id] && (
                  <div className="response-form">
                    <textarea
                      value={responseText[notification._id] || ''}
                      onChange={(e) => setResponseText(prev => ({
                        ...prev,
                        [notification._id]: e.target.value
                      }))}
                      placeholder="Type your response..."
                      rows={3}
                      className="response-textarea"
                    />
                    <div className="response-form-actions">
                      <button
                        onClick={() => handleResponse(notification._id)}
                        className="send-response-btn"
                      >
                        Send Response
                      </button>
                      <button
                        onClick={() => setShowResponseForm(prev => ({
                          ...prev,
                          [notification._id]: false
                        }))}
                        className="cancel-response-btn"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationList;