import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDemoDiaryData } from './demoData.js';
import { fetchPetersburgDiary, loginPetersburgEdu } from './petersburgAdapter.js';
import {
  cancelBrowserAuth,
  getBrowserAuthStatus,
  hasLocalBrowser,
  startBrowserAuth,
} from './browserAuth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, '.data');
const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '2mb' }));

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = v;
    }
  }
  return out;
}

function getOrCreateSid(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  let sid = cookies.spb_sid;
  if (!sid || !/^[a-zA-Z0-9-]{8,64}$/.test(sid)) {
    sid = crypto.randomUUID();
    res.setHeader(
      'Set-Cookie',
      `spb_sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
  }
  return sid;
}

function defaultState() {
  return {
    mode: 'demo',
    session: null,
    selectedChildId: null,
    completedHomeworkIds: ['hw-3'],
    mealLimit: 350,
    readNotificationIds: ['n-3', 'n-4'],
  };
}

function stateFileFor(sid) {
  return path.join(SESSIONS_DIR, `${sid}.json`);
}

function readState(sid) {
  try {
    const file = stateFileFor(sid);
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
    // Migrate legacy single-user state if present on first visit
    const legacy = path.join(DATA_DIR, 'user-state.json');
    if (fs.existsSync(legacy)) {
      return JSON.parse(fs.readFileSync(legacy, 'utf8'));
    }
  } catch {
    // Ignore corrupted state
  }
  return defaultState();
}

function writeState(sid, nextState) {
  if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
  }
  fs.writeFileSync(stateFileFor(sid), JSON.stringify(nextState, null, 2), 'utf8');
}

app.get('/api/health', (req, res) => {
  const sid = getOrCreateSid(req, res);
  const state = readState(sid);
  res.json({
    ok: true,
    mode: state.mode,
    canBrowserLogin: hasLocalBrowser(),
    trackers: 0,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/auth/demo', async (req, res) => {
  await cancelBrowserAuth();
  const sid = getOrCreateSid(req, res);
  const state = readState(sid);
  state.mode = 'demo';
  state.session = null;
  state.selectedChildId = null;
  writeState(sid, state);
  res.json({ ok: true, mode: 'demo' });
});

app.post('/api/auth/browser-login', async (req, res) => {
  const sid = getOrCreateSid(req, res);
  try {
    const status = await startBrowserAuth({
      onSessionCaptured: async (session) => {
        try {
          const diary = await fetchPetersburgDiary(session, createDemoDiaryData, null);
          const state = readState(sid);
          state.mode = 'petersburgedu';
          state.session = session;
          state.selectedChildId = diary.student?.id || null;
          writeState(sid, state);
          return true;
        } catch {
          return false;
        }
      },
    });
    res.json({ ok: true, ...status });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Не удалось открыть окно входа Госуслуг',
    });
  }
});

app.get('/api/auth/browser-status', (_req, res) => {
  res.json({ ok: true, ...getBrowserAuthStatus() });
});

app.post('/api/auth/browser-cancel', async (_req, res) => {
  await cancelBrowserAuth();
  res.json({ ok: true });
});

app.post('/api/auth/login', async (req, res) => {
  const sid = getOrCreateSid(req, res);
  const { login, password, token, cookie, mode } = req.body || {};

  if (mode === 'demo') {
    const state = readState(sid);
    state.mode = 'demo';
    state.session = null;
    state.selectedChildId = null;
    writeState(sid, state);
    return res.json({ ok: true, mode: 'demo' });
  }

  try {
    let session = null;
    if (token || cookie) {
      session = { token: token?.trim() || '', cookie: cookie?.trim() || '' };
    } else if (login && password) {
      session = await loginPetersburgEdu({ login: login.trim(), password });
    } else {
      return res.status(400).json({ ok: false, error: 'Укажите логин и пароль или токен/Cookie сессии.' });
    }

    const diary = await fetchPetersburgDiary(session, createDemoDiaryData, null);
    const state = readState(sid);
    state.mode = 'petersburgedu';
    state.session = session;
    state.selectedChildId = diary.student?.id || null;
    writeState(sid, state);
    return res.json({ ok: true, mode: 'petersburgedu', student: diary.student });
  } catch (err) {
    return res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Не удалось подключиться к dnevnik2.petersburgedu.ru',
    });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  await cancelBrowserAuth();
  const sid = getOrCreateSid(req, res);
  const state = readState(sid);
  state.mode = 'guest';
  state.session = null;
  state.selectedChildId = null;
  writeState(sid, state);
  res.json({ ok: true });
});

app.post('/api/student/select', (req, res) => {
  const sid = getOrCreateSid(req, res);
  const childId = req.body?.childId ? String(req.body.childId) : null;
  const state = readState(sid);
  state.selectedChildId = childId;
  writeState(sid, state);
  res.json({ ok: true, selectedChildId: childId });
});

app.get('/api/diary', async (req, res) => {
  const sid = getOrCreateSid(req, res);
  const state = readState(sid);
  let data;

  if (state.mode === 'petersburgedu' && state.session) {
    try {
      data = await fetchPetersburgDiary(state.session, createDemoDiaryData, state.selectedChildId);
    } catch (err) {
      data = createDemoDiaryData();
      data.meta.syncWarning = err instanceof Error ? err.message : 'Сессия истекла, показан кэш';
    }
  } else {
    data = createDemoDiaryData();
  }

  const completedSet = new Set(state.completedHomeworkIds || []);
  data.homeworks = data.homeworks.map((hw) => ({
    ...hw,
    completed: completedSet.has(hw.id),
  }));

  const readSet = new Set(state.readNotificationIds || []);
  data.notifications = data.notifications.map((n) => ({
    ...n,
    unread: !readSet.has(n.id),
  }));

  if (typeof state.mealLimit === 'number') {
    data.meals.dailyLimit = state.mealLimit;
  }

  res.json({
    ok: true,
    authMode: state.mode,
    data,
  });
});

app.post('/api/homework/:id/toggle', (req, res) => {
  const sid = getOrCreateSid(req, res);
  const { id } = req.params;
  const state = readState(sid);
  const set = new Set(state.completedHomeworkIds || []);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  state.completedHomeworkIds = [...set];
  writeState(sid, state);
  res.json({ ok: true, id, completed: set.has(id) });
});

app.post('/api/meals/limit', (req, res) => {
  const sid = getOrCreateSid(req, res);
  const limit = Number(req.body?.limit);
  if (!Number.isFinite(limit) || limit < 50 || limit > 5000) {
    return res.status(400).json({ ok: false, error: 'Некорректный лимит (от 50 до 5000 ₽)' });
  }
  const state = readState(sid);
  state.mealLimit = limit;
  writeState(sid, state);
  res.json({ ok: true, limit });
});

app.post('/api/notifications/read-all', (req, res) => {
  const sid = getOrCreateSid(req, res);
  const state = readState(sid);
  const demo = createDemoDiaryData();
  state.readNotificationIds = demo.notifications.map((n) => n.id);
  writeState(sid, state);
  res.json({ ok: true });
});

// Serve built PWA in production
const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SPb Dnevnik Expressive server running at http://0.0.0.0:${PORT}`);
});
