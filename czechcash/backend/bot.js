require('dotenv').config();
const { Telegraf } = require('telegraf');
const db = require('./db');

const bot = new Telegraf(process.env.BOT_TOKEN);

// start command
bot.start((ctx) => {
  const telegram_id = ctx.from.id.toString();
  const username = ctx.from.username || ctx.from.first_name;
  const startPayload = ctx.startPayload;

  // Uživatel
  db.run(`INSERT OR IGNORE INTO users (telegram_id, username) VALUES (?, ?)`, [telegram_id, username]);

  // Referral bonus
  if (startPayload && startPayload.startsWith('ref_')) {
    const referrer_id = startPayload.replace('ref_', '');
    db.run(`INSERT INTO referrals (referrer_id, referred_id, bonus_czk) VALUES (?, ?, 400)`,
      [referrer_id, telegram_id]);
    db.run(`UPDATE users SET balance_czk = balance_czk + 400 WHERE telegram_id = ?`, [referrer_id]);
  }

  ctx.reply(`Ahoj ${username}, vítej v czechcash! Referral bonus byl aktivován.`);
});

// Command: balance
bot.command('balance', (ctx) => {
  const telegram_id = ctx.from.id.toString();
  db.get(`SELECT balance_czk FROM users WHERE telegram_id = ?`, [telegram_id], (err, row) => {
    if (row) ctx.reply(`Tvůj zůstatek: ${row.balance_czk} Czk`);
    else ctx.reply(`Uživatel nenalezen`);
  });
});

// Command: withdraw (formát: /withdraw 4000 IBAN)
bot.command('withdraw', (ctx) => {
  const telegram_id = ctx.from.id.toString();
  const text = ctx.message.text.split(' ');
  const amount = parseInt(text[1]);
  const iban = text[2];

  if (!amount || !iban) return ctx.reply('Použití: /withdraw <částka> <IBAN>');

  db.get(`SELECT balance_czk FROM users WHERE telegram_id = ?`, [telegram_id], (err, row) => {
    if (!row) return ctx.reply('Uživatel nenalezen');
    if (row.balance_czk < 4000) return ctx.reply('Minimální výběr je 4000 Czk');
    db.run(`INSERT INTO withdrawals (user_id, amount_czk, iban, status) VALUES (?, ?, ?, ?)`,
      [telegram_id, amount, iban, 'requested']);
    ctx.reply(`Žádost o výběr ${amount} Czk byla zaznamenána. CSV export připraven.`);
  });
});

bot.launch();
module.exports = bot;
