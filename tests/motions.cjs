// Drive the built cursor with a deterministic animation clock, including frame throttling.
const { chromium } = require('playwright-core');
const { mock } = require('./interaction.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.text().includes('[CatCursor]')) errors.push(m.text());
    });
    await page.addInitScript(() => {
      const pending = new Map();
      let now = 0, id = 0;
      window.requestAnimationFrame = (fn) => pending.set(++id, fn) && id;
      window.cancelAnimationFrame = (key) => pending.delete(key);
      performance.now = () => now;
      window.nextFrame = () => {
        now += 1000 / 60;
        const callbacks = [...pending.values()];
        pending.clear();
        for (const fn of callbacks) fn(now);
      };
    });
    const form = fs.readFileSync('src/main/resources/extensions/settings.yaml', 'utf8');
    const ids = [...form.split('name: size')[0].matchAll(/, value: (\w+) }/g)]
      .map((m) => m[1]).filter((name) => name !== 'random');
    assert.equal(ids.length, 18);
    for (const [index, id] of ids.entries()) {
      await page.unrouteAll();
      await mock(page, 'data-coat="' + id + '" data-scale="' + (index % 2 ? 1.6 : 0.6) + '"');
      const result = await page.evaluate(() => {
        const host = document.getElementById('halo-cat-cursor');
        const ball = host.shadowRoot.querySelectorAll('canvas')[1];
        const states = new Set();
        function frames(n) {
          for (let i = 0; i < n; i++) {
            nextFrame();
            states.add(host.dataset.state);
          }
        }
        function pointer(x, type = 'pointermove', button = 0, buttons = 0) {
          document.body.dispatchEvent(new PointerEvent(type, {
            clientX: x, clientY: 410, isPrimary: true, pointerType: 'mouse',
            button, buttons, bubbles: true,
          }));
          frames(1);
        }
        function reset() {
          window.dispatchEvent(new PointerEvent('pointercancel'));
        }
        pointer(360);
        for (let i = 0; i < 25; i++) pointer(360 + i * 20);
        frames(380);
        pointer(865);
        frames(120);
        for (const button of [0, 1, 2]) {
          pointer(865, 'pointerdown', button, [1, 4, 2][button]);
          pointer(865, 'pointerup', button);
          frames(42);
        }
        pointer(865, 'pointerdown', 0, 1);
        pointer(660, 'pointermove', 0, 1);
        frames(30);
        if (ball.hidden) throw Error('Missing ball');
        pointer(660, 'pointerup');
        frames(66);
        if (!ball.hidden) throw Error('Ball never faded');
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 440 }));
        frames(60);
        for (const [length, steps] of [[100, 13], [220, 7]]) {
          reset();
          pointer(480);
          for (let stroke = 0; stroke < 6; stroke++)
            for (let i = 1; i <= steps; i++)
              pointer(480 + length * (stroke % 2 ? 1 - i / steps : i / steps));
          frames(12);
        }
        return { coat: host.dataset.coat, states: [...states] };
      });
      assert.equal(result.coat, id);
      for (const action of ['walk', 'run', 'idle', 'sit', 'lieDown', 'sleep', 'wake',
        'pawLeft', 'pawRight', 'pawBoth', 'stretch', 'roll', 'purr360', 'spinFall'])
        assert(result.states.includes(action), id + ' missing ' + action + ' (' + result.states + ')');
      assert.deepEqual(errors, []);
    }
    console.log('PASS 18 pets × 14 motion states, yarn release and fade');
  } finally {
    await browser.close();
  }
})();
