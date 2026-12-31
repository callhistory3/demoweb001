const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const { seedDatabase } = require('./seed');
const storeRoutes = require('./routes/store');
const adminRoutes = require('./routes/admin');

// Ensure schema is seeded on first run
seedDatabase(false);

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Uploaded images
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// API routes
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/store', storeRoutes);
app.use('/api/admin', adminRoutes);

// Serve production Vite build when available
const distDir = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'API endpoint not found' });
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ShopBazaar API & Storefront server running at http://localhost:${PORT}`);
});
