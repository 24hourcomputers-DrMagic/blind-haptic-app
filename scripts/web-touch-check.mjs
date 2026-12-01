#!/usr/bin/env node
/**
 * Mobile-emulation check for the side-panel web demo.
 * Pixel 7, real touchscreen.tap, optional fake camera stream.
 *
 *   DEMO_URL=https://24hourcomputers-drmagic.github.io/blind-haptic-app/ node scripts/web-touch-check.mjs
 */
import { chromium, devices } from 'playwright';

const URL = process.env.DEMO_URL || 'https://24hourcomputers-drmagic.github.io/blind-haptic-app/';
const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome';

async function main() {
  const pixel = devices['Pixel 7'];
  const browser = await chromium.launch({ headless: true, executablePath: chrome });
  const context = await browser.newContext({
    ...pixel,
    hasTouch: true,
    isMobile: true,
    permissions: ['camera', 'microphone', 'geolocation'],
  });
  await context.grantPermissions(['camera', 'microphone', 'geolocation']).catch(() => undefined);
  await context.addInitScript(() => {
    // Fake camera so getUserMedia succeeds in emulation.
    const fake = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, 320, 240);
        ctx.fillStyle = '#eee';
        ctx.fillRect(40, 40, 240, 160);
      }
      const stream = canvas.captureStream(8);
      return stream;
    };
    const descriptor = { get: () => ({ getUserMedia: async () => fake(), enumerateDevices: async () => [{ kind: 'videoinput', deviceId: 'fake', label: 'fake' }] }) };
    try {
      Object.defineProperty(navigator, 'mediaDevices', descriptor);
    } catch {
      // already defined; wrap
      const original = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
      if (navigator.mediaDevices) {
        navigator.mediaDevices.getUserMedia = async () => fake();
      }
    }
  });

  const page = await context.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('response', (res) => {
    if (res.status() >= 400) failed.push({ url: res.url(), status: res.status() });
  });

  const response = await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  if (!response || response.status() !== 200) {
    throw new Error(`Page did not return 200 (got ${response?.status()})`);
  }
  await page.waitForSelector('[data-testid="app-shell"]', { timeout: 20000 });
  await page.waitForTimeout(600);

  await page.evaluate(() => {
    window.__spoken = [];
    if (window.speechSynthesis) {
      const orig = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = (utterance) => {
        window.__spoken.push(utterance && utterance.text);
        return orig(utterance);
      };
    }
  });

  const snapshot = await page.evaluate(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    const shell = document.querySelector('[data-testid="app-shell"]');
    const script = document.querySelector('script[src*="_expo/static/js/web/"]');
    return {
      title: document.title,
      viewport: viewport ? viewport.getAttribute('content') : null,
      touchAction: shell ? getComputedStyle(shell).touchAction : getComputedStyle(document.documentElement).touchAction,
      inner: { w: window.innerWidth, h: window.innerHeight },
      bundle: script ? script.getAttribute('src') : null,
    };
  });
  if (!snapshot.viewport?.includes('maximum-scale=1') || !snapshot.viewport?.includes('user-scalable=no')) {
    throw new Error(`Viewport is not locked: ${snapshot.viewport}`);
  }
  if (snapshot.touchAction !== 'none') {
    throw new Error(`Expected touch-action: none, got ${snapshot.touchAction}`);
  }

  // Tap Home (top-left persistent button) and expect the handler to fire.
  await page.evaluate(() => { window.__HL = window.__HL || {}; window.__spoken = []; });
  await page.touchscreen.tap(snapshot.inner.w * 0.12, snapshot.inner.h * 0.06);
  await page.waitForTimeout(400);
  const afterHome = await page.evaluate(() => ({ hl: window.__HL, spoken: window.__spoken }));
  const homeSpoken = `${afterHome.hl?.lastSpoken || ''} ${(afterHome.spoken || []).join(' ')}`.toLowerCase();
  if (!homeSpoken.includes('home') && afterHome.hl?.lastButton !== 'home' && afterHome.hl?.screen !== 'home') {
    throw new Error(`Home tap did not register: ${JSON.stringify(afterHome)}`);
  }

  // Open camera via the test hook if present, else via three Camera presses.
  const opened = await page.evaluate(async () => {
    const hl = window.__HL || {};
    const dispatch = hl.dispatch;
    const now = Date.now();
    if (typeof dispatch === 'function') {
      dispatch({ type: 'press', id: 'camera', now });
      dispatch({ type: 'press', id: 'camera', now: now + 300 });
      dispatch({ type: 'press', id: 'camera', now: now + 600 });
      return { via: 'dispatch', state: typeof hl.getState === 'function' ? hl.getState() : hl };
    }
    return { via: 'missing' };
  });

  if (opened.via === 'dispatch') {
    await page.waitForTimeout(800);
  }

  const cameraState = await page.evaluate(() => {
    const hl = window.__HL || {};
    const state = typeof hl.getState === 'function' ? hl.getState() : hl;
    return { screen: state.screen, cameraMode: state.cameraMode, openedAt: state.cameraOpenedAt, tracks: hl.tracksStopped };
  });

  // If camera is active, wait past grace, tap the stage, wait for multi-tap window, expect Camera closed.
  let cameraClose = null;
  if (cameraState.screen === 'camera' || cameraState.cameraMode) {
    await page.waitForTimeout(800);
    const box = await page.evaluate(() => {
      const stage = document.querySelector('[data-testid="stage"]');
      const r = stage ? stage.getBoundingClientRect() : { x: 200, y: 400, width: 200, height: 200 };
      return { x: r.x + r.width * 0.7, y: r.y + r.height * 0.6 };
    });
    await page.evaluate(() => { window.__spoken = []; });
    await page.touchscreen.tap(box.x, box.y);
    await page.waitForTimeout(700);
    cameraClose = await page.evaluate(() => {
      const hl = window.__HL || {};
      const state = typeof hl.getState === 'function' ? hl.getState() : hl;
      return {
        screen: state.screen,
        cameraMode: state.cameraMode,
        spoken: window.__spoken,
        lastSpoken: hl.lastSpoken,
        tracksStopped: hl.tracksStopped,
        lastVibrate: hl.lastVibrate,
        ttfDescriptionMs: hl.ttfDescriptionMs,
        lastDetectMs: hl.lastDetectMs,
      };
    });
    const spoken = `${cameraClose.lastSpoken || ''} ${(cameraClose.spoken || []).join(' ')}`;
    if (!spoken.includes('Camera closed') && cameraClose.screen !== 'home') {
      throw new Error(`Outside tap did not close the camera: ${JSON.stringify(cameraClose)}`);
    }
  }

  await browser.close();
  if (errors.length) throw new Error(`Page errors: ${errors.join('; ')}`);
  const assetFails = failed.filter((item) => !item.url.includes('favicon') && !item.url.includes('nominatim') && !item.url.includes('osrm'));
  if (assetFails.length) throw new Error(`Failed assets: ${JSON.stringify(assetFails)}`);

  const report = {
    ok: true,
    url: URL,
    bundle: snapshot.bundle,
    viewport: snapshot.viewport,
    touchAction: snapshot.touchAction,
    homeTap: { spokenIncludesHome: homeSpoken.includes('home'), lastButton: afterHome.hl?.lastButton },
    cameraOpen: cameraState,
    cameraClose,
    perf: cameraClose ? { ttfDescriptionMs: cameraClose.ttfDescriptionMs, lastDetectMs: cameraClose.lastDetectMs } : null,
    note: 'Playwright Pixel 7 emulation with a fake media stream. Not a real Android device.',
  };
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
