const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Kits
app.get('/kits', async (req, res) => {
  res.json([{ id: '1', title: 'Test Kit', price: 100 }]);
});

app.post('/kits', async (req, res) => {
  res.json({ id: '1', ...req.body });
});

// Rentals
app.get('/rentals', async (req, res) => {
  res.json([]);
});

app.post('/rentals', async (req, res) => {
  res.json({ id: '1', ...req.body });
});

// Users
app.get('/users', async (req, res) => {
  res.json([]);
});

app.post('/users', async (req, res) => {
  res.json({ id: '1', ...req.body });
});

// Partners
app.get('/partners', async (req, res) => {
  res.json([]);
});

app.post('/partners', async (req, res) => {
  res.json({ id: '1', ...req.body });
});

// Settings
app.get('/settings/rental', async (req, res) => {
  res.json({ chargeOnWeekends: true, holidays: [] });
});

app.put('/settings/rental', async (req, res) => {
  res.json(req.body);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});