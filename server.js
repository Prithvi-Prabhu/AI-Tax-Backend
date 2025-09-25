const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { spawn } = require('child_process');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware setup to enable CORS and parse JSON data
app.use(cors());
app.use(express.json());

// MongoDB Connection
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
  console.error("MongooseError: The MONGO_URI environment variable is not defined.");
  process.exit(1); // Exit the process with an error code
}

mongoose.connect(mongoURI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

// Defining Mongoose Schemas and Models
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

const taxDataSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assessmentYear: String,
  incomeSource: String,
  totalIncome: Number,
  deductions: Number,
  createdAt: { type: Date, default: Date.now }
});
const TaxData = mongoose.model('TaxData', taxDataSchema);

// JWT Middleware for protected routes
const authMiddleware = (req, res, next) => {
  const token = req.header('x-auth-token');
  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (e) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};

// User Authentication Routes
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    user = new User({ name, email, password: hashedPassword });
    await user.save();
    
    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5h' });
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    
    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5h' });
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Tax Filing Routes (Protected)
const upload = multer({ dest: 'uploads/' });

app.post('/api/tax/upload', authMiddleware, upload.single('incomeDocument'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }
  
  try {
    const pythonProcess = spawn('python', ['tax_parser.py', req.file.path]);
    let dataFromPython = '';
    pythonProcess.stdout.on('data', (data) => {
      dataFromPython += data.toString();
    });
    pythonProcess.stderr.on('data', (data) => {
      console.error(`Python Error: ${data}`);
    });
    pythonProcess.on('close', async (code) => {
      if (code !== 0) {
        fs.unlink(req.file.path, () => {});
        return res.status(500).json({ error: 'AI processing failed.' });
      }
      
      const parsedData = JSON.parse(dataFromPython);
      fs.unlink(req.file.path, () => {});
      res.json({ message: 'File processed successfully!', ...parsedData });
    });
  } catch (error) {
    console.error(error);
    fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: 'Server error during file processing.' });
  }
});

app.post('/api/tax/submit', authMiddleware, async (req, res) => {
  const { assessmentYear, incomeSource, totalIncome, deductions } = req.body;
  try {
    const newTaxData = new TaxData({
      userId: req.user.id,
      assessmentYear,
      incomeSource,
      totalIncome,
      deductions
    });
    await newTaxData.save();
    res.status(201).json({ message: 'ITR filed successfully!' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// AI Chatbot Route (Protected)
app.post('/api/ai/chat', authMiddleware, async (req, res) => {
  const { message } = req.body;
  const systemPrompt = `Act as a helpful tax assistant for gig workers in India. Provide concise, clear, and accurate answers based on Indian tax laws.`;
  const apiKey = "";
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

  try {
    const payload = {
      contents: [{ parts: [{ text: message }] }],
      tools: [{ "google_search": {} }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
    };

    const fetchResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await fetchResponse.json();
    const generatedText = result.candidates?.[0]?.content?.parts?.[0]?.text || "I am unable to process that request at this time. Please try again.";
    
    res.json({ response: generatedText });

  } catch (error) {
    console.error('Error calling Gemini API:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));