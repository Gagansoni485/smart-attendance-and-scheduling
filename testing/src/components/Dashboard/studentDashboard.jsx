import React, { useState } from "react";
import "./dashboard.css";

const StudentDashboard = () => {
  const [myAttendance, setMyAttendance] = useState([
    {
      subject: "Maths",
      date: "08 Sept 2025",
      entry: "09:05 AM",
      exit: "09:55 AM",
      status: "Present",
    },
    {
      subject: "Physics",
      date: "07 Sept 2025",
      entry: "-",
      exit: "-",
      status: "Absent",
    },
  ]);

  return (
    <div className="dashboard student-dashboard">
      <h2>🎓 Student Dashboard</h2>
      <div className="button-group">
        <button className="btn">Scan Entry QR</button>
        <button className="btn">Scan Exit QR</button>
      </div>

      <h3>📋 My Attendance</h3>
      <table className="attendance-table">
        <thead>
          <tr>
            <th>Subject</th>
            <th>Date</th>
            <th>Entry</th>
            <th>Exit</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {myAttendance.map((row, i) => (
            <tr key={i} className={row.status === "Present" ? "present" : "absent"}>
              <td>{row.subject}</td>
              <td>{row.date}</td>
              <td>{row.entry}</td>
              <td>{row.exit}</td>
              <td>{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default StudentDashboard;
