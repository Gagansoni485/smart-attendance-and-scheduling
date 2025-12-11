import { getIO } from '../utils/socket.js';

// Attendance Socket Event Handlers
export const attendanceSocketHandlers = {
  // Emit attendance marked event
  emitAttendanceMarked: (attendanceData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting attendance marked event:', attendanceData.studentId);
      
      // Emit to teachers for real-time updates
      io.to('role:teacher').emit('attendance_marked', {
        studentId: attendanceData.studentId,
        studentName: attendanceData.studentName,
        scheduleId: attendanceData.scheduleId,
        status: attendanceData.status,
        timestamp: attendanceData.timestamp,
        location: attendanceData.location
      });
      
      // Emit to specific teacher
      if (attendanceData.teacherId) {
        io.to(`user:${attendanceData.teacherId}`).emit('attendance_updated', attendanceData);
      }
      
      // Emit to student for confirmation
      io.to(`user:${attendanceData.studentId}`).emit('attendance_confirmed', {
        scheduleId: attendanceData.scheduleId,
        status: attendanceData.status,
        timestamp: attendanceData.timestamp
      });
    }
  },

  // Emit attendance summary updates
  emitAttendanceSummary: (summaryData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting attendance summary update:', summaryData.scheduleId);
      
      // Emit to teachers
      io.to('role:teacher').emit('attendance_summary_updated', summaryData);
      
      // Emit to specific teacher
      if (summaryData.teacherId) {
        io.to(`user:${summaryData.teacherId}`).emit('attendance_summary_updated', summaryData);
      }
    }
  },

  // Emit late arrival notifications
  emitLateArrival: (lateData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting late arrival notification:', lateData.studentId);
      
      // Notify teachers
      io.to('role:teacher').emit('late_arrival', lateData);
      
      // Notify specific teacher
      if (lateData.teacherId) {
        io.to(`user:${lateData.teacherId}`).emit('late_arrival', lateData);
      }
    }
  }
};

// Socket connection handler for attendance-related events
export const handleAttendanceSocketConnection = (socket) => {
  console.log('🔌 Attendance Socket handler connected for user:', socket.data?.user?.name);
  
  // Handle attendance status requests
  socket.on('request_attendance_status', (data) => {
    console.log('📊 Attendance status requested:', data.scheduleId);
    // Could emit back current attendance status
  });
  
  // Handle attendance corrections (for teachers)
  socket.on('correct_attendance', (data) => {
    if (socket.data?.user?.role === 'teacher') {
      console.log('✏️ Attendance correction from teacher:', data);
      // Handle attendance correction logic
    }
  });
  
  socket.on('disconnect', () => {
    console.log('🔌 Attendance Socket handler disconnected for user:', socket.data?.user?.name);
  });
};

export default attendanceSocketHandlers;