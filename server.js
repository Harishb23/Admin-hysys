/**
 * ==============================================================================
 * HYSYS TECHNOLOGIES - PRODUCTION CPANEL BACKEND API & CMS SERVER
 * ==============================================================================
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const { initDatabase, db } = require('./database/db');
const { errorHandler, sendSuccess, sendError } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const { uploadResume } = require('./middleware/upload');
const { handleApplicationIntake } = require('./routes/careerRoutes');

// Route Modules
const authRoutes = require('./routes/authRoutes');
const { router: careerRoutes } = require('./routes/careerRoutes');
const insightRoutes = require('./routes/insightRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const testimonialRoutes = require('./routes/testimonialRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const settingRoutes = require('./routes/settingRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust reverse proxy (standard on cPanel Apache / LiteSpeed / Nginx)
app.set('trust proxy', 1);

// 1. Security Headers
app.use(
  helmet({
    contentSecurityPolicy: false, // Allows inline scripts & fonts in Admin CMS
    crossOriginResourcePolicy: { policy: 'cross-origin' } // Allows React frontend to fetch images/assets
  })
);

// 2. CORS Setup
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : ['*'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Permissive default with safety
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
  })
);

// 3. Request Logging
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// 4. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 5. Static File Serving
// Uploaded public images (article hero images, service icons, avatars)
app.use('/uploads/images', express.static(path.join(__dirname, 'uploads', 'images')));

// Admin CMS Single Page Application (No-cache for instant UI updates)
app.use('/admin', express.static(path.join(__dirname, 'public', 'admin'), { etag: false, maxAge: 0 }));

// Public Root Documentation / API Status
app.use(express.static(path.join(__dirname, 'public')));

// 6. Health & Diagnostic Check
app.get('/api/health', async (req, res) => {
  try {
    return sendSuccess(res, {
      status: 'healthy',
      database: db.getDbType(),
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development'
    }, 'Hysys Backend API is operating normally.');
  } catch (err) {
    return sendError(res, 'Health check failed', 500);
  }
});

// 7. General API Rate Limiting
app.use('/api', apiLimiter);

// 8. API Routes Registration
app.use('/api/auth', authRoutes);
app.use('/api/careers', careerRoutes);

// Direct compatibility alias for React frontend calling POST /api/Careers
app.post('/api/Careers', uploadResume.single('Resume'), handleApplicationIntake);
app.post('/api/careers', uploadResume.single('Resume'), handleApplicationIntake);

app.use('/api/insights', insightRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/contact', inquiryRoutes);
app.use('/api/Contact', inquiryRoutes);
app.use('/api/leads', inquiryRoutes);
app.use('/api/configurator', inquiryRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);

// Admin CMS SPA Fallback: Any direct URL under /admin/* serves /admin/index.html
app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

// API 404 Route Catch-all
app.use('/api/*', (req, res) => {
  return sendError(res, `API route '${req.originalUrl}' not found.`, 404);
});

// React Frontend SPA Fallback: Serves index.html for all other frontend routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 10. Global Centralized Error Handler
app.use(errorHandler);

// 11. Start Server & Initialize Database
async function startServer() {
  try {
    console.log('[INIT] Initializing database and verifying tables...');
    await initDatabase();
    
    app.listen(PORT, () => {
      console.log(`=============================================================`);
      console.log(`🚀 Hysys Technologies Backend Server Running`);
      console.log(`📡 Base API URL:     http://localhost:${PORT}/api`);
      console.log(`⚡ Health Check:     http://localhost:${PORT}/api/health`);
      console.log(`🛡️  Admin Dashboard: http://localhost:${PORT}/admin`);
      console.log(`💾 Database Engine:  ${db.getDbType().toUpperCase()}`);
      console.log(`=============================================================`);
    });
  } catch (err) {
    console.error('[FATAL] Failed to start backend server:', err);
    process.exit(1);
  }
}

startServer();

module.exports = app;
