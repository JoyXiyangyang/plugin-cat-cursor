const { chromium } = require('playwright-core');
const { mock } = require('./interaction.cjs');
const assert = require('node:assert/strict');
const cats = [
  'black',
  'orange',
  'white',
  'tabby',
  'tuxedo',
  'calico',
  'british',
  'american',
  'siamese',
  'ragdoll',
  'maine',
  'bengal',
];
const others = ['dog', 'pug', 'dachshund', 'hamster', 'rabbit', 'fox'];
const all = [...cats, ...others];
const groups = [
  ['random', 'coat', cats, 'dog'],
  ['random-other', 'coat.other', others, 'ragdoll'],
  ['random-all', 'coat.all', all, 'constructor'],
];

async function choices(browser) {
  const form = require('node:fs').readFileSync('src/main/resources/extensions/settings.yaml', 'utf8');
  const options = form.split('name: coat')[1].split('- $formkit:')[0];
  const values = Array.from(options.matchAll(/, value: ([\w-]+) }/g), (m) => m[1]);
  assert.deepEqual(values, [...groups.map(([id]) => id), ...all]);
  const timing = form.split('name: randomMode')[1].split('- $formkit:')[0];
  assert.match(timing, /value: page\s+options:/);
  assert.match(timing, /value: session/);
  const p = await browser.newPage();
  const get = () => p.locator('#halo-cat-cursor').getAttribute('data-coat', { timeout: 2000 });
  async function select(id, timing) {
    await p.unrouteAll();
    const mode = timing ? ' data-random-mode="' + timing + '"' : '';
    await mock(p, 'data-coat="' + id + '"' + mode);
  }
  await p.addInitScript(() => {
    Math.random = () => Number(sessionStorage.getItem('sample'));
  });
  for (const [mode, key, ids, invalid] of groups) {
    await select(mode);
    for (const [i, id] of ids.entries()) {
      await p.evaluate(([value, key, invalid]) => {
        sessionStorage.setItem('sample', String(value));
        sessionStorage.setItem('halo-cat-cursor.' + key, invalid);
      }, [(i + 0.5) / ids.length, key, invalid]);
      await p.reload();
      assert.equal(await get(), id, mode + ' -> ' + id);
    }
    // The same draw must still give a different pet on every navigation.
    await p.evaluate(() => sessionStorage.setItem('sample', '0'));
    await p.goto('http://cursor.test/post');
    assert.equal(await get(), ids[0]);
    await p.reload();
    assert.equal(await get(), ids[1]);
    await p.goBack();
    assert.equal(await get(), ids[0]);
    await p.goForward();
    assert.equal(await get(), ids[1]);

    // Neither page activation on initial load nor a jump within a post is a new page.
    await p.evaluate(() => {
      dispatchEvent(new PageTransitionEvent('pageshow'));
      history.pushState(null, '', '#comments');
      history.replaceState({ open: true }, '', '#comments');
      document.body.append(document.createElement('section'));
    });
    assert.equal(await get(), ids[1]);
    await p.evaluate(() => {
      history.pushState(null, '', '/archives/next');
      document.body.append(document.createElement('article'));
      dispatchEvent(new PopStateEvent('popstate'));
    });
    assert.equal(await get(), ids[0]);
    await p.evaluate(() => {
      history.replaceState(null, '', '?page=2');
      document.body.append(document.createElement('article'));
    });
    assert.equal(await get(), ids[1]);

    // Restore a frozen document whose cached pet is older than the last draw.
    await p.evaluate(([key, last]) => {
      dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      sessionStorage.setItem('halo-cat-cursor.' + key, last);
      dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    }, [key, ids[0]]);
    assert.equal(await get(), ids[1]);
    assert.equal(await p.evaluate((key) => sessionStorage.getItem('halo-cat-cursor.' + key), key), ids[1]);
    await p.mouse.move(300, 200);
    await p.locator('#halo-cat-cursor canvas').first().waitFor({ state: 'visible' });

    await select(mode, 'session');
    await p.reload();
    assert.equal(await get(), ids[1]);
    await p.goto('http://cursor.test/post');
    assert.equal(await get(), ids[1]);
    await p.evaluate(() => history.pushState(null, '', '/another'));
    assert.equal(await get(), ids[1]);
  }
  for (const id of [...all, 'missing', 'constructor', '__proto__', 'toString']) {
    await select(id);
    assert.equal(await get(), all.includes(id) ? id : 'black');
    await p.evaluate(() => history.pushState(null, '', '/next'));
    assert.equal(await get(), all.includes(id) ? id : 'black');
  }
  // The three last picks must remain independent of fixed overrides.
  for (const [mode, , ids] of groups) {
    await select(mode, 'session');
    assert.equal(await get(), ids[1]);
    await select(mode, 'page');
    assert.equal(await get(), ids[0]);
  }
  await p.close();
  const fresh = await browser.newPage();
  await fresh.addInitScript(() => {
    Math.random = () => 0.31;
  });
  await mock(fresh, 'data-coat="random"');
  assert.equal(await fresh.locator('#halo-cat-cursor').getAttribute('data-coat'), 'tabby');
  await fresh.close();
  const restricted = await browser.newPage();
  await restricted.addInitScript(() =>
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new Error('blocked');
      },
    }),
  );
  for (const [mode, , ids] of groups) {
    await restricted.unrouteAll();
    await mock(restricted, 'data-coat="' + mode + '"');
    assert(ids.includes(await restricted.locator('#halo-cat-cursor').getAttribute('data-coat')));
  }
  await restricted.close();
  console.log('PASS 18 fixed, 12/6/18 random, reload, history, partial navigation, restore, session, storage');
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await choices(b);
  } finally {
    await b.close();
  }
})();
