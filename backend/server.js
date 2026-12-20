require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration: allow configured origins (comma-separated) or reflect request origin in dev
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

// Parse JSON payloads (sized to allow compressed base64 image uploads)
app.use(express.json({ limit: '8mb' }));

// Health check route (useful for Render uptime checks)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'taskplanet-social-backend' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'API route not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Uploaded image is too large. Please choose a smaller image.' });
  }
  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors)[0]?.message || 'Validation failed.';
    return res.status(400).json({ message: firstMsg });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'An account with that email or username already exists.' });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Internal server error.',
  });
});

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.warn('Warning: JWT_SECRET is not set. Set JWT_SECRET in your .env file.');
    process.exit(1);
  }

  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
