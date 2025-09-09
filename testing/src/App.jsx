import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import TeacherDashboard from "./components/Dashboard/TeacherDashboard";
import StudentDashboard from "./components/Dashboard/studentDashboard";

function App() {
  // In real case, you will check user role from context or localStorage
  const user = JSON.parse(localStorage.getItem("user")); 
  // Example user object: { role: "teacher" } or { role: "student" }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to={user?.role === "teacher" ? "/teacher" : "/student"} />} />
        <Route path="/teacher" element={<TeacherDashboard />} />
        <Route path="/student" element={<StudentDashboard />} />
        
        {/* Fallback route */}
        <Route path="*" element={<h2>404 - Page Not Found</h2>} />
      </Routes>
    </Router>
  );
}

export default App;
