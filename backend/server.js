import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import connectDB from "./config/database.js";
import errorHandler from "./middleware/errorHandler.js";
import { setIO } from "./utils/socket.js";
import jwt from "jsonwebtoken";
import User from "./models/User.js";
import { handleQRSocketConnection } from "./socketHandlers/qrHandler.js";
import { handleAttendanceSocketConnection } from "./socketHandlers/attendanceHandler.js";
import { handleNotificationSocketConnection } from "./socketHandlers/notificationHandler.js";

// Route imports
import authRoutes from "./routes/auth.js";
import subjectRoutes from "./routes/subjects.js";
import scheduleRoutes from "./routes/schedules.js";
import qrRoutes from "./routes/qr.js";
import attendanceRoutes from "./routes/attendance.js";
import notificationRoutes from "./routes/notifications.js";
import auditRoutes from "./routes/audit.js";
import adminRoutes from "./routes/admin.js";

dotenv.config();

const app = express();

// Try to connect DB if URI exists
if (process.env.MONGODB_URI) {
  try {
    await connectDB();
  } catch (e) {
    console.warn("⚠️ DB connection failed. Running in mock mode.");
  }
}

// Security middleware
app.use(helmet());

// Rate limiting
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200,
  })
);

// ✅ CORS config (dev: allow localhost; prod: allow FRONTEND_URL)
const isProd = process.env.NODE_ENV === 'production';
const corsOptions = isProd
  ? {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (origin === process.env.FRONTEND_URL) return callback(null, true);
        if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }
  : {
      origin: true, // reflect request origin for any localhost during development
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
// console.log("api :",process.env.FRONTEND_URL)
// console.log("api :",process.env.CLOUDINARY_API_KEY );
// Routes
app.use("/api/auth", authRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/qr", qrRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/admin", adminRoutes);

// Error handling middleware
app.use(errorHandler);

// HTTP + Socket.io
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")) return callback(null, true);
      if (origin === process.env.FRONTEND_URL) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    }
  }
});

setIO(io);

io.on("connection", async (socket) => {
  try {
    const token = socket.handshake?.auth?.token;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).lean();
      if (user) {
        socket.data.user = { _id: user._id, role: user.role, department: user.department, year: user.year, name: user.name };
        // Join role and department-based rooms
        socket.join(`role:${user.role}`);
        if (user.department) socket.join(`dept:${user.department}`);
        if (user.department && user.year) socket.join(`dept:${user.department}:year:${user.year}`);
        // Join user-specific room
        socket.join(`user:${user._id}`);
      }
    }
  } catch (e) {
    console.warn("Socket auth failed:", e.message);
  }

  console.log("🔌 Client connected:", socket.id, "User:", socket.data?.user?.name);
  // Initialize socket handlers
  handleQRSocketConnection(socket);
  handleAttendanceSocketConnection(socket);
  handleNotificationSocketConnection(socket);

  socket.on("disconnect", () => {
    console.log("🔌 Client disconnected:", socket.id, "User:", socket.data?.user?.name);
  });
});

// Handle PORT in use
const PORT = process.env.PORT || 1500;
server
  .listen(PORT)
  .on("listening", () => console.log(`✅ Server running on port ${PORT}`))
  .on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`❌ Port ${PORT} is already in use. Try a different PORT in .env`);
    } else {
      console.error(err);
    }
  });
