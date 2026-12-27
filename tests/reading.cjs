const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mock } = require('./interaction.cjs');

async function reading(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 740 } });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const host = page.locator('#halo-cat-cursor');
  const pet = host.locator('canvas').first();
  const ball = host.locator('canvas').last();
  const paragraph = page.locator('p');
  const mode = (value) =>
    page.waitForFunction(
      (expected) =>
        (document.querySelector('#halo-cat-cursor').dataset.reading ?? null) === expected,
      value,
    );
  const settle = () =>
    page.waitForFunction(() =>
      ['sit', 'lieDown', 'sleep'].includes(
        document.querySelector('#halo-cat-cursor').dataset.state,
      ),
    );

  async function setup(attrs) {
    await page.unrouteAll();
    await mock(page, attrs);
    await paragraph.evaluate((p) => {
      p.style.cssText = 'margin:245px auto 0;width:min(500px,96%);font:20px/36px sans-serif';
      p.innerHTML = '停留在这段文字上，试试看。<br>现在可以选择第二行的内容。';
    });
    return paragraph.boundingBox();
  }

  // Verify actual rendered pixels, since the transparent canvas is much larger than the pet.
  async function checkClear() {
    assert(await pet.isVisible());
    const result = await pet.evaluate((canvas) => {
      const box = document.querySelector('p').getBoundingClientRect();
      const bounds = canvas.getBoundingClientRect();
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let visible = 0,
        overlap = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 40) continue;
        const x = bounds.x + (((i >> 2) % canvas.width) * bounds.width) / canvas.width;
        const y = bounds.y + (Math.floor((i >> 2) / canvas.width) * bounds.height) / canvas.height;
        if (x >= 0 && y >= 0 && x < innerWidth && y < innerHeight) visible++;
        if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) overlap++;
      }
      return { visible, overlap };
    });
    assert(result.visible > 300, JSON.stringify(result));
    assert.equal(result.overlap, 0);
  }

  const rect = await setup('data-coat="maine" data-scale="1.6" data-pointer="dot"');
  const y = rect.y + 18;
  await page.mouse.move(rect.x + rect.width - 12, y);
  await settle();
  assert.equal(await host.getAttribute('data-reading'), null, 'empty part of line');
  await page.mouse.move(rect.x + 25, y);
  await mode('hover');
  await settle();
  await checkClear();
  assert.equal(
    await page.evaluate(() => document.documentElement.classList.contains('halo-cat-laser')),
    false,
  );
  await page.mouse.down();
  await page.mouse.move(rect.x + 222, y + 36, { steps: 15 });
  await mode('selection');
  assert.equal(await ball.isVisible(), false);
  await page.mouse.up();
  const selection = () => page.evaluate(() => getSelection().toString());
  const selected = await selection();
  assert(selected.includes('第二行'), selected);
  await page.mouse.move(905, 540);
  assert.equal(await selection(), selected);
  assert.equal(await host.getAttribute('data-reading'), 'selection');
  await checkClear();
  await page.mouse.wheel(0, 100);
  await page.waitForFunction(() => scrollY > 0);
  assert.equal(await selection(), selected);
  assert.equal(await host.getAttribute('data-reading'), 'selection');
  await page.mouse.click(905, 540);
  await mode(null);
  await page.waitForFunction(() =>
    ['run', 'walk', 'wake'].includes(document.querySelector('#halo-cat-cursor').dataset.state),
  );
  assert.equal(await selection(), '');
  await page.mouse.move(780, 570);
  await page.mouse.down();
  await page.mouse.move(675, 570, { steps: 6 });
  await ball.waitFor({ state: 'visible' });
  await page.mouse.up();

  // Narrow columns leave no side gutter. Fall back above or below the paragraph.
  await page.setViewportSize({ width: 390, height: 720 });
  const narrow = await setup('data-coat="fox" data-scale="1.3"');
  await page.mouse.move(narrow.x + 110, narrow.y + 17);
  await mode('hover');
  await settle();
  await checkClear();
  await paragraph.evaluate((p) => getSelection().selectAllChildren(p));
  await mode('selection');
  await page.evaluate(() => getSelection().removeAllRanges());
  await mode('hover');
  await page.mouse.move(350, 610);
  await mode(null);
  await paragraph.evaluate((p) => {
    p.style.cssText = 'position:fixed;inset:0;margin:0;overflow:hidden;font:20px/36px sans-serif';
    p.textContent = '跨屏选区测试。'.repeat(140);
    getSelection().selectAllChildren(p);
  });
  await mode('selection');
  await page.waitForFunction(
    () =>
      document.querySelector('#halo-cat-cursor').shadowRoot.querySelector('canvas').style
        .opacity === '0.16',
  );
  assert(await pet.isVisible());
  await page.evaluate(() => getSelection().removeAllRanges());
  await paragraph.evaluate((p) => {
    p.style.cssText = 'margin:245px auto 0;width:96%;font:20px/36px sans-serif';
    p.textContent = '鼠标回到文字上';
  });
  await page.mouse.move(narrow.x + 20, narrow.y + 17);
  await mode('hover');
  assert.equal(await pet.evaluate((c) => c.style.opacity), '');
  await host.locator('button').click();
  assert.equal(await host.getAttribute('data-state'), 'hidden');
  assert.equal(await host.getAttribute('data-reading'), null);
  await host.locator('button').click();

  const old = await setup('data-reading="false"');
  await page.mouse.move(old.x + 20, old.y + 17);
  await settle();
  assert.equal(await host.getAttribute('data-reading'), null);
  await paragraph.evaluate((p) => getSelection().selectAllChildren(p));
  await pet.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    'PASS hover, visible clear margins, drag selection, scroll, return, narrow viewport, pause, opt-out',
  );
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await reading(browser);
  } finally {
    await browser.close();
  }
})();
