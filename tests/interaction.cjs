// Run after gradlew bundleCursor, with playwright-core and Chromium installed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const script = path.resolve('build/generated/cursor/cat-cursor.js');
const url = 'http://cursor.test/';
async function mock(page, attrs = '') {
  await page.route(url + '**', (r) =>
    r.request().url() === url + 'cursor.js'
      ? r.fulfill({ path: script, contentType: 'application/javascript' })
      : r.fulfill({
          contentType: 'text/html',
          body:
            '<!doctype html><meta charset="utf-8">' +
            '<script defer src="/cursor.js" ' +
            attrs +
            '></script><body style="min-height:3000px">' +
            '<a href="/post" target="_blank">Open a post</a> <input><p>Text for selection and copy</p>' +
            '<canvas id="other"></canvas><div data-lightbox aria-hidden="true"></div></body>',
        }),
  );
  await page.goto(url);
}
async function interactions(browser) {
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(3500);
  await mock(p, 'data-pointer="dot"');
  const host = p.locator('#halo-cat-cursor');
  const ball = host.locator('canvas').nth(1);
  const state = async (s) =>
    p.waitForFunction((s) => document.querySelector('#halo-cat-cursor')?.dataset.state === s, s);
  const move = (x, y) => p.mouse.move(x, y, { steps: 6 });
  await move(460, 320);
  await move(840, 480);
  await state('run');
  await state('idle');
  assert(await p.evaluate(() => getComputedStyle(document.body).cursor.includes('data:image')));
  for (const [button, pose] of [
    ['left', 'pawLeft'],
    ['right', 'pawRight'],
    ['middle', 'pawBoth'],
  ]) {
    await p.mouse.click(840, 480, { button });
    await state(pose);
    if (button === 'middle') await p.keyboard.press('Escape'); // exit native auto-scroll
    await state('idle');
  }
  await p.mouse.down();
  await move(620, 350);
  await ball.waitFor({ state: 'visible' });
  await state('stretch');
  await p.mouse.up();
  await ball.waitFor({ state: 'hidden' });
  await p.mouse.down();
  await move(720, 410);
  await p.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel')));
  await ball.waitFor({ state: 'hidden' });
  await p.mouse.up();
  await p.locator('input').fill('test');
  await state('hidden');
  await p.locator('input').blur();
  await p.locator('p').evaluate((el) => getSelection().selectAllChildren(el));
  await move(82, 72);
  await p.locator('#halo-cat-cursor[data-reading=selection]').waitFor();
  assert(await host.locator('canvas').first().isVisible());
  assert.equal(await ball.isVisible(), false);
  assert.equal(await p.evaluate(() => getSelection().toString()), 'Text for selection and copy');
  await p.evaluate(() => getSelection().removeAllRanges());
  await move(580, 340);
  await p.locator('[data-lightbox]').evaluate((el) => el.setAttribute('aria-hidden', 'false'));
  await state('hidden');
  await p.locator('[data-lightbox]').evaluate((el) => el.setAttribute('aria-hidden', 'true'));
  await move(430, 290);
  await p.mouse.wheel(0, 420);
  await state('roll');
  assert(await p.evaluate(() => scrollY > 0));
  await p.waitForFunction(
    () => document.querySelector('#halo-cat-cursor').dataset.state === 'sleep',
    null,
    { timeout: 12000 },
  );
  await move(860, 410);
  await p.waitForFunction(() =>
    ['wake', 'walk', 'run'].includes(document.querySelector('#halo-cat-cursor').dataset.state),
  );
  await state('idle');
  await p.evaluate(() => scrollTo(0, 0));
  const [popup] = await Promise.all([
    p.context().waitForEvent('page'),
    p.locator('a').click({ button: 'middle' }),
  ]);
  await popup.close();
  assert.equal(await p.evaluate(() => document.querySelector('#other').width), 300);
  assert.deepEqual(errors, []);
  await p.close();
  console.log(
    'PASS interaction, paw buttons, drag, roll, sleep, wake, selection, lightbox, middle click',
  );
}
module.exports = { mock, interactions };
if (require.main === module)
  (async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
      await interactions(browser);
    } finally {
      await browser.close();
    }
  })();
