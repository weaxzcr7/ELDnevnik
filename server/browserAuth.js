import { execFile } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

// Pure ASCII temp directory so Chrome never fails on non-ASCII workspace paths
const AUTH_PROFILE_DIR = path.join(os.tmpdir(), 'spb-dnevnik-expressive-auth');

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findBrowserExecutable() {
  if (process.platform !== 'win32') return null;
  for (const candidate of BROWSER_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function hasLocalBrowser() {
  return Boolean(findBrowserExecutable());
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 9229;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function cdpCall(wsUrl, method, params = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const id = 1;
    const timeout = setTimeout(() => {
      try {
        ws.close();
      } catch {}
      reject(new Error('CDP timeout'));
    }, 4000);

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(String(event.data));
        if (msg.id === id) {
          clearTimeout(timeout);
          ws.close();
          if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
          else resolve(msg.result);
        }
      } catch {
        // ignore unrelated CDP events
      }
    });
    ws.addEventListener('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

async function closeBrowserByCdp(port) {
  if (!port) return;
  try {
    const ver = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json());
    if (ver?.webSocketDebuggerUrl) {
      await cdpCall(ver.webSocketDebuggerUrl, 'Browser.close');
    }
  } catch {
    // browser may already be closed
  }
}

let activeAuth = {
  status: 'idle', // 'idle' | 'pending' | 'success' | 'error' | 'cancelled'
  error: null,
  timer: null,
  port: null,
};

export function getBrowserAuthStatus() {
  return {
    status: activeAuth.status,
    error: activeAuth.error,
  };
}

export async function cancelBrowserAuth() {
  const port = activeAuth.port;
  if (activeAuth.timer) {
    clearInterval(activeAuth.timer);
    activeAuth.timer = null;
  }
  activeAuth.port = null;
  if (activeAuth.status === 'pending') {
    activeAuth.status = 'cancelled';
  }
  await closeBrowserByCdp(port);
}

function launchVisibleBrowserWindow(exe, port) {
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${AUTH_PROFILE_DIR}`,
    '--app=https://dnevnik2.petersburgedu.ru/students/my',
    '--window-size=560,780',
    '--no-first-run',
    '--no-default-browser-check',
  ];

  // Use execFile with windowsHide: false (and no -WindowStyle Hidden) so Chrome gets a visible desktop window.
  const psArgsList = args.map((a) => `'${a.replace(/'/g, "''")}'`).join(',');
  const psCmd = `Start-Process -FilePath '${exe.replace(/'/g, "''")}' -ArgumentList ${psArgsList} -WindowStyle Normal`;

  execFile('powershell.exe', ['-NoProfile', '-Command', psCmd], { windowsHide: false }, () => {
    // ignore launcher exit
  });
}

export async function startBrowserAuth({ onSessionCaptured }) {
  await cancelBrowserAuth();

  const exe = findBrowserExecutable();
  if (!exe) {
    activeAuth = {
      status: 'error',
      error: 'Не найден Chrome или Edge для открытия окна входа Госуслуг.',
      timer: null,
      port: null,
    };
    return getBrowserAuthStatus();
  }

  if (!fs.existsSync(AUTH_PROFILE_DIR)) {
    fs.mkdirSync(AUTH_PROFILE_DIR, { recursive: true });
  }

  const port = await getFreePort();
  launchVisibleBrowserWindow(exe, port);

  activeAuth = {
    status: 'pending',
    error: null,
    timer: null,
    port,
  };

  const startedAt = Date.now();
  let cdpEverReady = false;
  let checking = false;

  activeAuth.timer = setInterval(async () => {
    if (checking || activeAuth.status !== 'pending') return;
    checking = true;
    try {
      const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (!listRes.ok) throw new Error('CDP not ready');

      cdpEverReady = true;
      const targets = await listRes.json();
      const pageTarget =
        targets.find((t) => t.type === 'page' && String(t.url).includes('dnevnik2.petersburgedu.ru')) ||
        targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);

      if (!pageTarget?.webSocketDebuggerUrl) return;
      if (!String(pageTarget.url).includes('dnevnik2.petersburgedu.ru')) return;

      const cookieRes = await cdpCall(pageTarget.webSocketDebuggerUrl, 'Network.getCookies', {
        urls: ['https://dnevnik2.petersburgedu.ru'],
      });
      const cookies = cookieRes?.cookies || [];
      const jwtCookie = cookies.find((c) => c.name === 'X-JWT-Token' && c.value);
      if (!jwtCookie) return;

      const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
      const session = { token: jwtCookie.value, cookie: cookieHeader };

      const ok = await onSessionCaptured(session);
      if (ok) {
        if (activeAuth.timer) {
          clearInterval(activeAuth.timer);
          activeAuth.timer = null;
        }
        activeAuth.status = 'success';
        activeAuth.error = null;
        const portToClose = activeAuth.port;
        activeAuth.port = null;
        await closeBrowserByCdp(portToClose);
      }
    } catch {
      if (cdpEverReady) {
        // User closed the browser popup manually
        if (activeAuth.timer) {
          clearInterval(activeAuth.timer);
          activeAuth.timer = null;
        }
        activeAuth.status = 'cancelled';
        activeAuth.error = 'Окно входа было закрыто до завершения авторизации.';
        activeAuth.port = null;
      } else if (Date.now() - startedAt > 10000) {
        if (activeAuth.timer) {
          clearInterval(activeAuth.timer);
          activeAuth.timer = null;
        }
        activeAuth.status = 'error';
        activeAuth.error =
          'Не удалось открыть окно браузера. Попробуйте «Ручной вход по Cookie / токену» ниже.';
        activeAuth.port = null;
      }
    } finally {
      checking = false;
    }
  }, 1200);

  return getBrowserAuthStatus();
}
