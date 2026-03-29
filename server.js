// server-simple.js - Simplified Backend for Medical Bill Transparency App
// require('dotenv').config(); // Temporarily disabled due to missing dependency
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 8080;
const isProduction = process.env.NODE_ENV === 'production';

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_PATH || 'uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// In-memory storage for demo purposes (replace with database later)
let users = [];
let bills = [];
let sessions = [];

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan(isProduction ? 'combined' : 'dev'));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({
  storage: storage,
  limits: { fileSize: process.env.MAX_FILE_SIZE || 5242880 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'demo-jwt-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Check if user exists
    const existingUser = users.find(u => u.username === username || u.email === email);
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = {
      id: users.length + 1,
      username,
      email,
      passwordHash,
      role: 'user',
      createdAt: new Date().toISOString()
    };

    users.push(user);

    // Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'demo-jwt-secret-key',
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user
    const user = users.find(u => u.username === username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'demo-jwt-secret-key',
      { expiresIn: process.env.JWT_EXPIRE || '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    user: { id: user.id, username: user.username, email: user.email }
  });
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  // In a real app, you'd invalidate the token
  res.json({ message: 'Logged out successfully' });
});

// Bill routes
app.get('/api/bills', authenticateToken, (req, res) => {
  const userBills = bills.filter(bill => bill.userId === req.user.id);
  res.json({ bills: userBills });
});

app.post('/api/bills', authenticateToken, upload.single('file'), (req, res) => {
  try {
    const { patientName, hospitalName, treatment, amount, date, description } = req.body;

    if (!patientName || !hospitalName || !treatment || !amount || !date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const bill = {
      id: bills.length + 1,
      userId: req.user.id,
      patientName,
      hospitalName,
      treatment,
      amount: parseFloat(amount),
      date,
      description: description || '',
      status: 'pending',
      fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
      createdAt: new Date().toISOString()
    };

    bills.push(bill);

    res.status(201).json({
      message: 'Bill uploaded successfully',
      bill
    });
  } catch (error) {
    console.error('Bill upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/bills/:id', authenticateToken, (req, res) => {
  const billId = parseInt(req.params.id);
  const bill = bills.find(b => b.id === billId && b.userId === req.user.id);

  if (!bill) {
    return res.status(404).json({ error: 'Bill not found' });
  }

  res.json({ bill });
});

app.put('/api/bills/:id', authenticateToken, (req, res) => {
  const billId = parseInt(req.params.id);
  const billIndex = bills.findIndex(b => b.id === billId && b.userId === req.user.id);

  if (billIndex === -1) {
    return res.status(404).json({ error: 'Bill not found' });
  }

  const updatedBill = { ...bills[billIndex], ...req.body, updatedAt: new Date().toISOString() };
  bills[billIndex] = updatedBill;

  res.json({
    message: 'Bill updated successfully',
    bill: updatedBill
  });
});

app.delete('/api/bills/:id', authenticateToken, (req, res) => {
  const billId = parseInt(req.params.id);
  const billIndex = bills.findIndex(b => b.id === billId && b.userId === req.user.id);

  if (billIndex === -1) {
    return res.status(404).json({ error: 'Bill not found' });
  }

  bills.splice(billIndex, 1);
  res.json({ message: 'Bill deleted successfully' });
});

// Analysis routes
app.post('/api/analyze', authenticateToken, (req, res) => {
  // Mock analysis response
  res.json({
    analysis: {
      estimatedSavings: Math.floor(Math.random() * 1000) + 500,
      recommendations: [
        'Consider negotiating with the hospital',
        'Check for billing errors',
        'Compare with similar procedures'
      ],
      riskLevel: 'medium'
    }
  });
});

app.post('/api/compare', authenticateToken, (req, res) => {
  // Mock comparison response
  res.json({
    comparison: {
      averageCost: 2500,
      yourCost: req.body.amount || 3000,
      difference: req.body.amount ? (req.body.amount - 2500) : 500,
      percentile: 75
    }
  });
});

app.post('/api/predict', authenticateToken, (req, res) => {
  // Mock prediction response
  const baseCost = 2000;
  const prediction = baseCost + Math.floor(Math.random() * 1000);

  res.json({
    prediction: {
      estimatedCost: prediction,
      confidence: 0.85,
      factors: ['Location', 'Hospital type', 'Procedure complexity']
    }
  });
});

// Static file serving
app.use('/uploads', express.static(uploadDir));
app.use(express.static('public'));

// Serve React app for all non-API routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Error:', error);

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large' });
    }
  }

  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 CORS origin: ${process.env.CORS_ORIGIN || 'http://localhost:3000'}`);
});

module.exports = app;