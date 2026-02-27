<h1 align="center">📡 Smart QR Attendance System</h1>

<h3 align="center">
Real-Time • WebSocket Powered • Location Verified • Secure
</h3>

<p align="center">
  <b>A real-time attendance management system using QR authentication, GPS validation, and WebSocket communication.</b>
</p>

<br>


---

<h2 align="center">🚀 Overview</h2>

The <b>Smart QR Attendance System</b> is a real-time attendance tracking platform designed for educational institutions.

It uses:

• QR Code-based authentication  
• WebSocket-based live updates    
• Role-based dashboards  

Unlike traditional attendance systems, this solution ensures that attendance is:

✔ Real-time  
✔ Location verified    
✔ Tamper resistant  

---

<h2 align="center">🎯 Core Problem</h2>

Traditional attendance systems suffer from:

❌ Proxy attendance  
❌ Manual errors    
❌ No real-time validation  
❌ Lack of monitoring transparency  

This system eliminates these vulnerabilities using QR authentication combined with live server validation.

---

<h2 align="center">🧠 System Architecture</h2>

<h3 align="center">👩‍🏫 Teacher Dashboard</h3>

<p align="center">
• Generate Entry QR <br>
• Generate Exit QR <br>
• View Live Attendance Records <br>
• Monitor Student Status (Present / Invalid) <br>
• Detect Device ID Mismatch <br>
</p>

<br>

<h3 align="center">🎓 Student Dashboard</h3>

<p align="center">
• Scan Entry QR <br>
• Scan Exit QR <br>
• View Personal Attendance Records <br>
• Track Subject-wise Attendance <br>
</p>

---

<h2 align="center">⚡ Real-Time Communication</h2>

This system uses <b>WebSockets</b> for instant communication between:

• Student device  
• Server  
• Teacher dashboard  

When a student scans a QR:

1️⃣ Request is sent to server via WebSocket  
2️⃣ Server validates QR session    
5️⃣ Status is broadcast live to teacher dashboard  

This ensures immediate validation and monitoring.

---

<h2 align="center">🔐 Security Features</h2>

✔ Session-based QR codes  
✔ GPS coordinate validation  
✔ Device ID matching  
✔ Rejection for mismatch attempts  
✔ Real-time invalid detection  

Example invalid cases:

• GPS mismatch  
• Device ID mismatch  
• Expired QR session  

---

<h2 align="center">📊 Attendance States</h2>

<b>Present</b> → Valid entry & exit recorded  
<b>Invalid</b> → Rejected due to validation failure  
<b>Absent</b> → No valid scan  

Teacher dashboard visually distinguishes:

🟢 Present  
🔴 Invalid  

---

<h2 align="center">🛠 Tech Stack</h2>

Frontend:
• React.js  
• CSS  

Backend:
• Node.js  
• Express.js  

Real-Time Engine:
• WebSocket  

---

<h2 align="center">🌍 Why This Matters</h2>

This system is not just an attendance tracker —  
it is a secure verification framework designed to eliminate proxy attendance and enforce physical presence validation.

It demonstrates:

• Real-time system design  
• Event-driven architecture  
• Secure authentication workflows  
• Live dashboard synchronization  

---

<h2 align="center">⭐ Project Status</h2>

✅ Teacher Dashboard Implemented  
✅ Student Dashboard Implemented  
✅ WebSocket Real-Time Updates    
🔄 Future Improvements: Analytics Dashboard + Attendance Insights  

---

<p align="center">
If you found this project impressive, consider giving it a ⭐
</p>
