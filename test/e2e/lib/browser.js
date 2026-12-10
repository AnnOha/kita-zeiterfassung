// A small driver for the installed Microsoft Edge, spoken to over the Chrome DevTools Protocol
// with Node's own WebSocket and fetch. No npm packages.
//
//   const browser = await launchBrowser();
//   const page = await browser.newPage({ width: 390, height: 844 });
//   await page.goto(url);
//   await page.fill({ role: 'field', name: 'Benutzername' }, 'anna');
//   await page.click({ role: 'button', name: 'Anmelden' });
//   await page.waitForText('Mein Monat');
//
// Elements are found the way a person (or a screen reader) finds them: by role and accessible
// name, by label, or by visible text. CSS classes are never used, so the design may change.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { FINDER_SOURCE } from './finder.js';

const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

export const DEFAULT_TIMEOUT = Number(process.env.E2E_TIMEOUT ?? 6000);

export function findEdge() {
  const path = EDGE_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!path) {
    throw new Error(`Microsoft Edge nicht gefunden. Gesucht: ${EDGE_CANDIDATES.join(', ')}. `
      + 'Pfad mit EDGE_PATH angeben.');
  }
  return path;
}

// One WebSocket to the browser; pages are attached targets with their own sessionId.
class Connection {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Set();
    ws.addEventListener('message', (event) => this.#receive(JSON.parse(event.data)));
    ws.addEventListener('close', () => {
      for (const { reject } of this.pending.values()) reject(new Error('CDP-Verbindung geschlossen'));
      this.pending.clear();
    });
  }

  static async open(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error(`CDP: keine Verbindung zu ${url}`)), { once: true });
    });
    return new Connection(ws);
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const message = { id, method, params, ...(sessionId && { sessionId }) };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(message));
    });
  }

  on(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  #receive(message) {
    if (message.id !== undefined) {
      const call = this.pending.get(message.id);
      if (!call) return;
      this.pending.delete(message.id);
      if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
      else call.resolve(message.result);
      return;
    }
    for (const listener of this.listeners) listener(message);
  }

  close() {
    this.ws.close();
  }
}

export async function launchBrowser({ headless = process.env.E2E_HEADED !== '1' } = {}) {
  const executable = findEdge();
  const profile = mkdtempSync(join(tmpdir(), 'kita-e2e-edge-'));
  const args = [
    ...(headless ? ['--headless=new'] : []),
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-domain-reliability',
    '--disable-client-side-phishing-detection',
    '--disable-features=msEdgeSidebarV2,msImplicitSignin,Translate,AutofillServerCommunication',
    '--no-pings',
    '--mute-audio',
    '--lang=de-DE',
    '--window-size=1280,900',
    'about:blank',
  ];
  const child = spawn(executable, args, { stdio: 'ignore', windowsHide: true });

  const portFile = join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + 20_000;
  while (!existsSync(portFile) || readFileSync(portFile, 'utf8').split('\n').length < 2) {
    if (Date.now() > deadline || child.exitCode !== null) {
      killTree(child);
      throw new Error(`Edge ist nicht gestartet (${executable}).`);
    }
    await sleep(50);
  }
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const connection = await Connection.open(`ws://127.0.0.1:${port}${path}`);
  return new Browser(connection, child, profile);
}

function killTree(child) {
  if (child.exitCode !== null || !child.pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGKILL');
  }
}

class Browser {
  constructor(connection, child, profile) {
    this.connection = connection;
    this.child = child;
    this.profile = profile;
    this.pages = new Set();
  }

  // Every page gets its own browser context: separate cookies, like a fresh private window.
  async newPage({ width = 1280, height = 900 } = {}) {
    const { browserContextId } = await this.connection.send('Target.createBrowserContext', {
      disposeOnDetach: true,
    });
    const { targetId } = await this.connection.send('Target.createTarget', {
      url: 'about:blank', browserContextId,
    });
    const { sessionId } = await this.connection.send('Target.attachToTarget', {
      targetId, flatten: true,
    });
    const page = new Page(this.connection, sessionId, targetId, browserContextId);
    await page.init({ width, height });
    this.pages.add(page);
    return page;
  }

  async close() {
    for (const page of this.pages) await page.close().catch(() => {});
    try {
      await Promise.race([this.connection.send('Browser.close'), sleep(3000)]);
    } catch { /* already gone */ }
    this.connection.close();
    const deadline = Date.now() + 5000;
    while (this.child.exitCode === null && Date.now() < deadline) await sleep(50);
    killTree(this.child);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      try {
        rmSync(this.profile, { recursive: true, force: true });
        break;
      } catch {
        await sleep(300);
      }
    }
  }
}

const describe = (query) => {
  if (typeof query === 'string') return `Text „${query}“`;
  const parts = [query.role ?? 'Element'];
  if (query.name !== undefined) parts.push(`„${query.name instanceof RegExp ? query.name : query.name}“`);
  if (query.text !== undefined) parts.push(`mit Text „${query.text}“`);
  if (query.within) parts.push(`in ${describe(query.within)}`);
  return parts.join(' ');
};

// RegExp cannot travel through JSON; it is sent as { source, flags }.
function serializeQuery(query) {
  if (typeof query === 'string') return { role: 'text', name: query };
  const out = { ...query };
  for (const key of ['name', 'text']) {
    if (out[key] instanceof RegExp) out[key] = { source: out[key].source, flags: out[key].flags };
  }
  if (out.within) out.within = serializeQuery(out.within);
  return out;
}

class Page {
  constructor(connection, sessionId, targetId, browserContextId) {
    this.connection = connection;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.browserContextId = browserContextId;
    this.consoleProblems = [];
    this.dialogs = [];
    this.viewport = null;
    this.off = connection.on((message) => {
      if (message.sessionId === sessionId) this.#event(message);
    });
  }

  send(method, params) {
    return this.connection.send(method, params, this.sessionId);
  }

  async init({ width, height }) {
    await Promise.all([
      this.send('Page.enable'),
      this.send('Runtime.enable'),
      this.send('Log.enable'),
      this.send('Network.enable'),
    ]);
    await this.setViewport(width, height);
  }

  #event({ method, params }) {
    if (method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(params.type)) {
      const text = params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ');
      this.consoleProblems.push({ kind: `console.${params.type}`, text, url: this.lastUrl });
    } else if (method === 'Runtime.exceptionThrown') {
      const details = params.exceptionDetails;
      this.consoleProblems.push({
        kind: 'exception',
        text: details.exception?.description ?? details.text,
        url: this.lastUrl,
      });
    } else if (method === 'Log.entryAdded' && ['error', 'warning'].includes(params.entry.level)) {
      const { entry } = params;
      // Answers the app expects (401 when not signed in) are not console problems of the app.
      if (entry.source === 'network' && this.expectedStatus(entry)) return;
      this.consoleProblems.push({
        kind: `log.${entry.source}.${entry.level}`, text: `${entry.text} ${entry.url ?? ''}`.trim(), url: this.lastUrl,
      });
    } else if (method === 'Page.javascriptDialogOpening') {
      this.dialogs.push(params);
      this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    } else if (method === 'Page.frameNavigated' && !params.frame.parentId) {
      this.lastUrl = params.frame.url;
    } else if (method === 'Network.responseReceived') {
      this.lastResponses ??= new Map();
      this.lastResponses.set(params.response.url, params.response.status);
    }
  }

  // The browser logs every API answer >= 400 as "Failed to load resource", even when the app
  // shows it as a message. Expected answers are filtered here:
  //  - 400/409: the server refused an input and the app shows its message (overlap, too short);
  //  - 401 on /api/me, /api/login, /api/password: nobody signed in, wrong password.
  // Everything else (403, 404, 5xx, 401 elsewhere) stays a problem of the app.
  expectedStatus(entry) {
    const url = entry.url ?? '';
    if (!url.includes('/api/')) return false;
    if (/status of (400|409)\b/.test(entry.text)) return true;
    return /\/api\/(me|login|password|logout)\b/.test(url) && /status of (401|429)\b/.test(entry.text);
  }

  async setViewport(width, height) {
    this.viewport = { width, height };
    await this.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: width < 768,
    });
    await this.send('Emulation.setTouchEmulationEnabled', { enabled: width < 768 });
  }

  async goto(url) {
    const loaded = this.#waitForEvent('Page.loadEventFired', 15_000);
    const result = await this.send('Page.navigate', { url });
    if (result.errorText) throw new Error(`Seite ${url} nicht erreichbar: ${result.errorText}`);
    await loaded;
  }

  async reload() {
    const loaded = this.#waitForEvent('Page.loadEventFired', 15_000);
    await this.send('Page.reload', { ignoreCache: true });
    await loaded;
  }

  #waitForEvent(name, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error(`${name} nicht innerhalb von ${timeout} ms`));
      }, timeout);
      const off = this.connection.on((message) => {
        if (message.sessionId === this.sessionId && message.method === name) {
          clearTimeout(timer);
          off();
          resolve(message.params);
        }
      });
    });
  }

  // Runs fn(arg) in the page and returns its JSON result. CSP does not apply to DevTools.
  async evaluate(fn, arg) {
    const expression = `(${fn})(${JSON.stringify(arg ?? null)})`;
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    });
    if (exceptionDetails) {
      throw new Error(`Im Browser: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    }
    return result.value;
  }

  // Calls window.__e2e[action](query, ...args) with the finder installed.
  async #finder(action, query, ...args) {
    const expression = `(${FINDER_SOURCE})()[${JSON.stringify(action)}](...${JSON.stringify([serializeQuery(query), ...args])})`;
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    });
    if (exceptionDetails) {
      throw new Error(`Im Browser: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    }
    return result.value;
  }

  async #retry(what, attempt, timeout = DEFAULT_TIMEOUT) {
    const deadline = Date.now() + timeout;
    let last;
    for (;;) {
      try {
        last = await attempt();
        if (last && last.ok) return last;
      } catch (error) {
        if (!/Execution context was destroyed|Cannot find context|Inspected target navigated/.test(error.message)) throw error;
      }
      if (Date.now() > deadline) {
        const visible = (await this.visibleText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 1200);
        const shot = await this.screenshotOnFailure(what);
        const reason = last?.reason ? ` (${last.reason})` : '';
        throw new Error(`${what}${reason} – nach ${timeout} ms.\nURL: ${await this.url()}\n`
          + `Sichtbar: ${visible}${shot ? `\nBildschirmfoto: ${shot}` : ''}`);
      }
      await sleep(100);
    }
  }

  // Number of matching, visible elements.
  async count(query) {
    return (await this.#finder('count', query)).count;
  }

  async isVisible(query) {
    return (await this.count(query)) > 0;
  }

  async waitFor(query, { timeout } = {}) {
    await this.#retry(`Nicht gefunden: ${describe(query)}`, async () => {
      const { count } = await this.#finder('count', query);
      return { ok: count > 0, reason: count === 0 ? 'kein Treffer' : '' };
    }, timeout);
  }

  async waitForGone(query, { timeout } = {}) {
    await this.#retry(`Immer noch sichtbar: ${describe(query)}`, async () => {
      const { count } = await this.#finder('count', query);
      return { ok: count === 0 };
    }, timeout);
  }

  // text: string (contained) or RegExp; within: optional query for the region to look in.
  async waitForText(text, { within, timeout } = {}) {
    const pattern = text instanceof RegExp ? { source: text.source, flags: text.flags } : text;
    await this.#retry(`Text nicht sichtbar: „${text}“${within ? ` in ${describe(within)}` : ''}`, async () => {
      const { ok, reason } = await this.#finder('hasText', within ?? { role: 'document' }, pattern);
      return { ok, reason };
    }, timeout);
  }

  async waitForNoText(text, { within, timeout } = {}) {
    const pattern = text instanceof RegExp ? { source: text.source, flags: text.flags } : text;
    await this.#retry(`Text sollte nicht sichtbar sein: „${text}“`, async () => {
      const { ok, reason } = await this.#finder('hasText', within ?? { role: 'document' }, pattern);
      return { ok: !ok && !reason, reason };
    }, timeout);
  }

  // Visible text of the page or of one region (innerText: only what is rendered).
  async visibleText(within) {
    return (await this.#finder('text', within ?? { role: 'document' })).text ?? '';
  }

  async attribute(query, name) {
    const found = await this.#retry(`Nicht gefunden: ${describe(query)}`, () => this.#finder('attribute', query, name));
    return found.value;
  }

  async value(query) {
    const found = await this.#retry(`Nicht gefunden: ${describe(query)}`, () => this.#finder('value', query));
    return found.value;
  }

  // Clicks the centre of the element with real mouse events, after scrolling it into view.
  // Fails if something else (an overlay, a closed dialog's backdrop) lies on top of it.
  async click(query, { timeout } = {}) {
    const target = await this.#retry(`Nicht klickbar: ${describe(query)}`, () => this.#finder('prepareClick', query), timeout);
    const { x, y } = target;
    const base = { x, y, button: 'left', clickCount: 1 };
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
  }

  // Fills a form field found by its label. Text fields are typed into; date, time and number
  // fields get their value the way the browser's picker sets it (input + change events).
  async fill(query, value, { timeout } = {}) {
    const field = { role: 'field', ...(typeof query === 'string' ? { name: query } : query) };
    const target = await this.#retry(`Eingabefeld nicht gefunden: ${describe(field)}`, () => this.#finder('prepareFill', field), timeout);
    if (target.typed) {
      await this.send('Input.insertText', { text: String(value) });
    } else {
      await this.#finder('setValue', field, String(value));
    }
  }

  async check(query) {
    await this.click({ role: 'radio', ...(typeof query === 'string' ? { name: query } : query) });
  }

  async press(key) {
    const keys = {
      Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
      Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
      Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
    };
    const definition = keys[key];
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', ...definition });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...definition });
  }

  async url() {
    return this.evaluate(() => location.href).catch(() => this.lastUrl);
  }

  async setHash(hash) {
    await this.evaluate((value) => { location.hash = value; }, hash);
  }

  async back() {
    await this.evaluate(() => history.back());
  }

  // Width of the content beyond the viewport, in CSS pixels (0 = no horizontal scrolling).
  async horizontalOverflow() {
    return this.evaluate(() => {
      const root = document.documentElement;
      const widest = Math.max(root.scrollWidth, document.body?.scrollWidth ?? 0);
      return Math.max(0, widest - root.clientWidth);
    });
  }

  // The elements that stick out to the right, for the failure message.
  async overflowingElements() {
    return this.evaluate(() => {
      const limit = document.documentElement.clientWidth;
      const describeElement = (element) => {
        const label = element.getAttribute('aria-label') || element.textContent.trim().slice(0, 40);
        return `<${element.tagName.toLowerCase()}> „${label}“ bis ${Math.round(element.getBoundingClientRect().right)}px`;
      };
      const out = [];
      for (const element of document.querySelectorAll('body *')) {
        const rect = element.getBoundingClientRect();
        if (rect.width > 0 && rect.right > limit + 1 && element.checkVisibility?.()) {
          const parentRect = element.parentElement?.getBoundingClientRect();
          if (!parentRect || parentRect.right <= limit + 1) out.push(describeElement(element));
        }
      }
      return out.slice(0, 8);
    });
  }

  async emulateMedia(media) {
    await this.send('Emulation.setEmulatedMedia', { media });
  }

  async screenshot(path) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    writeFileSync(path, Buffer.from(data, 'base64'));
    return path;
  }

  async screenshotOnFailure(what) {
    try {
      const dir = artifactsDir();
      const name = `${Date.now()}-${what.replace(/[^\wäöüÄÖÜß-]+/g, '_').slice(0, 60)}.png`;
      return await this.screenshot(join(dir, name));
    } catch {
      return null;
    }
  }

  takeConsoleProblems() {
    const problems = this.consoleProblems;
    this.consoleProblems = [];
    return problems;
  }

  async close() {
    this.off();
    await this.connection.send('Target.closeTarget', { targetId: this.targetId }).catch(() => {});
    await this.connection.send('Target.disposeBrowserContext', { browserContextId: this.browserContextId }).catch(() => {});
  }
}

let artifacts;
export function artifactsDir() {
  if (!artifacts) {
    artifacts = process.env.E2E_ARTIFACTS ?? join(tmpdir(), 'kita-e2e-artifacts');
    mkdirSync(artifacts, { recursive: true });
  }
  return artifacts;
}
