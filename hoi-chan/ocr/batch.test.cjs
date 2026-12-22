// From the project root, build the practice page first with node hoi-chan/build.cjs --scan.
// The camera and PNGs are synthetic. The browser runs the packaged OCR worker unchanged.
'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');

const prefix = '/xep-giuong-khoa-ngoai/hoi-chan/';
const start = prefix + 'quet-chu.html';
const assets = new Map();
for (const [name, type] of [
  ['quet-chu.html', 'text/html; charset=utf-8'],
  ['ocr/v31/core.js', 'text/javascript'],
  ['ocr/v31/core.wasm', 'application/wasm'],
  ['ocr/v31/vie.traineddata', 'application/octet-stream']
]) {
  const bytes = fs.readFileSync(path.join(__dirname, '..', name));
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  assets.set(prefix + name + (name === 'quet-chu.html' ? '' : '?v=' + version), { bytes, type });
}

// The server accepts only these four exact, read-only URLs (including the asset hashes).
const unexpected = [];
const server = http.createServer((req, res) => {
  const asset = assets.get(req.url);
  if (!asset || req.method !== 'GET' || req.headers['content-length'] || req.headers['transfer-encoding']) {
    unexpected.push('unexpected local request');
    return res.writeHead(403).end();
  }
  res.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-store' });
  res.end(asset.bytes);
});

function setupFixtures() {
  const state = window.batchTest = { calls: 0, violations: 0, hiddenCount: 0 };
  document.addEventListener('securitypolicyviolation', () => { state.violations++; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) state.hiddenCount++; });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  function paint(line, camera) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#172536';
    ctx.font = camera ? '48px Arial' : '64px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(line, canvas.width / 2, canvas.height / 2);
    if (camera) {
      ctx.font = '24px Arial';
      ctx.fillText('AFP  99,9 ng/mL', canvas.width / 2, 22);
    }
  }
  state.png = line => {
    canvas.width = 1200;
    canvas.height = 240;
    paint(line, false);
    return canvas.toDataURL('image/png').split(',')[1];
  };
  navigator.mediaDevices.getUserMedia = async options => {
    if (options.audio !== false || options.video.facingMode.ideal !== 'environment') throw Error('Camera constraints');
    state.calls++;
    canvas.width = 1080;
    canvas.height = 810;
    let line = 'AFP  18,5 ng/mL';
    paint(line, true);
    const stream = canvas.captureStream(15);
    const track = state.track = stream.getVideoTracks()[0];
    const timer = setInterval(() => {
      if (track.readyState === 'ended') clearInterval(timer);
      else paint(line, true);
    }, 60);
    state.nextImage = () => {
      line = 'CEA    7,8    ng / mL';
      paint(line, true);
      // Wait for fresh video frames, not just a change to the source canvas.
      const video = document.querySelector('#oc-dialog video');
      return new Promise(resolve => video.requestVideoFrameCallback(() => video.requestVideoFrameCallback(() => resolve())));
    };
    return stream;
  };
}

async function exercise(browser, origin, width) {
  const mobile = width < 600;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 810 : 900 }, locale: 'vi-VN',
    hasTouch: mobile, isMobile: mobile, serviceWorkers: 'block'
  });
  const requests = [], failures = [];
  let recognized = 0, manual = 0, lostDecimal = 0;
  await context.route('**/*', route => {
    const req = route.request(), url = new URL(req.url()), key = url.pathname + url.search;
    if (url.origin !== origin || !assets.has(key) || req.method() !== 'GET' || req.postDataBuffer() ||
        req.headers().authorization || req.headers().cookie) {
      failures.push('blocked unexpected browser request');
      return route.abort();
    }
    requests.push(key);
    return route.continue();
  });
  await context.routeWebSocket('**/*', socket => {
    failures.push('blocked WebSocket');
    return socket.close();
  });
  await context.addInitScript(setupFixtures);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => failures.push(e.message));
  const $ = selector => page.locator(selector);
  const press = selector => mobile ? $(selector).tap() : $(selector).click();
  const row = label => $('#bs-review .bs-line[data-label="' + label + '"]');
  const choose = label => row(label).locator('input[type=checkbox]');
  const value = label => row(label).locator('input[type=text]');
  const details = () => $('.hcf-row').evaluateAll(rows => rows.map(r => ({
    key: r.querySelector('[data-key]')?.value || r.querySelector('[data-fixed]')?.textContent,
    value: r.querySelector('[data-value]').value
  })));
  const layout = async () => {
    const overflow = await page.evaluate(() => [
      document.documentElement, ...document.querySelectorAll('#oc-dialog, #bs-review, .bs-line, .hcf')
    ].filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 1).map(n => n.id || n.className || n.tagName));
    assert.deepEqual(overflow, [], 'Horizontal overflow at ' + width + 'px: ' + overflow.join(', '));
  };
  async function read(afp, cea) {
    await press('#bs-read');
    await $('#bs-review').waitFor({ state: 'visible', timeout: 60000 });
    await row('CEA').waitFor();
    await layout();
    assert.equal(await row('AFP').count(), 1);
    assert.equal(await row('CEA').count(), 1);
    assert.equal(await $('#bs-review .bs-line input[type=checkbox]:checked').count(), 0,
      'No OCR result may be preselected, even if the parsed value looks plausible');
    assert.equal(await $('#bs-ok').isDisabled(), true);
    assert.equal(await $('#bs-insert').isDisabled(), true);
    assert.equal(await $('#bs-review .bs-proof canvas').count(), 2);
    for (const [label, number] of [['AFP', afp], ['CEA', cea]]) {
      const raw = await row(label).locator('.bs-source').innerText();
      const pattern = new RegExp('\\b' + number.replace(',', '[,.]') + '(?!\\d)');
      const input = value(label), parsed = await input.inputValue();
      // Real OCR can drop this comma and return the plausible but wrong "78".
      // Simulate checking against the synthetic image before accepting the result.
      if (label === 'CEA' && number === '7,8' && /\b78(?!\d)/.test(raw)) {
        lostDecimal++;
        assert.equal(await $('#bs-insert').isDisabled(), true);
        assert.equal(await $('#bs-ok').isChecked(), false);
        await input.fill('7,8 ng/mL');
        assert.equal(await $('#bs-insert').isDisabled(), true);
        continue;
      }
      if (label === 'CEA' && number === '3,6' && /\b3\/6(?!\d)/.test(raw)) {
        assert.equal(parsed, '', 'An ambiguous fraction must not be parsed as a measurement');
      } else {
        assert.match(raw, pattern, 'OCR must read the synthetic number');
      }
      if (parsed) {
        assert.match(parsed, pattern);
        assert.match(parsed, /ng\s*\/\s*ml/i, 'Units must match the image');
        if (await input.isEnabled()) recognized++;
      } else {
        // OCR may confuse the slash with an accented letter. Ambiguous values
        // must remain blank and unchecked until corrected against the original.
        assert.equal(await choose(label).isChecked(), false);
        assert.equal(await choose(label).isDisabled(), true);
        assert.ok(await row(label).locator('.bs-warning:visible').count() > 0);
        if (await input.isEnabled()) {
          manual++;
          await input.fill(number + ' ng/mL');
        }
      }
    }
    assert.equal(await $('#bs-ok').isChecked(), false);
    assert.equal(await $('#bs-insert').isDisabled(), true);
  }
  async function confirm() {
    await $('#bs-ok').check();
    assert.equal(await $('#bs-insert').isEnabled(), true);
    await $('#bs-ok').uncheck();
    assert.equal(await $('#bs-insert').isDisabled(), true);
    await $('#bs-ok').check();
    await press('#bs-insert');
    await $('#oc-dialog').waitFor({ state: 'hidden' });
    await layout();
  }
  async function selectImages(lines) {
    const images = await page.evaluate(lines => lines.map(window.batchTest.png), lines);
    await $('#bs-files').setInputFiles(images.map((png, i) => ({
      name: 'test-' + i + '.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64')
    })));
  }
  async function upload(lines) {
    await selectImages(lines);
    await $('#bs-pages .bs-item').nth(lines.length - 1).waitFor();
    assert.equal(await $('#bs-pages .bs-item').count(), lines.length);
    await layout();
  }
  try {
    await page.goto(origin + start);
    await layout();
    const before = await details();
    await press('#bs-open');
    await layout();
    assert.equal(await $('#bs-files').evaluate(el => el.multiple), true);
    const many = Array.from({ length: 6 }, (_, i) => 'AFP  ' + (i + 1) + ' ng/mL');
    await selectImages(many);
    await $('#oc-msg').waitFor();
    assert.match(await $('#oc-msg').innerText(), /tối đa 5 ảnh/i);
    assert.equal(await $('#bs-read').isVisible(), false);
    assert.equal(await $('#bs-pages .bs-item').count(), 0);
    assert.deepEqual(await details(), before);
    await upload(many.slice(0, 5));
    assert.equal(await $('#bs-choose').isDisabled(), true);
    assert.equal(await $('#bs-cam').isDisabled(), true);
    await press('#bs-clear');
    await upload(['AFP  26,4 ng/mL', 'CEA    3,6    ng / mL']);
    assert.deepEqual(requests, [start]);
    await read('26,4', '3,6');
    await choose('CEA').check();
    await $('#bs-ok').check();
    await press('#bs-again');
    assert.deepEqual(await details(), before, 'Approval without insertion must not change the form');
    await press('#bs-clear');
    await upload(['AFP  26,4 ng/mL', 'CEA    24    ng / mL']);
    await read('26,4', '24');
    assert.deepEqual(await details(), before, 'Reading images changed the form before review');
    await choose('AFP').check();
    await choose('CEA').check();
    await $('#bs-ok').check();
    assert.equal(await $('#bs-insert').isEnabled(), true);
    await value('AFP').fill('26,4');
    assert.equal(await $('#bs-ok').isChecked(), false, 'Editing after confirmation must reset approval');
    assert.equal(await choose('AFP').isChecked(), false, 'Edited result must be checked again');
    assert.equal(await row('AFP').getByText(/Đã sửa/).isVisible(), true);
    assert.equal(await choose('CEA').isChecked(), true, 'Editing AFP must leave CEA selected');
    assert.equal(await $('#bs-insert').isDisabled(), true);
    await value('AFP').fill('26,4 ng/mL');
    assert.equal(await choose('AFP').isChecked(), false, 'Restoring text is not confirmation');
    assert.equal(await choose('CEA').isChecked(), true);
    await choose('AFP').check();
    assert.equal(await $('#bs-ok').isChecked(), false);
    assert.equal(await $('#bs-insert').isDisabled(), true);
    assert.deepEqual(await details(), before);
    await confirm();
    const inserted = await details();
    assert.equal(inserted.length, before.length + 2);
    assert.equal(inserted.find(r => r.key === 'AFP')?.value, '26,4 ng/mL');
    assert.match(inserted.find(r => r.key === 'CEA')?.value || '', /^24 ng\s*\/\s*ml$/i);

    // Keep an existing AFP and let the second batch add only a new CEA.
    const ceaIndex = inserted.findIndex(r => r.key === 'CEA');
    await $('.hcf-row').nth(ceaIndex).locator('[data-remove]').click();
    const prior = await details();
    await press('#bs-open');
    await press('#bs-cam');
    await press('#bs-shoot');
    assert.equal(await $('#bs-shoot').isVisible(), true);
    assert.equal(await page.evaluate(() => window.batchTest.track.readyState), 'live');
    await page.evaluate(() => window.batchTest.nextImage());
    await press('#bs-shoot');
    await layout();
    await press('#bs-finish');
    assert.deepEqual(await page.evaluate(() => [window.batchTest.calls, window.batchTest.track.readyState]), [1, 'ended']);
    await read('18,5', '7,8');
    assert.equal(await choose('AFP').isChecked(), false, 'Existing AFP was selected automatically');
    assert.equal(await choose('AFP').isDisabled(), true);
    assert.equal(await value('AFP').isDisabled(), true);
    await choose('CEA').check();
    assert.deepEqual(await details(), prior);
    await confirm();
    const final = await details();
    assert.deepEqual(final.filter(r => r.key !== 'CEA'), prior);
    assert.equal(final.filter(r => r.key === 'CEA').length, 1);
    assert.match(final.find(r => r.key === 'CEA').value, /^7[,.]8\s*ng\s*\/\s*ml$/i);

    // Headless Chrome keeps tabs visible even when another tab is active.
    // Simulate the Page Visibility transition with a pending photo.
    await press('#bs-open');
    await press('#bs-cam');
    await press('#bs-shoot');
    assert.match(await $('#bs-status').innerText(), /1\/5/);
    assert.equal(await page.evaluate(() => window.batchTest.track.readyState), 'live');
    const previous = await page.evaluate(() => window.batchTest.hiddenCount);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      try {
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
      } finally {
        delete document.hidden;
        delete document.visibilityState;
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
      }
    });
    assert.ok(await page.evaluate(() => window.batchTest.hiddenCount) > previous, 'The test page must enter the hidden state');
    await $('#oc-dialog').waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.batchTest.track.readyState), 'ended');
    assert.deepEqual(await details(), final, 'Backgrounding the camera must not write a result');
    await press('#bs-open');
    assert.equal(await $('#bs-pages .bs-item').count(), 0, 'Pending photos must be discarded');
    await press('#oc-close');
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, window.batchTest.violations]), [0, 0, 0]);
    assert.deepEqual(requests.sort(), [...assets.keys()].sort(), 'Expected just the demo and three static OCR files');
    assert.deepEqual(failures, []);
    assert.deepEqual(unexpected, []);
    assert.ok(recognized > 0, 'At least one new result must be parsed automatically');
    console.log('PASS', width, 'five-photo limit, multi-image OCR, individual recheck, duplicate protection, camera cleanup, local-only requests', {recognized, manual, lostDecimal});
  } catch (err) {
    console.error({ width, failures, requests: requests.length, lines: await $('#bs-review .bs-line').count().catch(() => 0) });
    throw err;
  } finally {
    await context.close();
  }
}

(async () => {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ channel: process.env.TEST_BROWSER || 'chrome', headless: true });
    for (const width of [390, 360, 1320]) await exercise(browser, origin, width);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
