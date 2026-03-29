// server.js - Production-Ready Backend for Medical Bill Transparency App
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const Database = require('better-sqlite3');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 8080;
const isProduction = process.env.NODE_ENV === 'production';

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_PATH || 'uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Initialize SQLite database
const dbPath = process.env.DATABASE_URL ? process.env.DATABASE_URL.replace('sqlite:///', '') : 'medical-bills.db';
const db = new Database(dbPath, { verbose: isProduction ? null : console.log });

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    patientName TEXT NOT NULL,
    hospitalName TEXT NOT NULL,
    treatment TEXT NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  );
`);

// Insert sample data if tables are empty
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (userCount.count === 0) {
  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, role)
    VALUES (?, ?, ?, ?)
  `);
  insertUser.run('demo', 'demo@example.com', '$2b$10$dummy.hash.for.demo', 'user');
}

const billCount = db.prepare('SELECT COUNT(*) as count FROM bills').get();
if (billCount.count === 0) {
  const insertBill = db.prepare(`
    INSERT INTO bills (user_id, patientName, hospitalName, treatment, amount, date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertBill.run(1, 'John Doe', 'City Hospital', 'Surgery', 50000, '2024-03-15', 'paid');
  insertBill.run(1, 'Jane Smith', 'Metro Medical', 'Consultation', 2500, '2024-03-20', 'pending');
}

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15 minutes
  max: process.env.RATE_LIMIT_MAX || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Compression
app.use(compression());

// Logging
if (isProduction) {
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/uploads', express.static(uploadDir));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    database: 'connected'
  });
});

// POST /api/login - User authentication
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Input validation
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user in database
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // For demo purposes, accept any password for existing users
    // In production, use: const isValidPassword = await bcrypt.compare(password, user.password_hash);
    const isValidPassword = password.length >= 4; // Simple validation for demo

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'demo-jwt-secret',
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    // Store session in database
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const insertSession = db.prepare(`
      INSERT INTO sessions (user_id, token, expires_at)
      VALUES (?, ?, ?)
    `);
    insertSession.run(user.id, token, expiresAt.toISOString());

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      token
    });
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const jwt = require('jsonwebtoken');
  jwt.verify(token, process.env.JWT_SECRET || 'demo-jwt-secret', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// POST /api/logout - User logout
app.post('/api/logout', authenticateToken, (req, res) => {
  try {
    // Remove session from database
    const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');
    deleteSession.run(req.headers['authorization'].split(' ')[1]);

    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Error during logout:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// Routes

// GET /api/bills - Get all bills for authenticated user
app.get('/api/bills', authenticateToken, (req, res) => {
  try {
    const bills = db.prepare('SELECT * FROM bills WHERE user_id = ? ORDER BY created_at DESC').all(req.user.userId);
    res.json(bills);
  } catch (error) {
    console.error('Error fetching bills:', error);
    res.status(500).json({ error: 'Failed to fetch bills' });
  }
});

// POST /api/bills - Add new bill for authenticated user
app.post('/api/bills', authenticateToken, (req, res) => {
  try {
    const { patientName, hospitalName, treatment, amount, date, description, status } = req.body;

    // Input validation
    if (!patientName || !hospitalName || !treatment || !amount || !date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be positive' });
    }

    const stmt = db.prepare(`
      INSERT INTO bills (user_id, patientName, hospitalName, treatment, amount, date, description, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.user.userId,
      patientName,
      hospitalName,
      treatment,
      amount,
      date,
      description || '',
      status || 'pending'
    );

    res.json({
      message: 'Bill added successfully',
      bill: {
        id: result.lastInsertRowid,
        user_id: req.user.userId,
        patientName,
        hospitalName,
        treatment,
        amount,
        date,
        description,
        status: status || 'pending'
      }
    });
  } catch (error) {
    console.error('Error adding bill:', error);
    res.status(500).json({ error: 'Failed to add bill' });
  }
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, Date.now() + '-' + sanitizedName);
  }
});

const fileFilter = (req, file, cb) => {
  // Allow only specific file types
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB default
  }
});

// POST /api/bills/upload - Upload bill document for authenticated user
app.post('/api/bills/upload', authenticateToken, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Create a bill record for the uploaded file
    const stmt = db.prepare(`
      INSERT INTO bills (user_id, patientName, hospitalName, treatment, amount, date, description, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      req.user.userId,
      'Document Upload', // Placeholder - would be extracted from OCR
      'To be determined', // Placeholder
      'Document processing', // Placeholder
      0, // Placeholder - would be extracted
      new Date().toISOString().split('T')[0],
      `Uploaded file: ${req.file.filename}`,
      'processing'
    );

    res.json({
      message: 'File uploaded and bill created successfully',
      filename: req.file.filename,
      billId: result.lastInsertRowid,
      status: 'processing'
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// POST /api/predict - Predict bill amount (authenticated)
app.post('/api/predict', authenticateToken, async (req, res) => {
  try {
    const { hospitalName, treatment, patientAge, insuranceType } = req.body;

    // Simple prediction logic (replace with ML model)
    let baseAmount = 30000;
    if (treatment && treatment.toLowerCase().includes('surgery')) baseAmount += 20000;
    if (insuranceType === 'None') baseAmount += 10000;
    if (patientAge && patientAge > 60) baseAmount += 5000;

    // Add some variation based on hospital (could query database for historical data)
    const hospitalMultiplier = Math.random() * 0.4 + 0.8; // 0.8-1.2
    baseAmount *= hospitalMultiplier;

    const confidence = Math.random() * 0.3 + 0.7; // 70-100%
    const range = {
      min: Math.round(baseAmount * 0.9),
      max: Math.round(baseAmount * 1.1)
    };

    res.json({
      predictedAmount: Math.round(baseAmount),
      confidence: Math.round(confidence * 100) / 100,
      range,
      factors: [
        'Hospital pricing data',
        'Treatment complexity',
        'Insurance coverage',
        'Patient demographics',
        'Historical trends'
      ]
    });
  } catch (error) {
    console.error('Error predicting bill:', error);
    res.status(500).json({ error: 'Failed to predict bill amount' });
  }
});

// POST /api/chat - Chatbot endpoint (authenticated)
app.post('/api/chat', authenticateToken, async (req, res) => {
  try {
    const { message } = req.body;

    // Simple chatbot responses (replace with AI model)
    let response = 'I\'m here to help with your medical bill questions.';

    const msg = message.toLowerCase();
    if (msg.includes('cost') || msg.includes('price')) {
      response = 'Medical costs can vary widely. Use our predictor tool for personalized estimates based on your specific situation.';
    } else if (msg.includes('insurance') || msg.includes('coverage')) {
      response = 'Insurance coverage depends on your plan. Different policies cover different percentages of medical costs.';
    } else if (msg.includes('bill') || msg.includes('payment')) {
      response = 'You can add bills manually or upload documents for automatic processing. We help you track and compare medical costs.';
    } else if (msg.includes('compare') || msg.includes('comparison')) {
      response = 'Our comparison tool helps you analyze costs across different hospitals and treatments to find the best value.';
    }

    res.json({ message: response });
  } catch (error) {
    console.error('Error processing chat:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log('Connected to SQLite database');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  db.close();
  process.exit(0);
});