const express = require('express'); // Import Express web framework
const http = require('http'); // Import Node HTTP module for binding Express and Socket.IO
const { Server } = require('socket.io'); // Import Socket.IO Server class
const cors = require('cors'); // Import CORS middleware for cross-origin requests
const dotenv = require('dotenv'); // Import dotenv to load environment variables
const { pool, connectDB } = require('./config/db');

dotenv.config(); // Load variables from .env into process.env

const { connectDB } = require('./config/db'); // Import database connection helper
const registerGameEngine = require('./sockets/gameEngine'); // Import real-time UNO game socket handler

const authRoutes = require('./routes/auth.routes'); // Import authentication route handlers
const statsRoutes = require('./routes/stats.routes'); // Import player statistics route handlers
const uploadRoutes = require('./routes/upload.routes'); // Import file upload route handlers

const app = express(); // Create Express application instance
const server = http.createServer(app); // Create HTTP server wrapping the Express app

connectDB(); // Initialize database connection

const ALLOWED_ORIGINS = [ // Build list of permitted frontend origins
  process.env.CLIENT_URL, // Production/configured client URL from environment
  'http://localhost:5173', // Local Vite dev server origin
  'http://localhost:3000', // Local CRA/Node dev server origin
].filter(Boolean); // Remove undefined or empty values

const isAllowedOrigin = (origin) => { // Validate incoming request or socket origin
  if (!origin) return true; // Allow non-browser or same-origin requests without Origin header
  if (ALLOWED_ORIGINS.includes(origin)) return true; // Allow explicitly listed origins
  if (origin.endsWith('.app.github.dev')) return true; // Allow GitHub Codespaces forwarded domains
  return false; // Reject all other origins
};

app.use( // Register HTTP CORS middleware
  cors({ // Configure CORS options
    origin: (origin, callback) => { // Dynamic origin check callback
      if (isAllowedOrigin(origin)) { // Check if origin is permitted
        return callback(null, true); // Allow request
      }
      return callback(new Error('Not allowed by CORS')); // Block unauthorized origin
    },
    credentials: true, // Allow cookies and authorization headers
  })
);

app.use(express.json()); // Parse incoming JSON request bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded form payloads

app.use('/api/auth', authRoutes); // Mount auth endpoints under /api/auth
app.use('/api/stats', statsRoutes); // Mount stats endpoints under /api/stats
app.use('/api/upload', uploadRoutes); // Mount upload endpoints under /api/upload

// change health -> healthz
app.get('/healthz', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

const io = new Server(server, { // Attach Socket.IO server to the HTTP server
  cors: { // Configure WebSocket/polling CORS policy
    origin: (origin, callback) => { // Validate socket client origin
      if (isAllowedOrigin(origin)) { // Check if origin is allowed
        return callback(null, true); // Accept connection origin
      }
      return callback(new Error('Not allowed by Socket.IO CORS')); // Reject socket origin
    },
    methods: ['GET', 'POST'], // Permitted HTTP methods for polling handshake
    credentials: true, // Allow credentials across socket connections
  },
  pingTimeout: 60000, // Disconnect client if no pong received within 60s
  pingInterval: 25000, // Send heartbeat ping every 25s
});

registerGameEngine(io); // Register game room and gameplay event listeners on Socket.IO

app.use((err, req, res, next) => { // Global Express error-handling middleware
  console.error('Unhandled Server Error:', err.stack); // Log full error stack trace
  res.status(500).json({ success: false, message: 'Internal Server Error' }); // Send generic 500 JSON response
});

const PORT = process.env.PORT || 5000; // Read server port from env or default to 5000
server.listen(PORT, () => { // Start listening for HTTP and WebSocket traffic
  console.log(`UNO Server running on port ${PORT}`); // Log startup confirmation
});
