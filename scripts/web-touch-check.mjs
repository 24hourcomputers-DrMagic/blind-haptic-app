#!/usr/bin/env node
/**
 * Mobile-emulation check for the six-quadrant web demo.
 * Uses Playwright's Pixel 7 profile (hasTouch, isMobile) and real
 * touchscreen.tap events — not mouse clicks.
 *
 *   DEMO_URL=https://24hourcomputers-drmagic.github.io/blind-haptic-app/ node scripts/web-touch-check.mjs
 */
import { chromium, devices } from 'playwright';

const URL = process.env.DEMO_URL || 'https://24hourcomputers-drmagic.github.io/blind-haptic-app/';
const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const NAMES = {
  1: 'Letters',
  2: 'Numbers',
  3: 'Phrases',
  4: 'Repeat',
  5: 'Yes',
  6: 'Help',
};

async function main() {
  const pixel = devices['Pixel 7'];
  const browser = await chromium.launch({
    headless: true,
    executablePath: chrome,
  });
  const context = await browser.newContext({
    ...pixel,
    hasTouch: true,
    isMobile: true,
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
  await page.waitForSelector('[data-testid="six-quadrant-layer"]', { timeout: 15000 });
  await page.waitForTimeout(500);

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
    const board = document.querySelector('[data-testid="six-quadrant-layer"]');
    const cs = board ? getComputedStyle(board) : null;
    const html = getComputedStyle(document.documentElement);
    const script = document.querySelector('script[src*="_expo/static/js/web/"]');
    return {
      statusOk: true,
      title: document.title,
      viewport: viewport ? viewport.getAttribute('content') : null,
      touchAction: cs?.touchAction ?? html.touchAction,
      inner: { w: window.innerWidth, h: window.innerHeight },
      bundle: script ? script.getAttribute('src') : null,
    };
  });

  if (!snapshot.viewport || !snapshot.viewport.includes('maximum-scale=1') || !snapshot.viewport.includes('user-scalable=no')) {
    throw new Error(`Viewport is not locked against zoom: ${snapshot.viewport}`);
  }
  if (snapshot.touchAction !== 'none') {
    throw new Error(`Expected touch-action: none, got ${snapshot.touchAction}`);
  }

  const vw = snapshot.inner.w;
  const vh = snapshot.inner.h;
  const points = [
    { id: 1, x: vw * 0.16, y: vh * 0.25 },
    { id: 2, x: vw * 0.5, y: vh * 0.25 },
    { id: 3, x: vw * 0.84, y: vh * 0.25 },
    { id: 4, x: vw * 0.16, y: vh * 0.75 },
    { id: 5, x: vw * 0.5, y: vh * 0.75 },
    { id: 6, x: vw * 0.84, y: vh * 0.75 },
  ];

  const taps = {};
  for (const point of points) {
    await page.waitForTimeout(1000); // wait out the second-tap window
    await page.evaluate(() => {
      window.__HL = { lastSpoken: '', lastQuadrant: null };
      window.__spoken = [];
    });
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForTimeout(400);
    const result = await page.evaluate(() => ({
      hl: window.__HL ?? null,
      spoken: window.__spoken ?? [],
      caption: document.body.innerText,
    }));
    taps[NAMES[point.id]] = result;
    if (result.hl?.lastQuadrant !== point.id) {
      throw new Error(
        `touchscreen.tap on ${NAMES[point.id]} did not fire the handler (got ${JSON.stringify(result.hl)})`,
      );
    }
    const expected = NAMES[point.id];
    const spoken = (result.hl?.lastSpoken || result.spoken.join(' ')).toLowerCase();
    if (!spoken.includes(expected.toLowerCase())) {
      throw new Error(
        `touchscreen.tap on ${expected} did not speak the name (spoken=${JSON.stringify(result.hl?.lastSpoken)} calls=${JSON.stringify(result.spoken)})`,
      );
    }
  }

  // Second tap on Letters should still fire the handler (activation).
  await page.waitForTimeout(1000);
  await page.touchscreen.tap(points[0].x, points[0].y);
  await page.waitForTimeout(250);
  await page.touchscreen.tap(points[0].x, points[0].y);
  await page.waitForTimeout(400);
  const second = await page.evaluate(() => window.__HL ?? null);
  if (second?.lastQuadrant !== 1) {
    throw new Error(`Second tap on Letters did not fire (got ${JSON.stringify(second)})`);
  }

  await browser.close();

  if (errors.length) {
    throw new Error(`Page errors: ${errors.join('; ')}`);
  }
  const assetFails = failed.filter((item) => !item.url.includes('favicon'));
  if (assetFails.length) {
    throw new Error(`Failed assets: ${JSON.stringify(assetFails)}`);
  }

  const report = {
    ok: true,
    url: URL,
    bundle: snapshot.bundle,
    viewport: snapshot.viewport,
    touchAction: snapshot.touchAction,
    taps: Object.fromEntries(
      Object.entries(taps).map(([name, value]) => [
        name,
        { lastQuadrant: value.hl?.lastQuadrant, lastSpoken: value.hl?.lastSpoken, speechCalls: value.spoken },
      ]),
    ),
    secondTapLetters: second,
  };
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
