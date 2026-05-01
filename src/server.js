const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const PROPS_FILE = process.env.PROPS_FILE || './sportdata.properties';
const SPORTDATA_BASE = process.env.SPORTDATA_BASE || 'http://192.168.10.254:8080';

// Simpan base URL agar bisa diakses dari routes
app.set('sportdataBase', SPORTDATA_BASE);

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ─── Props Parser ──────────────────────────────────────────────────────────────
let cachedProps = {};
let lastUpdated = null;

function parsePropsFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.warn(`[WARN] Props file not found: ${filePath}`);
      return {};
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const props = {};

    content.split('\n').forEach(line => {
      line = line.trim();
      if (!line || line.startsWith('#')) return;

      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) return;

      const key = line.substring(0, eqIdx).trim();
      const value = line.substring(eqIdx + 1).trim();

      // Auto-cast booleans & numbers
      if (value === 'true') props[key] = true;
      else if (value === 'false') props[key] = false;
      else if (!isNaN(value) && value !== '') props[key] = Number(value);
      else props[key] = value;
    });

    return props;
  } catch (err) {
    console.error('[ERROR] parsePropsFile:', err.message);
    return {};
  }
}

function reloadProps() {
  cachedProps = parsePropsFile(PROPS_FILE);
  lastUpdated = new Date().toISOString();
  console.log(`[INFO] Props reloaded at ${lastUpdated} — ${Object.keys(cachedProps).length} keys`);
}

// Initial load
reloadProps();

// Watch for file changes
if (fs.existsSync(PROPS_FILE)) {
  chokidar.watch(PROPS_FILE, { persistent: true }).on('change', () => {
    console.log('[INFO] Props file changed, reloading...');
    reloadProps();
  });
}

// ─── SSE (Server-Sent Events) broadcast ───────────────────────────────────────
const sseClients = new Set();

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(res => res.write(payload));
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /api/props — semua props
app.get('/api/props', (req, res) => {
  res.json({
    success: true,
    lastUpdated,
    count: Object.keys(cachedProps).length,
    data: cachedProps
  });
});

// GET /api/props/:key — ambil satu prop
app.get('/api/props/:key', (req, res) => {
  const { key } = req.params;
  if (!(key in cachedProps)) {
    return res.status(404).json({ success: false, message: `Key '${key}' not found` });
  }
  res.json({ success: true, key, value: cachedProps[key] });
});

// GET /api/props/group/:prefix — props dengan prefix tertentu
app.get('/api/props/group/:prefix', (req, res) => {
  const { prefix } = req.params;
  const filtered = Object.fromEntries(
    Object.entries(cachedProps).filter(([k]) => k.toLowerCase().startsWith(prefix.toLowerCase()))
  );
  res.json({
    success: true,
    prefix,
    count: Object.keys(filtered).length,
    data: filtered
  });
});

// GET /api/event — info event/turnamen dari props
app.get('/api/event', (req, res) => {
  const event = {
    organizer: cachedProps['organizername'] || null,
    sport: getSportName(cachedProps['sport']),
    sportId: cachedProps['sport'],
    language: cachedProps['language'],
    tatamis: cachedProps['settatamilist'] ? cachedProps['settatamilist'].split(',') : [],
    matchTime: cachedProps['matchtime'],
    ppType: cachedProps['pptype'],
    server: cachedProps['server'],
    jettyPort: cachedProps['jettyport'],
    database: cachedProps['database'],
    dbName: cachedProps['dbname'],
    encoding: cachedProps['encoding'],
    lastUpdated
  };
  res.json({ success: true, data: event });
});

// GET /api/tatami — info tatami
app.get('/api/tatami', (req, res) => {
  const tatamis = cachedProps['settatamilist']
    ? cachedProps['settatamilist'].split(',').map((name, idx) => ({
        id: idx + 1,
        name: name.trim(),
        active: true
      }))
    : [];
  res.json({ success: true, count: tatamis.length, data: tatamis });
});

// GET /api/countries — daftar negara peserta
app.get('/api/countries', (req, res) => {
  const raw = cachedProps['ppcountries'] || '';
  const codes = cachedProps['ppcountrycodes'] ? cachedProps['ppcountrycodes'].split(';') : [];
  const names = raw.split(';').map(c => c.trim()).filter(Boolean);

  const countries = names.map((name, i) => ({
    code: codes[i] || null,
    name
  }));

  res.json({ success: true, count: countries.length, data: countries });
});

// GET /api/scoring — konfigurasi scoring/poin
app.get('/api/scoring', (req, res) => {
  const scoring = {
    ppType: cachedProps['pptype'],
    matchTime: cachedProps['matchtime'],
    numberOfRounds: cachedProps['ppnumberofrounds'],
    pointSystemDivideByTen: cachedProps['setpointsystemdividebyten'],
    pointSystemAddScores: cachedProps['setpointsystemaddscores'],
    winnerPointOption: cachedProps['winnerpointoption'],
    breakTime: getBreakTime(cachedProps),
    referees: cachedProps['ppitfreferees'],
    directPoints: cachedProps['ppboxingenabledirectpoints'] || cachedProps['ppitfenabledirectpoints'],
    drawDecisionMode: cachedProps['ppwakodrawdecisionmode'] || cachedProps['ppitfdrawdecisionmode'],
    injuryTime: cachedProps['ppitfinjurytime'],
    goldenScoreTime: cachedProps['ppjudogoldenscoretime'] || cachedProps['ppkurashgoldenscoretime']
  };
  res.json({ success: true, data: scoring });
});

// GET /api/display — konfigurasi tampilan monitor/display
app.get('/api/display', (req, res) => {
  const display = {
    monitorName: cachedProps['monitorname'],
    monitorFontSize: cachedProps['monitorfontsize'],
    fontSizeNames: cachedProps['fontsizenames'],
    showWinnerScreen: cachedProps['setshowwinnerscreen'],
    winnerScreenDisplayTime: cachedProps['setshowwinnerscreendisplaytime'],
    winnerScreenFontSize: cachedProps['setwinnerscreenfontsize'],
    showFightFontSize: cachedProps['showfightfontsize'],
    background: cachedProps['ppbackground'],
    showFlags: cachedProps['setawardceremonyshowflags'],
    hideCountry: cachedProps['resutlshidecountry'],
    hideClub: cachedProps['hideclubonviews'],
    showCompNumbers: cachedProps['showcompnumbers'],
    awardCeremonyFontSize: cachedProps['awardceremonyfontsize']
  };
  res.json({ success: true, data: display });
});

// POST /api/props — update/inject props dari luar
app.post('/api/props', (req, res) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ success: false, message: 'Body harus berupa JSON object' });
  }

  Object.assign(cachedProps, updates);
  lastUpdated = new Date().toISOString();

  // Broadcast ke SSE clients
  broadcast('props_updated', { keys: Object.keys(updates), timestamp: lastUpdated });

  res.json({
    success: true,
    message: `${Object.keys(updates).length} props diperbarui`,
    updated: Object.keys(updates),
    lastUpdated
  });
});

// POST /api/props/reload — paksa reload dari file
app.post('/api/props/reload', (req, res) => {
  reloadProps();
  broadcast('props_reloaded', { timestamp: lastUpdated });
  res.json({ success: true, message: 'Props berhasil di-reload', lastUpdated, count: Object.keys(cachedProps).length });
});

// GET /api/stream — SSE live updates
app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  // Kirim state awal
  res.write(`event: connected\ndata: ${JSON.stringify({ timestamp: new Date().toISOString(), totalProps: Object.keys(cachedProps).length })}\n\n`);

  // Heartbeat setiap 30 detik
  const heartbeat = setInterval(() => {
    res.write(`event: heartbeat\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
  }, 30000);

  sseClients.add(res);
  console.log(`[SSE] Client connected. Total: ${sseClients.size}`);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
    console.log(`[SSE] Client disconnected. Total: ${sseClients.size}`);
  });
});

// GET /api/health — health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    lastUpdated,
    propsCount: Object.keys(cachedProps).length,
    sseClients: sseClients.size,
    propsFile: PROPS_FILE,
    timestamp: new Date().toISOString()
  });
});

// ─── Draw Routes ──────────────────────────────────────────────────────────────
const drawRouter = require('./routes/draw');
app.use('/api/draw', drawRouter);

// ─── Sportdata proxy info ─────────────────────────────────────────────────────
app.get('/api/sportdata/info', (req, res) => {
  res.json({
    success: true,
    sportdataBase: SPORTDATA_BASE,
    drawEndpoint: `${SPORTDATA_BASE}/set/info_drawrecord_xml_json`,
    validCatids: drawRouter.VALID_CATIDS,
    totalCategories: drawRouter.VALID_CATIDS.length
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getSportName(id) {
  const sports = { 1: 'Judo', 2: 'Karate (WKF)', 3: 'Taekwondo (ITF)', 4: 'Karate (WKF/PPS)', 5: 'Boxing', 6: 'Kurash', 7: 'BJJ' };
  return sports[id] || `Sport #${id}`;
}

function getBreakTime(p) {
  return p['ppboxingbreaktime'] || p['ppwakobreaktime'] || p['ppitfbreaktime'] || p['ppfilabreaktime'] || p['ppbjjbreaktime'] || null;
}

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════╗`);
  console.log(`║   Sportdata Public API — running         ║`);
  console.log(`║   http://localhost:${PORT}                  ║`);
  console.log(`╚══════════════════════════════════════════╝\n`);
  console.log(`Props file : ${PROPS_FILE}`);
  console.log(`Props loaded: ${Object.keys(cachedProps).length} keys\n`);
});

module.exports = app;