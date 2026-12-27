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
    const options = form.split('name: coat')[1].split('- $formkit:')[0];
    const ids = [...options.matchAll(/, value: ([\w-]+) }/g)]
      .map((m) => m[1]).filter((name) => !name.startsWith('random'));
    assert.equal(ids.length, 18);
    for (const [index, id] of ids.entries()) {
      await page.unrouteAll();
      await mock(page, 'data-coat="' + id + '" data-scale="' + (index % 2 ? 1.6 : 0.6) + '"');
      const result = await page.evaluate((index) => {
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
        reset();
        const paragraph = document.querySelector('p');
        paragraph.style.cssText =
          'position:absolute;left:350px;top:390px;width:500px;margin:0;font:20px/40px sans-serif';
        pointer(410);
        frames(140);
        if (host.dataset.reading !== 'hover' || host.dataset.state !== 'sit')
          throw Error('Pet did not sit beside the text: ' + host.dataset.state);
        const canvas = host.shadowRoot.querySelector('canvas');
        const bounds = canvas.getBoundingClientRect();
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        let visible = 0;
        for (let i = 3; i < pixels.length; i += 4) {
          if (pixels[i] < 40) continue;
          const x = bounds.left + ((i >> 2) % canvas.width);
          if (x >= 350) throw Error('Pet overlaps the text column');
          if (x >= 0) visible++;
        }
        if (visible < 300) throw Error('Pet left viewport');
        getSelection().selectAllChildren(paragraph);
        document.dispatchEvent(new Event('selectionchange'));
        pointer(900);
        frames(240);
        if (host.dataset.reading !== 'selection' || canvas.hidden || !ball.hidden)
          throw Error('Pet disappeared while reading');
        getSelection().removeAllRanges();
        document.dispatchEvent(new Event('selectionchange'));
        frames(100);
        const final = canvas.getBoundingClientRect();
        if (host.dataset.reading || canvas.hidden || Math.abs(final.x + final.width / 2 - 900) > 110)
          throw Error('Pet did not return after reading');

        // Hover only. Click during the grace period, at wake-up, or after
        // redirecting the pet in the middle of its return.
        reset();
        pointer(410);
        frames(index % 3 === 0 ? 360 : 140);
        if (host.dataset.reading !== 'hover' || !getSelection().isCollapsed)
          throw Error('Expected hover without selection');
        const position = () => {
          const rect = canvas.getBoundingClientRect();
          return rect.left + rect.width / 2;
        };
        pointer(index % 3 === 2 ? 80 : 1040);
        const delay = [8, 1, 18][index % 3];
        frames(delay);
        const start = position();
        const button = Math.floor(index / 3) % 3;
        let previous = start;
        let maxStep = 0;
        let pawAt = null;
        for (let i = 0; i < 75; i++) {
          if (i === 0) pointer(1040, 'pointerdown', button, [1, 4, 2][button]);
          else if (i === 1) pointer(1040, 'pointerup', button);
          else frames(1);
          const current = position();
          maxStep = Math.max(maxStep, Math.abs(current - previous));
          if (host.dataset.state === ['pawLeft', 'pawBoth', 'pawRight'][button] && pawAt === null)
            pawAt = current;
          previous = current;
        }
        if (
          start > 650 ||
          maxStep > 90 ||
          pawAt === null ||
          Math.abs(pawAt - 1040) > 115 ||
          Math.abs(previous - 1040) > 115 ||
          !ball.hidden ||
          canvas.hidden
        )
          throw Error('Hover return failed: ' + JSON.stringify({ start, maxStep, pawAt, previous }));
        return { coat: host.dataset.coat, states: [...states] };
      }, index);
      assert.equal(result.coat, id);
      for (const action of ['walk', 'run', 'idle', 'sit', 'lieDown', 'sleep', 'wake',
        'pawLeft', 'pawRight', 'pawBoth', 'stretch', 'roll', 'purr360', 'spinFall'])
        assert(result.states.includes(action), id + ' missing ' + action + ' (' + result.states + ')');
      assert.deepEqual(errors, []);
    }
    console.log('PASS 18 pets × 14 motion states, yarn, selection return and smooth hover-click return');
  } finally {
    await browser.close();
  }
})();
