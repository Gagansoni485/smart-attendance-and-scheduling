import QRCode from '../models/QRCode.js';

/**
 * Calculate the status of a class based on current time, schedule, and QR generation
 * @param {Object} schedule - The schedule object
 * @param {Date} currentTime - Current time (optional, defaults to now)
 * @returns {String} - Status: 'scheduled', 'live', 'over', 'cancelled'
 */
export const calculateClassStatus = async (schedule, currentTime = new Date()) => {
  // If manually cancelled, return cancelled
  if (schedule.status === 'cancelled') {
    return 'cancelled';
  }

  const scheduleDate = new Date(`${schedule.date}T${schedule.startTime}`);
  const endTime = new Date(`${schedule.date}T${schedule.endTime}`);
  
  // Class is over if current time is past end time
  if (currentTime > endTime) {
    return 'over';
  }
  
  // Class is live if:
  // 1. Current time is between start and end time AND
  // 2. QR has been generated (teacher has started the class)
  if (currentTime >= scheduleDate && currentTime <= endTime) {
    // Check if any QR code has been generated for this schedule
    const qrGenerated = await QRCode.findOne({ 
      scheduleId: schedule._id 
    });
    
    if (qrGenerated) {
      return 'live';
    }
  }
  
  // Default to scheduled if none of the above conditions are met
  return 'scheduled';
};

/**
 * Update schedule status in database
 * @param {String} scheduleId - Schedule ID
 * @param {String} status - New status
 * @param {String} reason - Reason for status change (optional)
 */
export const updateScheduleStatus = async (scheduleId, status, reason = null) => {
  const Schedule = (await import('../models/Schedule.js')).default;
  
  const updateData = { status };
  
  if (status === 'cancelled') {
    updateData.cancelledAt = new Date();
    if (reason) updateData.cancelReason = reason;
  }
  
  if (status === 'live') {
    updateData.qrGenerated = true;
  }
  
  return await Schedule.findByIdAndUpdate(scheduleId, updateData, { new: true });
};

/**
 * Get status badge info for frontend display
 * @param {String} status - Class status
 * @returns {Object} - Badge info with color and text
 */
export const getStatusBadge = (status) => {
  const badges = {
    scheduled: { color: 'blue', text: 'Scheduled', icon: '📅' },
    live: { color: 'green', text: 'Live', icon: '🔴' },
    over: { color: 'gray', text: 'Over', icon: '✅' },
    cancelled: { color: 'red', text: 'Cancelled', icon: '❌' }
  };
  
  return badges[status] || badges.scheduled;
};

/**
 * Bulk update statuses for multiple schedules
 * @param {Array} schedules - Array of schedule objects
 * @returns {Array} - Schedules with updated status
 */
export const bulkUpdateScheduleStatuses = async (schedules) => {
  const updatedSchedules = [];
  
  for (const schedule of schedules) {
    const status = await calculateClassStatus(schedule);
    updatedSchedules.push({
      ...schedule.toObject ? schedule.toObject() : schedule,
      status,
      statusBadge: getStatusBadge(status)
    });
  }
  
  return updatedSchedules;
};
