// Minimal server for Medical Bill Transparency
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure upload storage exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer setup for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});
const upload = multer({ storage });

// Serve uploaded files
app.use('/uploads', express.static(uploadDir));

// Serve static files from public directory
app.use(express.static('public'));

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    message: 'Medical Bill Transparency Website is running!'
  });
});

// In-memory storage + seeded users
const users = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin' },
  { id: 2, username: 'clinician', password: 'clinic123', role: 'user' },
  { id: 3, username: 'auditor', password: 'audit123', role: 'auditor' }
];
const bills = [
  { id: 1, userId: 1, patientName: 'John Doe', hospitalName: 'General Hospital', treatment: 'MRI', amount: 900, date: '2026-03-01', status: 'pending' }
];

app.get('/api/auth/me', validateToken, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const user = users.find((u) => u.username === username && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = `token-${user.id}-${user.username}`;
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

app.post('/api/auth/register', (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  if (users.find((u) => u.username === username)) {
    return res.status(409).json({ error: 'Username already exists' });
  }

  const newUser = {
    id: users.length + 1,
    username,
    password,
    role: role || 'user'
  };
  users.push(newUser);

  const token = `token-${newUser.id}-${newUser.username}`;
  res.status(201).json({ token, user: { id: newUser.id, username: newUser.username, role: newUser.role } });
});

function validateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization' });
  }

  const token = authHeader.replace('Bearer ', '');
  const match = token.match(/^token-(\d+)-(.+)$/);
  if (!match) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  const userId = Number(match[1]);
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  req.user = user;
  next();
}

app.get('/api/bills', validateToken, (req, res) => {
  const userBills = bills.filter((b) => b.userId === req.user.id);
  res.json({ bills: userBills });
});

app.post('/api/bills', validateToken, (req, res) => {
  const { patientName, hospitalName, treatment, amount, date } = req.body;
  if (!patientName || !hospitalName || !treatment || !amount || !date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const newBill = {
    id: bills.length + 1,
    userId: req.user.id,
    patientName,
    hospitalName,
    treatment,
    amount,
    date,
    status: 'pending'
  };
  bills.push(newBill);
  res.status(201).json({ bill: newBill });
});

app.post('/api/bills/upload', validateToken, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  // Save reference in bills array for the user if needed
  const billFileEntry = {
    id: bills.length + 1,
    userId: req.user.id,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedAt: new Date().toISOString(),
    status: 'uploaded'
  };
  bills.push(billFileEntry);

  res.json({
    message: 'File uploaded successfully',
    url: `/uploads/${req.file.filename}`,
    file: billFileEntry
  });
});

app.post('/api/chatbot', validateToken, (req, res) => {
  const { message } = req.body;
  const msg = message.toLowerCase();

  let reply = "I'm sorry, I don't have information on that. Can you provide more details about your medical bill question?";

  // Enhanced keyword-based responses - more specific first
  if (msg.includes('negotiate') || msg.includes('bargain') || msg.includes('discount')) {
    reply = "Many hospitals and providers will negotiate bills, especially for uninsured patients. Ask for a financial counselor. Some offer discounts of 20-50% for prompt payment or financial hardship.";
  } else if (msg.includes('appeal') || msg.includes('dispute') || msg.includes('wrong bill')) {
    reply = "If you receive an incorrect bill, contact the provider immediately. Most have billing departments to resolve errors. Keep all documentation and be polite but firm. You have the right to dispute charges.";
  } else if (msg.includes('payment') || msg.includes('pay') || msg.includes('due')) {
    reply = "Medical bills are typically due within 30-90 days. Many providers offer payment plans for large amounts. If you're having financial difficulty, ask about charity care or financial assistance programs.";
  } else if (msg.includes('deductible') || msg.includes('out of pocket')) {
    reply = "A deductible is the amount you pay before insurance kicks in (typically $500-$2,000 annually). After that, you usually pay co-insurance (10-30% of costs) until reaching your out-of-pocket maximum ($3,000-$7,000).";
  } else if (msg.includes('prescription') || msg.includes('medication') || msg.includes('drug')) {
    reply = "Prescription costs vary widely. Generic drugs are usually $10-$50, while brand-name medications can be $100-$500+. Many plans have tiers with different co-pays. Ask your doctor about generic alternatives.";
  } else if (msg.includes('emergency room') || msg.includes('emergency visit') || msg.includes('er visit') || (msg.includes('emergency') && !msg.includes('weather'))) {
    reply = "Emergency room visits can cost $500-$5,000+ even for simple issues. Hospital stays range from $1,000-$10,000+ per day. ER costs are higher due to 24/7 staffing and equipment availability.";
  } else if (msg.includes('surgery') || msg.includes('operation')) {
    reply = "Surgical procedures vary greatly in cost - from $1,000 for minor procedures to $50,000+ for complex surgeries. Factors include surgeon fees, anesthesia, facility costs, and implants. Always get multiple estimates.";
  } else if (msg.includes('mri') || msg.includes('scan') || msg.includes('x-ray')) {
    reply = "Diagnostic imaging like MRI, CT scans, or X-rays typically cost $200-$5,000 depending on the type and facility. Insurance often covers these if medically necessary. Check your plan's radiology benefits.";
  } else if (msg.includes('thank') || msg.includes('thanks')) {
    reply = "You're welcome! I'm here to help with any medical billing questions you have. Feel free to ask about costs, insurance, or anything else related to your healthcare expenses.";
  } else if (msg.includes('cost') || msg.includes('price') || msg.includes('amount') || msg.includes('expensive')) {
    reply = "Medical costs can vary widely depending on the procedure, location, and insurance. For example, an MRI might cost $500-$3,000, while surgery could range from $1,000-$50,000+. For accurate pricing, please check with your healthcare provider or use our prediction tool.";
  } else if (msg.includes('insurance') || msg.includes('coverage') || msg.includes('covered')) {
    reply = "Insurance coverage depends on your plan. Typically, you pay deductibles, co-pays, and co-insurance. Most plans cover 70-90% of costs after meeting your deductible. Contact your insurer for exact coverage details.";
  } else if (msg.includes('bill') || msg.includes('statement') || msg.includes('charges')) {
    reply = "Medical bills usually include: facility fees, physician fees, medication costs, and ancillary services. Always review your Explanation of Benefits (EOB) to understand what was charged vs. what insurance paid.";
  } else if (msg.includes('predict') || msg.includes('estimate') || msg.includes('calculator')) {
    reply = "Our prediction tool uses historical data to estimate costs based on hospital, treatment type, and location. It's a helpful starting point, but actual costs may vary. Try it out in the Predict section!";
  } else if (msg.includes('upload') || msg.includes('file') || msg.includes('document')) {
    reply = "You can upload your medical bills (JPG, PNG, PDF) for storage and analysis. This helps you keep track of all your healthcare expenses in one place. Go to the Upload section to get started.";
  } else if (msg.includes('help') || msg.includes('what') || msg.includes('how')) {
    reply = "I can help with: cost estimates, insurance questions, bill explanations, uploading documents, and general medical billing advice. What specific question do you have?";
  } else if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
    reply = "Hello! I'm your medical bill assistant. I can help you understand costs, insurance, bills, and manage your healthcare expenses. How can I assist you today?";
  }

  res.json({ reply });
});

app.post('/api/bills/predict', validateToken, (req, res) => {
  const { amount } = req.body;
  const predicted = amount ? Number(amount) * 1.1 : 1000;
  res.json({ prediction: { estimatedCost: predicted, confidence: 0.8 } });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Medical Bill Transparency Website running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});