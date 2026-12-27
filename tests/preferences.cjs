const { chromium } = require('playwright-core');
const { mock } = require('./interaction.cjs');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' });
    p.setDefaultTimeout(4000);
    await mock(p, 'data-coat="random" data-pointer="dot"');
    const host = p.locator('#halo-cat-cursor'),
      button = host.locator('button');
    const coat = await host.getAttribute('data-coat');
    await p.mouse.move(450, 200);
    assert.equal(await host.getAttribute('data-state'), 'hidden');
    await button.focus();
    await p.keyboard.press('Enter');
    await p.mouse.move(470, 220);
    await host.locator('canvas').first().waitFor({ state: 'visible' });
    await button.click();
    await p.reload();
    await p.mouse.move(550, 380);
    assert.equal(await host.getAttribute('data-state'), 'hidden');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    const nextCoat = await host.getAttribute('data-coat');
    assert.notEqual(nextCoat, coat);
    await button.click();
    await p.mouse.move(580, 390);
    assert.equal(await host.getAttribute('data-coat'), nextCoat);
    await p.addScriptTag({ url: '/cursor.js' });
    assert.equal(await host.count(), 1);
    assert.equal(await host.getAttribute('data-coat'), nextCoat);
    await host.evaluate((el) => el.remove());
    assert.equal(
      await p.evaluate(() => document.documentElement.classList.contains('halo-cat-laser')),
      false,
    );
    await p.close();

    const touch = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } };
    const off = await b.newPage(touch);
    await mock(off);
    assert.equal(await off.locator('#halo-cat-cursor').count(), 0);
    await off.close();
    const mobile = await b.newPage(touch);
    await mock(mobile, 'data-mobile="true" data-toggle="false"');
    const m = mobile.locator('#halo-cat-cursor');
    assert.equal(await m.locator('button').count(), 0);
    await mobile.touchscreen.tap(168, 340);
    await m.locator('canvas').first().waitFor({ state: 'visible', timeout: 3000 });
    const cdp = await mobile.context().newCDPSession(mobile);
    for (const y of [680, 550, 460, 310, 0]) {
      const type = y === 680 ? 'touchStart' : y === 0 ? 'touchEnd' : 'touchMove';
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 220, y }] : [] });
    }
    await mobile.waitForFunction(() => scrollY > 0);
    assert.equal(await m.getAttribute('data-state'), 'hidden');
    console.log(
      'PASS reduced motion, keyboard, pause persistence, cleanup, touch opt-in / tap / swipe',
    );
  } finally {
    await b.close();
  }
})();
