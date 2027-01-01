import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '50mb' }));

// Initialize Gemini AI SDK
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// In-memory database for MVP
interface User {
  email: string;
  passwordHash: string;
  balance: number;
  createdAt: string;
  history: Array<any>;
  ledger: Array<any>;
  purchases: Array<any>;
  wishes: Array<any>;
}

const users: Record<string, User> = {
  'user@example.com': {
    email: 'user@example.com',
    passwordHash: 'password123',
    balance: 50.00,
    createdAt: new Date().toISOString(),
    history: [],
    ledger: [
      { id: 'led_1', type: 'recharge_webhook', amount_inr: 50.0, notes: 'Initial promotional deposit', created_at: new Date().toISOString() }
    ],
    purchases: [],
    wishes: [
      { id: 'wish_demo_1', occasion: 'Birthday', language: 'English', recipient_name: 'Priya', relationship: 'Sister', is_advanced: 0, advanced_prompt: '', created_at: new Date().toISOString() }
    ]
  }
};

// Sessions store (in-memory token map)
const sessions: Record<string, string> = {}; // token -> email

// Admin credentials
const ADMIN_PASSWORD = 'adminpassword123';

// API Routes
app.post('/api/auth/signup', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }
  const cleanEmail = email.toLowerCase().trim();
  if (users[cleanEmail]) {
    return res.status(400).json({ error: 'User with this email already exists. Please log in.' });
  }

  users[cleanEmail] = {
    email: cleanEmail,
    passwordHash: password,
    balance: 25.00, // Initial promotional balance
    createdAt: new Date().toISOString(),
    history: [],
    ledger: [],
    purchases: [],
    wishes: []
  };

  const token = 'token_' + Math.random().toString(36).substring(2) + Date.now();
  sessions[token] = cleanEmail;

  res.json({
    success: true,
    token,
    customer: {
      id: cleanEmail,
      email: cleanEmail,
      name: (req.body.name || cleanEmail.split('@')[0]).trim(),
      balance: 25.00
    },
    user: {
      email: cleanEmail,
      balance: 25.00,
      history: []
    }
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const cleanEmail = email.toLowerCase().trim();
  const user = users[cleanEmail];

  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = 'token_' + Math.random().toString(36).substring(2) + Date.now();
  sessions[token] = cleanEmail;

  res.json({
    success: true,
    token,
    customer: {
      id: cleanEmail,
      email: cleanEmail,
      name: cleanEmail.split('@')[0],
      balance: Number(user.balance ?? 0)
    },
    user: {
      email: cleanEmail,
      balance: Number(user.balance ?? 0),
      history: user.history
    }
  });
});

app.post('/api/auth/admin-login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    const adminToken = 'admin_token_' + Date.now();
    return res.json({ success: true, token: adminToken });
  }
  res.status(401).json({ error: 'Invalid admin password.' });
});

app.get('/api/user/profile', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  const email = sessions[token];
  const user = users[email];
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({
    email: user.email,
    balance: user.balance,
    createdAt: user.createdAt,
    history: user.history
  });
});

app.get('/api/wallet', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  const email = sessions[token];
  const user = users[email];
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  res.json({
    success: true,
    customer: { id: email, email: user.email, name: user.email, balance: user.balance },
    ledger: user.ledger || [],
    purchases: user.purchases || [],
    wishes: user.wishes || []
  });
});

app.post('/api/wishes/delete', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  const email = sessions[token];
  const user = users[email];
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const { wishId } = req.body;
  if (!wishId) {
    return res.status(400).json({ error: 'Wish ID is required.' });
  }

  const hasPurchase = (user.purchases || []).some((p: any) => p.wish_id === wishId);
  if (hasPurchase) {
    return res.status(400).json({
      error: 'Cannot delete this saved design because it has completed purchases associated with it. Your purchased greetings remain safely accessible in My Purchases.'
    });
  }

  user.wishes = (user.wishes || []).filter((w: any) => w.id !== wishId);
  res.json({ success: true, message: 'Saved design deleted successfully.' });
});

app.post('/api/wishes/update', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  const email = sessions[token];
  const user = users[email];
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const { wishId, occasion, language, recipientName, relationship, advancedPrompt } = req.body;
  if (!wishId) {
    return res.status(400).json({ error: 'Wish ID is required.' });
  }

  const wish = (user.wishes || []).find((w: any) => w.id === wishId);
  if (!wish) {
    return res.status(403).json({ error: 'Saved design not found or unauthorized access.' });
  }

  wish.occasion = occasion || wish.occasion;
  wish.language = language || wish.language;
  wish.recipient_name = recipientName || wish.recipient_name;
  wish.relationship = relationship || wish.relationship;
  wish.advanced_prompt = advancedPrompt !== undefined ? advancedPrompt : wish.advanced_prompt;

  res.json({ success: true, message: 'Saved design updated successfully.' });
});

app.post('/api/user/topup', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  const email = sessions[token];
  const { amount } = req.body;
  const addAmount = parseFloat(amount);
  if (isNaN(addAmount) || addAmount <= 0) {
    return res.status(400).json({ error: 'Invalid top-up amount.' });
  }

  users[email].balance += addAmount;
  res.json({ success: true, balance: users[email].balance });
});

app.post('/api/generate-wishes', async (req, res) => {
  try {
    const {
      occasion,
      recipientName,
      relationship,
      language,
      tone,
      messageLength,
      personalNote,
      showCake,
      cakeCut,
      peopleCount,
      country
    } = req.body;

    if (!recipientName || !occasion) {
      return res.status(400).json({ error: 'Recipient name and occasion are required.' });
    }

    const prompt = `You are an expert greeting card writer and AI wishing assistant.
Generate exactly 4 distinct, personalized greeting message options for a greeting card.
Occasion: ${occasion}
Recipient Name: ${recipientName}
Relationship: ${relationship || 'Friend/Family'}
Language: ${language || 'English'}
Tone: ${tone || 'Warm & Heartfelt'}
Message Length: ${messageLength || 'Medium'}
Personal Note / Memory: ${personalNote || 'None'}
Show Cake: ${showCake ? 'Yes' : 'No'}
Cake Cutting: ${cakeCut ? 'Yes, cutting the cake' : 'No, just celebrating'}
Number of people in celebration: ${peopleCount || 1}
Country / Cultural Context: ${country || 'Global'}

Return your response strictly as a JSON array of 4 objects, with NO markdown code formatting or backticks around the JSON (just raw JSON array):
[
  {
    "id": "1",
    "styleName": "Classic & Heartfelt",
    "tagline": "Warm and deeply touching",
    "message": "...",
    "cardTitle": "...",
    "suggestedBgTheme": "sunset-warm"
  },
  {
    "id": "2",
    "styleName": "Joyful & Festive",
    "tagline": "Bright and celebratory",
    "message": "...",
    "cardTitle": "...",
    "suggestedBgTheme": "festive-gold"
  },
  {
    "id": "3",
    "styleName": "Short & Sweet",
    "tagline": "Concise and memorable",
    "message": "...",
    "cardTitle": "...",
    "suggestedBgTheme": "nature-serene"
  },
  {
    "id": "4",
    "styleName": "Professional & Polite",
    "tagline": "Respectful and elegant",
    "message": "...",
    "cardTitle": "...",
    "suggestedBgTheme": "executive-blue"
  }
]
Make sure all messages are tailored in the requested language (${language || 'English'}) and tone (${tone}).`;

    let responseText = '';
    if (apiKey) {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      responseText = response.text || '';
    } else {
      // Fallback mock generation if API key is not present
      responseText = JSON.stringify([
        {
          id: '1',
          styleName: 'Classic & Heartfelt',
          tagline: 'Warm and deeply touching',
          message: `Dearest ${recipientName}, wishing you a truly wonderful ${occasion}! May this special day bring immense joy, beautiful memories, and boundless happiness to your life.`,
          cardTitle: `${occasion} Blessings for ${recipientName}`,
          suggestedBgTheme: 'sunset-warm'
        },
        {
          id: '2',
          styleName: 'Joyful & Festive',
          tagline: 'Bright and celebratory',
          message: `Happy ${occasion}, ${recipientName}! Celebrating you today and always. May your year ahead shine bright with success and wonderful celebrations!`,
          cardTitle: `Joyful ${occasion} Celebration`,
          suggestedBgTheme: 'festive-gold'
        },
        {
          id: '3',
          styleName: 'Short & Sweet',
          tagline: 'Concise and memorable',
          message: `Wishing a fantastic ${occasion} to ${recipientName}! Have an amazing day filled with love and laughter.`,
          cardTitle: `Happy ${occasion}!`,
          suggestedBgTheme: 'nature-serene'
        },
        {
          id: '4',
          styleName: 'Professional & Polite',
          tagline: 'Respectful and elegant',
          message: `Warmest greetings on the occasion of ${occasion}, ${recipientName}. Wishing you continued health, prosperity, and success in all your endeavors.`,
          cardTitle: `Professional Greetings - ${occasion}`,
          suggestedBgTheme: 'executive-blue'
        }
      ]);
    }

    // Clean up markdown code blocks if any
    let cleanedJson = responseText.trim();
    if (cleanedJson.startsWith('```json')) {
      cleanedJson = cleanedJson.replace(/^```json/, '').replace(/```$/, '').trim();
    } else if (cleanedJson.startsWith('```')) {
      cleanedJson = cleanedJson.replace(/^```/, '').replace(/```$/, '').trim();
    }

    const options = JSON.parse(cleanedJson);
    res.json({ success: true, options });
  } catch (err: any) {
    console.error('Error generating wishes:', err);
    // Fallback response if parse fails or error occurs
    const recipient = req.body.recipientName || 'Friend';
    const occasion = req.body.occasion || 'Occasion';
    res.json({
      success: true,
      options: [
        {
          id: '1',
          styleName: 'Warm & Heartfelt',
          tagline: 'Thoughtful and personal',
          message: `Wishing you a wonderful ${occasion}, ${recipient}! May your day be filled with love and happiness.`,
          cardTitle: `Happy ${occasion} ${recipient}`,
          suggestedBgTheme: 'sunset-warm'
        },
        {
          id: '2',
          styleName: 'Joyful Celebration',
          tagline: 'Bright and cheerful',
          message: `Happy ${occasion}, ${recipient}! Cheers to wonderful moments and great celebrations together!`,
          cardTitle: `Celebrating ${recipient}`,
          suggestedBgTheme: 'festive-gold'
        },
        {
          id: '3',
          styleName: 'Short & Sweet',
          tagline: 'Direct and warm',
          message: `Warmest ${occasion} wishes to ${recipient}! Have a fantastic day!`,
          cardTitle: `${occasion} Greetings`,
          suggestedBgTheme: 'nature-serene'
        },
        {
          id: '4',
          styleName: 'Elegant & Polite',
          tagline: 'Professional and courteous',
          message: `Extending our warmest regards on ${occasion} to ${recipient}. Wishing you continued success and joy.`,
          cardTitle: `Best Wishes - ${occasion}`,
          suggestedBgTheme: 'executive-blue'
        }
      ]
    });
  }
});

app.post('/api/download-wish', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !sessions[token]) {
    return res.status(401).json({ error: 'Unauthorized. Please login to download.' });
  }

  const email = sessions[token];
  const user = users[email];
  const DOWNLOAD_FEE = 2.00; // $2.00 per download

  if (user.balance < DOWNLOAD_FEE) {
    return res.status(400).json({
      error: `Insufficient balance ($${user.balance.toFixed(2)}). Please top up at least $${(DOWNLOAD_FEE - user.balance).toFixed(2)} to download.`
    });
  }

  user.balance -= DOWNLOAD_FEE;
  const { wishItem } = req.body;

  const historyEntry = {
    id: 'hist_' + Date.now(),
    date: new Date().toISOString(),
    occasion: wishItem?.occasion || 'General Wish',
    recipientName: wishItem?.recipientName || 'Recipient',
    relationship: wishItem?.relationship || 'Friend',
    language: wishItem?.language || 'English',
    tone: wishItem?.tone || 'Warm',
    message: wishItem?.message || '',
    cardTitle: wishItem?.cardTitle || 'AI Greeting Card'
  };

  user.history.unshift(historyEntry);

  res.json({
    success: true,
    newBalance: user.balance,
    downloadUrl: '#',
    historyEntry
  });
});

app.get('/api/admin/data', (req, res) => {
  const usersSummary = Object.values(users).map(u => ({
    email: u.email,
    balance: u.balance,
    createdAt: u.createdAt,
    generationsCount: u.history.length
  }));

  res.json({
    totalUsers: Object.keys(users).length,
    totalGenerations: Object.values(users).reduce((acc, u) => acc + u.history.length, 0),
    users: usersSummary
  });
});

// Setup Vite middleware in development or serve static in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    app.use(express.static(path.resolve(__dirname, 'public')));
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`My Warm Wishes running on port ${port}`);
  });
}

startServer();
