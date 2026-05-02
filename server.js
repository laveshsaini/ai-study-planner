import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from "@google/generative-ai";
import User from './models/User.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/aistudyplanner';

// ============================================================
// 🔑 API KEYS
// ============================================================
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''; 
// ============================================================

// Connect to Database
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

app.use(cors({ origin: '*' }));
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  const openaiReady = OPENAI_API_KEY !== '';
  const geminiReady = GEMINI_API_KEY !== '';
  
  res.json({ 
    status: 'ok', 
    providers: {
      openai: openaiReady,
      gemini: geminiReady
    }
  });
});

// OpenAI AI proxy endpoint
app.post('/api/ai', async (req, res) => {
  const { prompt, stream = true, model = 'gpt-4o-mini', apiKey } = req.body;
  const activeKey = apiKey || OPENAI_API_KEY;
  
  if (!activeKey) {
    console.error('❌ OpenAI Error: No API key provided');
    return res.status(503).json({ error: 'OpenAI key not configured. Please enter it in the app settings.' });
  }

  try {
    console.log(`🚀 Sending request to OpenAI (${model})...`);
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${activeKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        stream
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ OpenAI API Error:', errorData.error?.message);
      return res.status(response.status).json({ error: errorData.error?.message || 'OpenAI API Error' });
    }

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      response.body.pipe(res);
    } else {
      const data = await response.json();
      res.json({ content: data.choices[0].message.content });
    }
  } catch (err) {
    console.error('❌ Server Error:', err.message);
    res.status(500).json({ error: `Server error: ${err.message}` });
  }
});

// Gemini AI endpoint
app.post('/api/gemini', async (req, res) => {
  const { prompt, stream = true, apiKey } = req.body;
  const activeKey = apiKey || GEMINI_API_KEY;

  if (!activeKey) {
    console.error('❌ Gemini Error: No API key provided');
    return res.status(401).json({ error: 'Gemini API key is required. Please enter it in the app settings.' });
  }

  try {
    console.log('🚀 Sending request to Gemini...');
    const genAI = new GoogleGenerativeAI(activeKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const result = await model.generateContentStream(prompt);
      
      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chunkText } }] })}\n\n`);
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      res.json({ content: response.text() });
    }
  } catch (err) {
    console.error('❌ Gemini Error:', err.message);
    res.status(500).json({ error: `Gemini error: ${err.message}` });
  }
});

// ==========================================
// 🔐 AUTHENTICATION ENDPOINTS
// ==========================================

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '90d'
  });
};

// SIGNUP
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const newUser = await User.create({ name, email, password });
    const token = signToken(newUser._id);

    res.status(201).json({
      status: 'success',
      token,
      user: { id: newUser._id, name: newUser.name, email: newUser.email }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }

    const token = signToken(user._id);
    res.status(200).json({
      status: 'success',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET CURRENT USER (Protected)
app.get('/api/auth/me', async (req, res) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ error: 'Not logged in' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }

    res.status(200).json({
      status: 'success',
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`📡 AI Proxy Server running at: http://0.0.0.0:${PORT}`);
  console.log(`🔗 Local Access: http://127.0.0.1:${PORT}`);
});
