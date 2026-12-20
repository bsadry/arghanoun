// Run with Node and playwright-core installed, using a local Chrome browser.
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
    await page.click('#loadPiano');
    await page.evaluate(() => pianoLoading);
    assert.equal(await page.evaluate(() => pianoBuffers.size), 65);
    await page.evaluate(() => {
      window.notes = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        notes.push([...pianoBuffers].find(([,buf]) => buf === this.buffer)?.[0]);
        return start.apply(this,args);
      };
      window.meter = ctx.createAnalyser();
      output.connect(meter);
      window.peak = () => {
        const samples = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return Math.max(...samples.map(Math.abs));
      };
    });
    for (const [octave, midi] of [[2,36],[4,60],[6,84]]) {
      while (await page.evaluate(() => baseMidi) !== midi) {
        await page.click(octave === 2 ? '#octDown' : '#octUp');
      }
      for (const [key, expected] of [['z',midi],['n',midi+9]]) {
        await page.keyboard.down(key);
        await page.waitForTimeout(220);
        const [note, level] = await page.evaluate(() => [notes.pop(), peak()]);
        await page.keyboard.up(key);
        await page.waitForTimeout(680);
        const tail = await page.evaluate(() => peak());
        console.log({note, level, tail});
        assert.equal(note, expected);
        assert(level > 0.001 && level < 1 && tail < 0.001);
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: offline, 65 buffers, 6 sample voices, no network requests');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
