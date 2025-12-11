import { getIO } from '../utils/socket.js';

// Notification Socket Event Handlers
export const notificationSocketHandlers = {
  // Emit new notification to users
  emitNotification: (notificationData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting notification:', notificationData.title);
      
      // Emit to all users if no specific target
      if (!notificationData.targetRole && !notificationData.targetDepartment) {
        io.emit('new_notification', notificationData);
        return;
      }
      
      // Emit to specific role
      if (notificationData.targetRole) {
        io.to(`role:${notificationData.targetRole}`).emit('new_notification', notificationData);
      }
      
      // Emit to specific department
      if (notificationData.targetDepartment) {
        io.to(`dept:${notificationData.targetDepartment}`).emit('new_notification', notificationData);
        
        // Emit to specific year within department
        if (notificationData.targetYear) {
          io.to(`dept:${notificationData.targetDepartment}:year:${notificationData.targetYear}`).emit('new_notification', notificationData);
        }
      }
      
      // Emit to specific user
      if (notificationData.targetUserId) {
        io.to(`user:${notificationData.targetUserId}`).emit('new_notification', notificationData);
      }
    }
  },

  // Emit schedule notifications
  emitScheduleNotification: (scheduleData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting schedule notification:', scheduleData.type);
      
      const notificationData = {
        type: 'schedule',
        title: scheduleData.title,
        message: scheduleData.message,
        scheduleId: scheduleData.scheduleId,
        timestamp: new Date().toISOString(),
        priority: scheduleData.priority || 'medium'
      };
      
      // Emit to relevant department and year
      if (scheduleData.department) {
        io.to(`dept:${scheduleData.department}`).emit('schedule_notification', notificationData);
        
        if (scheduleData.year) {
          io.to(`dept:${scheduleData.department}:year:${scheduleData.year}`).emit('schedule_notification', notificationData);
        }
      }
      
      // Emit to students for class-related notifications
      if (scheduleData.type === 'class_reminder' || scheduleData.type === 'class_cancelled') {
        io.to('role:student').emit('schedule_notification', notificationData);
      }
      
      // Emit to teachers for schedule changes
      if (scheduleData.type === 'schedule_change') {
        io.to('role:teacher').emit('schedule_notification', notificationData);
      }
    }
  },

  // Emit system announcements
  emitSystemAnnouncement: (announcementData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting system announcement:', announcementData.title);
      
      // Emit to all connected users
      io.emit('system_announcement', {
        type: 'system',
        title: announcementData.title,
        message: announcementData.message,
        priority: announcementData.priority || 'high',
        timestamp: new Date().toISOString()
      });
    }
  },

  // Mark notification as read
  emitNotificationRead: (userId, notificationId) => {
    const io = getIO();
    if (io) {
      // Emit back to user for UI update
      io.to(`user:${userId}`).emit('notification_read', {
        notificationId,
        timestamp: new Date().toISOString()
      });
    }
  }
};

// Socket connection handler for notification-related events
export const handleNotificationSocketConnection = (socket) => {
  console.log('🔌 Notification Socket handler connected for user:', socket.data?.user?.name);
  
  // Handle notification read status
  socket.on('mark_notification_read', (data) => {
    console.log('📖 Marking notification as read:', data.notificationId);
    notificationSocketHandlers.emitNotificationRead(socket.data?.user?._id, data.notificationId);
  });
  
  // Handle notification preferences (if implemented)
  socket.on('update_notification_preferences', (data) => {
    console.log('⚙️ Updating notification preferences for user:', socket.data?.user?.name);
    // Handle notification preference updates
  });
  
  socket.on('disconnect', () => {
    console.log('🔌 Notification Socket handler disconnected for user:', socket.data?.user?.name);
  });
};

export default notificationSocketHandlers;