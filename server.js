require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const createApiRouter = require('./src/routes/apiRoutes');
const menuStore = require('./src/services/menuStore');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] }
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Static assets with immediate revalidation for crisp updates
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1d',
  setHeaders: (res, filePath) => {
    if (/\.(html|js|css)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    }
  }
}));

app.use(createApiRouter(io));

// Socket.IO room subscriptions per merchant for real-time KDS, Stock & Order Tracker sync
io.on('connection', (socket) => {
  socket.on('merchant:subscribe', ({ slug }) => {
    if (!slug) return;
    socket.join(`merchant:${String(slug).toLowerCase()}`);
  });
});

// Standalone customer & member ordering page (/m/:slug)
app.get(['/m/:slug', '/order/:slug'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'order.html'));
});

// Admin Hub SPA routes: /, /master, /merchant/:slug?
app.get(['/', '/master', '/merchant', '/merchant/:slug'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`[Kopitiam Menu Hub] Running on http://${HOST}:${PORT}`);
  });
}

module.exports = { app, server, io, menuStore };
