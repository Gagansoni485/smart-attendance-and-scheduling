// Simple in-memory mock data store to make the app functional without a database.
// NOTE: This is for development/demo only. Replace with real models/controllers later.

import { randomUUID } from 'crypto';

// Users
export const users = [
  { id: '1', _id: '1', email: 'student@demo.com', name: 'Demo Student', role: 'student', department: 'Computer Science', year: '3rd Year', rollNo: 'CS23045' },
  { id: '2', _id: '2', email: 'teacher@demo.com', name: 'Demo Teacher', role: 'teacher', department: 'Computer Science', employeeId: 'EMP102' },
  { id: '3', _id: '3', email: 'admin@demo.com', name: 'Demo Admin', role: 'admin' },
];

// Subjects
export const subjects = [
  { _id: 'sub1', name: 'Data Structures', code: 'CS201' },
  { _id: 'sub2', name: 'Algorithms', code: 'CS202' },
  { _id: 'sub3', name: 'Operating Systems', code: 'CS301' },
];

// Schedules
export const schedules = [
  { _id: 'sch1', subjectId: subjects[0], date: new Date().toISOString().slice(0,10), startTime: '09:00', endTime: '10:30', location: { building: 'Main', room: '201' }, teacherId: '2' },
  { _id: 'sch2', subjectId: subjects[1], date: new Date(Date.now()+86400000).toISOString().slice(0,10), startTime: '11:00', endTime: '12:30', location: { building: 'Main', room: '205' }, teacherId: '2' },
  { _id: 'sch3', subjectId: subjects[2], date: new Date().toISOString().slice(0,10), startTime: '14:00', endTime: '15:30', location: { building: 'Lab', room: 'L1' }, teacherId: '2' },
];

// Attendance records
export const attendance = [
  { _id: 'att1', scheduleId: 'sch1', studentId: { _id: '1', name: 'Demo Student', rollNo: 'CS23045' }, status: 'present', entryScan: { scanAt: new Date().toISOString() }, exitScan: { scanAt: new Date().toISOString() } },
  { _id: 'att2', scheduleId: 'sch3', studentId: { _id: '1', name: 'Demo Student', rollNo: 'CS23045' }, status: 'partial', entryScan: { scanAt: new Date().toISOString() } },
];

// Notifications
export const notifications = [
  { _id: 'n1', userId: '1', title: 'Class Reminder', body: 'Data Structures at 9:00 AM today', type: 'reminder', sentAt: Date.now()-3600_000, isRead: false },
  { _id: 'n2', userId: '2', title: 'New Schedule', body: 'Algorithms class added for tomorrow', type: 'system', sentAt: Date.now()-7200_000, isRead: false },
];

// Activities / Audit logs
export const activities = [
  { _id: 'a1', action: 'login', actorId: { name: 'Demo Student' }, role: 'student', details: {}, createdAt: Date.now()-10_000 },
  { _id: 'a2', action: 'qr_generate', actorId: { name: 'Demo Teacher' }, role: 'teacher', details: { scheduleId: 'sch1' }, createdAt: Date.now()-5_000 },
];

// Helpers
export const addActivity = (activity) => {
  const a = { _id: randomUUID(), createdAt: Date.now(), ...activity };
  activities.unshift(a);
  return a;
};

export const addNotification = (notif) => {
  const n = { _id: randomUUID(), sentAt: Date.now(), isRead: false, ...notif };
  notifications.unshift(n);
  return n;
};

export const markNotificationRead = (id) => {
  const idx = notifications.findIndex(n => n._id === id);
  if (idx !== -1) notifications[idx].isRead = true;
  return notifications[idx];
};

export const addAttendance = (record) => {
  const r = { _id: randomUUID(), ...record };
  attendance.push(r);
  return r;
};

