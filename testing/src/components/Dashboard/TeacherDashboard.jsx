import React, { useState } from "react";
import "./dashboard.css";

const TeacherDashboard = () => {
  const [attendance, setAttendance] = useState([
    {
      student: "Aman Sharma",
      entry: "09:05 AM",
      exit: "09:55 AM",
      status: "Present",
      reason: "-",
      location: "21.25, 81.63",
    },
    {
      student: "Riya Patel",
      entry: "Rejected",
      exit: "-",
      status: "Invalid",
      reason: "GPS Mismatch",
      location: "20.90, 81.21",
    },
    {
      student: "Karan Verma",
      entry: "Rejected",
      exit: "-",
      status: "Invalid",
      reason: "Device ID mismatch",
      location: "21.25, 81.63",
    },
  ]);

  return (
    <div className="dashboard teacher-dashboard">
      <h2>📊 Teacher Dashboard</h2>
      <div className="button-group">
        <button className="btn">Generate Entry QR</button>
        <button className="btn">Generate Exit QR</button>
      </div>

      <h3>📋 Attendance Records</h3>
      <table className="attendance-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Entry</th>
            <th>Exit</th>
            <th>Status</th>
            <th>Reason</th>
            <th>Location</th>
          </tr>
        </thead>
        <tbody>
          {attendance.map((row, i) => (
            <tr key={i} className={row.status === "Present" ? "present" : "invalid"}>
              <td>{row.student}</td>
              <td>{row.entry}</td>
              <td>{row.exit}</td>
              <td>{row.status}</td>
              <td>{row.reason}</td>
              <td>
                <a
                  href={`https://maps.google.com/?q=${row.location}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View Map
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TeacherDashboard;
