require('dotenv').config();
const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Подключение к базе данных PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('[DB] Error connecting to PostgreSQL:', err.message);
  } else {
    console.log('[DB] Successfully connected to PostgreSQL database!');
    release();
  }
});

// Подключение маршрутов API
require('./jersey_routes')(app, pool);

// Главная страница отдаёт Mini App
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[SERVER] Basketball Jersey backend running on port ${PORT}`);
});
