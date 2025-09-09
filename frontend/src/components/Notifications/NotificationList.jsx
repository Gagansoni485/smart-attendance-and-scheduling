import React, { useState, useEffect } from 'react';
import { useSocketEvent } from '../../hooks/useSocket';
import { markNotificationAsRead } from '../../services/api';
import './NotificationList.css';

const NotificationList = ({ notifications, onMarkAsRead, adminView = false }) => {
  const [localNotifications, setLocalNotifications] = useState(notifications);

  // Update local notifications when prop changes
  useEffect(() => {
    setLocalNotifications(notifications);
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

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="notification-list">
      <h3>{adminView ? 'System Notifications' : 'Your Notifications'}</h3>
      
      {localNotifications.length === 0 ? (
        <p className="no-notifications">No notifications yet.</p>
      ) : (
        <div className="notifications-container">
          {localNotifications.map(notification => (
            <div
              key={notification._id}
              className={`notification-item ${notification.isRead ? 'read' : 'unread'}`}
            >
              <div className="notification-icon">
                {notification.type === 'reminder' && '⏰'}
                {notification.type === 'alert' && '⚠️'}
                {notification.type === 'system' && 'ℹ️'}
              </div>
              
              <div className="notification-content">
                <h4>{notification.title}</h4>
                <p>{notification.body}</p>
                <span className="notification-time">
                  {formatTime(notification.sentAt)}
                </span>
              </div>
              
              {!notification.isRead && (
                <button
                  onClick={() => handleMarkAsRead(notification._id)}
                  className="mark-read-btn"
                  title="Mark as read"
                >
                  ✓
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationList;