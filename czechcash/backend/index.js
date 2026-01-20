require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bot = require('./bot');
const db = require('./db');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// endpoint pro CSV export výběrů
app.get('/export-withdrawals', (req, res) => {
  db.all(`SELECT * FROM withdrawals`, [], (err, rows) => {
    if (err) return res.status(500).send(err);
    const csv = [
      ['user_id','amount_czk','iban','status','requested_at','processed_at'],
      ...rows.map(r => [r.user_id,r.amount_czk,r.iban,r.status,r.requested_at,r.processed_at])
    ].map(e => e.join(',')).join('\n');
    res.header('Content-Type','text/csv');
    res.attachment('withdrawals.csv');
    res.send(csv);
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`CzechCash backend běží na portu ${PORT}`));
