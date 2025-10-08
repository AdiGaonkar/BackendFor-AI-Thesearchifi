// server.js
import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import app from './app.js';
import projectModel from './models/project.model.js';
import { generateResult } from './services/ai.service.js';

// ✅ Server port
const port = process.env.PORT || 5000;

// ✅ Create HTTP + Socket.IO server
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",              // local dev
      "https://thesearchifi.netlify.app",   // deployed frontend
    ],
    methods: ["GET", "POST"],
  },
});

// ✅ Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ✅ Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers.authorization?.split(' ')[1];
    const projectId = socket.handshake.query.projectId;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return next(new Error('Invalid projectId'));
    }

    socket.project = await projectModel.findById(projectId);

    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) {
      return next(new Error('Authentication error'));
    }

    socket.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
});

// ✅ Socket.IO message handlers
io.on('connection', (socket) => {
  socket.roomId = socket.project._id.toString();
  console.log('👤 User connected to room:', socket.roomId);

  socket.join(socket.roomId);

  socket.on('project-message', async (data) => {
    const message = data.message;
    const aiIsPresentInMessage = message.includes('@ai');

    // Broadcast message to others
    socket.broadcast.to(socket.roomId).emit('project-message', data);

    // 🤖 If AI mentioned, generate response
    if (aiIsPresentInMessage) {
      const prompt = message.replace('@ai', '');
      const result = await generateResult(prompt);

      io.to(socket.roomId).emit('project-message', {
        message: result,
        sender: {
          _id: 'ai',
          email: 'AI Bot 🤖',
        },
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ User disconnected');
    socket.leave(socket.roomId);
  });
});

// ✅ Start Server
server.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
