// Runs on GitHub Actions every ~5 min: checks BTC 1-minute highs/lows against alerts.json and pushes via ntfy.
import fs from 'node:fs';
const topic = process.env.NTFY_TOPIC;
if (!topic) { console.log('NTFY_TOPIC secret is missing'); process.exit(1); }
const st = JSON.parse(fs.readFileSync('alerts.json', 'utf8'));
st.alerts = st.alerts || [];
async function candles() {
  try {
    const r = await fetch('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=120');
    if (r.ok) { const j = await r.json(); if (Array.isArray(j) && j.length) return { src: 'Binance', c: j.map(k => ({ t: +k[0], h: +k[2], l: +k[3], c: +k[4] })) }; }
  } catch (e) { }
  const r = await fetch('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=60', { headers: { 'User-Agent': 'btc-chart-alerts' } });
  const j = await r.json();
  return { src: 'Coinbase', c: j.map(k => ({ t: k[0] * 1000, l: +k[1], h: +k[2], c: +k[4] })).sort((a, b) => a.t - b.t).slice(-120) };
}
const fmt = p => '$' + Math.round(p).toLocaleString('en-US');
async function push(title, msg) {
  const r = await fetch('https://ntfy.sh/' + encodeURIComponent(topic), { method: 'POST', body: msg, headers: { Title: title, Priority: 'high', Tags: 'bell' } });
  console.log('push', r.status);
}
const { src, c: C } = await candles();
const last = C[C.length - 1].c;
let changed = false;
for (const a of st.alerts) {
  if (a.done) continue;
  if (!a.side) { a.side = last < a.price ? 'up' : 'down'; a.armed = true; changed = true; }
  if (!a.armed) {
    if (a.mode === 'every' && Math.abs(last - a.price) / a.price > 0.004) { a.armed = true; a.side = last < a.price ? 'up' : 'down'; a.since = Date.now(); changed = true; }
    continue;
  }
  const since = a.since || Date.parse(a.created) || 0;
  const hit = C.find(k => k.t >= since - 30000 && (a.side === 'up' ? k.h >= a.price : k.l <= a.price));
  if (hit) {
    await push('BTC price alert', `BTC ${a.side === 'up' ? 'rose to' : 'fell to'} ${fmt(a.price)} - now ${fmt(last)} (${src})`);
    a.armed = false; a.fired = (a.fired || 0) + 1; a.lastFired = new Date().toISOString(); a.since = Date.now();
    if (a.mode !== 'every') a.done = true;
    changed = true;
  }
}
st.lastCheck = new Date().toISOString(); st.lastPrice = last;
if (changed) { fs.writeFileSync('alerts.json', JSON.stringify(st, null, 1)); fs.writeFileSync('.changed', '1'); }
console.log(src, 'price', last, 'alerts', st.alerts.length, 'changed', changed);
