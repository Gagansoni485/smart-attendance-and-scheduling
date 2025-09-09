import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

// Layout Components
import Navbar from './components/Layout/Navbar.jsx';
import Sidebar from './components/Layout/Sidebar.jsx';

// Auth Components
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';

// Dashboard Components
import TeacherDashboard from './components/Dashboard/TeacherDashboard.jsx';
import StudentDashboard from './components/Dashboard/StudentDashboard';
import AdminDashboard from './components/Dashboard/AdminDashboard';

// Schedule Components
import ScheduleForm from './components/Schedule/ScheduleForm.jsx';
import ScheduleList from './components/Schedule/ScheduleList.jsx';
import ScheduleCalendar from './components/Schedule/ScheduleCalendar.jsx';

// Attendance Components
import AttendanceList from './components/Attendance/AttendanceList';
import AttendanceReport from './components/Attendance/AttendanceReport';

// QR Components
import QRGenerator from './components/QR/QRGenerator';
import QRScanner from './components/Attendance/QRScanner';

// Notification Components
import NotificationList from './components/Notifications/NotificationList.jsx';

// Common Components
import Loader from './components/Common/Loader.jsx';

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <Loader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ? children : <Outlet />;
};

// Public Route Component (redirects to dashboard if already authenticated)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <Loader />;
  }

  if (user) {
    // Redirect to appropriate dashboard based on role
    switch (user.role) {
      case 'student':
        return <Navigate to="/student/dashboard" replace />;
      case 'teacher':
        return <Navigate to="/teacher/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return children ? children : <Outlet />;
};

// Layout Component for authenticated routes
const DashboardLayout = () => {
  return (
    <div className="app-layout">
      <Navbar />
      <div className="main-container">
        <Sidebar />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

// Error Pages
const Unauthorized = () => (
  <div className="error-page">
    <h2>Unauthorized Access</h2>
    <p>You don't have permission to access this page.</p>
    <button onClick={() => window.history.back()}>Go Back</button>
  </div>
);

const NotFound = () => (
  <div className="error-page">
    <h2>Page Not Found</h2>
    <p>The page you're looking for doesn't exist.</p>
    <button onClick={() => window.history.back()}>Go Back</button>
  </div>
);

// AppRoutes Component
const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Redirect root to login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Student Routes */}
      <Route
        path="/student/*"
        element={
          <ProtectedRoute requiredRole="student">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="schedule" element={<ScheduleCalendar />} />
        <Route path="attendance" element={<AttendanceReport />} />
        <Route path="scanner" element={<QRScanner />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="*" element={<Navigate to="/student/dashboard" replace />} />
      </Route>

      {/* Teacher Routes */}
      <Route
        path="/teacher/*"
        element={
          <ProtectedRoute requiredRole="teacher">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="schedule/create" element={<ScheduleForm />} />
        <Route path="schedule/list" element={<ScheduleList />} />
        <Route path="attendance" element={<AttendanceList />} />
        <Route path="qr/generator" element={<QRGenerator />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="*" element={<Navigate to="/teacher/dashboard" replace />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute requiredRole="admin">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<div>User Management</div>} />
        <Route path="reports" element={<div>System Reports</div>} />
        <Route path="settings" element={<div>System Settings</div>} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>

      {/* Error Routes */}
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
