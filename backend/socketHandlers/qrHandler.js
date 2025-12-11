import { getIO } from '../utils/socket.js';

// QR Code Socket Event Handlers
export const qrSocketHandlers = {
  // Emit QR generated event to all connected clients
  emitQRGenerated: (qrData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting QR generated event:', qrData.qrCode?.shortCode);
      
      // Emit to all clients
      io.emit('qr_generated_all', qrData);
      
      // Emit to specific department and year if available
      if (qrData.subject?.department) {
        io.to(`dept:${qrData.subject.department}`).emit('qr_generated', qrData);
        
        if (qrData.subject.year) {
          io.to(`dept:${qrData.subject.department}:year:${qrData.subject.year}`).emit('qr_generated', qrData);
        }
      }
      
      // Emit to students only
      io.to('role:student').emit('qr_generated', qrData);
    }
  },

  // Emit QR deactivated event
  emitQRDeactivated: (qrId, scheduleId) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting QR deactivated event:', qrId);
      
      const deactivationData = { 
        qrId, 
        scheduleId,
        timestamp: new Date().toISOString()
      };
      
      // Emit to all clients
      io.emit('qr_deactivated', deactivationData);
      
      // Emit to students specifically
      io.to('role:student').emit('qr_deactivated', deactivationData);
    }
  },

  // Emit QR scanned event (for feedback/logging)
  emitQRScanned: (scanData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting QR scanned event:', scanData.studentId);
      
      // Emit to teachers for real-time attendance updates
      io.to('role:teacher').emit('qr_scanned', {
        studentId: scanData.studentId,
        studentName: scanData.studentName,
        scheduleId: scanData.scheduleId,
        timestamp: scanData.timestamp,
        status: scanData.status
      });
      
      // Emit to specific teacher if available
      if (scanData.teacherId) {
        io.to(`user:${scanData.teacherId}`).emit('attendance_updated', scanData);
      }
    }
  },

  // Emit class status change
  emitClassStatusChange: (statusData) => {
    const io = getIO();
    if (io) {
      console.log('📡 Emitting class status change:', statusData.status);
      
      // Emit to all relevant users
      io.emit('class_status_changed', statusData);
      
      // Emit to specific department/year if available
      if (statusData.department) {
        io.to(`dept:${statusData.department}`).emit('class_status_changed', statusData);
        
        if (statusData.year) {
          io.to(`dept:${statusData.department}:year:${statusData.year}`).emit('class_status_changed', statusData);
        }
      }
    }
  },

  // Set up auto-expiry for QR codes
  setupQRExpiry: (qrId, scheduleId, expiryTimeMs) => {
    console.log(`⏰ Setting up QR expiry for ${qrId} in ${expiryTimeMs}ms`);
    
    setTimeout(() => {
      qrSocketHandlers.emitQRDeactivated(qrId, scheduleId);
    }, expiryTimeMs);
  }
};

// Socket connection handler for QR-related events
export const handleQRSocketConnection = (socket) => {
  console.log('🔌 QR Socket handler connected for user:', socket.data?.user?.name);
  
  // Handle QR scan requests (if needed for real-time feedback)
  socket.on('qr_scan_attempt', async (data) => {
    console.log('📱 QR scan attempt from:', socket.data?.user?.name);
    
    try {
      // Import QRCode model dynamically to avoid circular dependencies
      const { default: QRCode } = await import('../models/QRCode.js');
      
      // Validate QR code exists and is active
      const qrCode = await QRCode.findOne({
        $or: [
          { token: data.token, expiresAt: { $gt: new Date() } },
          { shortCode: data.shortCode, expiresAt: { $gt: new Date() } }
        ],
        isActive: true
      });
      
      if (qrCode) {
        socket.emit('qr_scan_validation', {
          valid: true,
          qrId: qrCode._id,
          type: qrCode.type,
          expiresAt: qrCode.expiresAt
        });
      } else {
        socket.emit('qr_scan_validation', {
          valid: false,
          message: 'Invalid or expired QR code'
        });
      }
    } catch (error) {
      socket.emit('qr_scan_validation', {
        valid: false,
        message: 'Validation failed'
      });
    }
  });
  
  // Handle teacher QR generation requests
  socket.on('request_qr_status', async (data) => {
    if (socket.data?.user?.role === 'teacher') {
      console.log('👨‍🏫 Teacher requesting QR status:', data.scheduleId);
      
      try {
        // Import QRCode model dynamically
        const { default: QRCode } = await import('../models/QRCode.js');
        
        // Find active QR codes for the schedule
        const activeQRs = await QRCode.find({
          scheduleId: data.scheduleId,
          teacherId: socket.data.user._id,
          isActive: true,
          expiresAt: { $gt: new Date() }
        }).populate('scheduleId', 'date startTime endTime location')
          .populate('subjectId', 'name');
        
        socket.emit('qr_status_response', {
          scheduleId: data.scheduleId,
          activeQRs: activeQRs.map(qr => ({
            qrId: qr._id,
            type: qr.type,
            shortCode: qr.shortCode,
            scanCount: qr.scanCount,
            issuedAt: qr.issuedAt,
            expiresAt: qr.expiresAt,
            subject: qr.subjectId?.name
          })),
          totalActive: activeQRs.length
        });
      } catch (error) {
        socket.emit('qr_status_response', {
          scheduleId: data.scheduleId,
          error: 'Failed to fetch QR status'
        });
      }
    }
  });
  
  // Handle disconnection cleanup
  socket.on('disconnect', () => {
    console.log('🔌 QR Socket handler disconnected for user:', socket.data?.user?.name);
  });
};

export default qrSocketHandlers;