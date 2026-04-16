const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;
const LOGS_FILE = 'logs.json';

// Middleware
app.use(cors({ 
  origin: '*',
  credentials: true,
  allowedHeaders: ['Content-Type', 'X-Forwarded-For', 'X-Real-IP']
})); // Prod ready
app.use(bodyParser.json());
app.use(express.static('public'));

// Load logs
async function loadLogs() {
  try {
    const data = await fs.readFile(LOGS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

// Save logs
async function saveLogs(logs) {
  await fs.writeFile(LOGS_FILE, JSON.stringify(logs, null, 2));
}

// POST /log - Capture user data
app.post('/log', async (req, res) => {
  try {
    const clientIP = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.ip || req.connection.remoteAddress || 'unknown';
    
    const log = {
      ip: clientIP,
      ...req.body,
      device: req.headers['user-agent'],
      timestamp: new Date().toISOString()
    };
    const logs = await loadLogs();
    logs.push(log);
    await saveLogs(logs);
    console.log('LOG SAVED:', log);
    res.json({ success: true });
  } catch (err) {
    console.error('Log error:', err);
    res.status(500).json({ error: 'Log failed' });
  }
});

// GET /logs - For admin
app.get('/logs', async (req, res) => {
  try {
    const logs = await loadLogs();
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Logs fetch failed' });
  }
});

// POST /check-admin - Simple flag (in prod, use sessions/JWT)
app.post('/check-admin', (req, res) => {
  const { search } = req.body;
  if (search === 'H4.AKSES') {
    res.json({ admin: true });
    return;
  }
  res.json({ admin: false });
});

app.listen(PORT, () => {
  console.log(`H4 Server running at http://localhost:${PORT}`);
});

