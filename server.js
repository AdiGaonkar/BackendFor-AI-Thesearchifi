// server.js
import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from './app.js';
import projectModel from './models/project.model.js';
import { generateResult } from './services/ai.service.js';

const port = process.env.PORT || 5000;

// ✅ Create HTTP server
const server = http.createServer(app);

// ✅ Define allowed origins for Socket.IO
const allowedOrigins = [
  "http://localhost:5173",             // local frontend
  "https://thesearchifiai.netlify.app", // deployed frontend (this one matters)
  "https://thesearchifi.netlify.app"    // fallback old name
];

// ✅ Configure Socket.IO CORS properly
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"], // ensure both supported
});

// ✅ MongoDB connection
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ✅ Socket.IO Authentication
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers.authorization?.split(" ")[1];
    const projectId = socket.handshake.query.projectId;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return next(new Error("Invalid projectId"));
    }

    socket.project = await projectModel.findById(projectId);

    if (!token) {
      return next(new Error("Authentication error"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) {
      return next(new Error("Authentication error"));
    }

    socket.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
});

// ✅ Socket.IO Events
io.on("connection", (socket) => {
  socket.roomId = socket.project._id.toString();
  console.log("👤 Connected to room:", socket.roomId);

  socket.join(socket.roomId);

  socket.on("project-message", async (data) => {
    const message = data.message;
    const aiIsPresentInMessage = message.includes("@ai");

    // Broadcast to other users
    socket.broadcast.to(socket.roomId).emit("project-message", data);

    // 🤖 AI Message
    if (aiIsPresentInMessage) {
      const prompt = message.replace("@ai", "");
      const result = await generateResult(prompt);

      io.to(socket.roomId).emit("project-message", {
        message: result,
        sender: {
          _id: "ai",
          email: "AI Bot 🤖",
        },
      });
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected from room:", socket.roomId);
    socket.leave(socket.roomId);
  });
});

// ✅ Start the server
server.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
