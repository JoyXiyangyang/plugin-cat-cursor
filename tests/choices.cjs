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
  const options = form.split('name: coat')[1].split('name: size')[0];
  const values = Array.from(options.matchAll(/, value: ([\w-]+) }/g), (m) => m[1]);
  assert.deepEqual(values, [...groups.map(([id]) => id), ...all]);
  const p = await browser.newPage();
  const get = () => p.locator('#halo-cat-cursor').getAttribute('data-coat', { timeout: 2000 });
  async function select(id) {
    await p.unrouteAll();
    await mock(p, 'data-coat="' + id + '"');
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
    const first = await get();
    await p.evaluate(() => sessionStorage.setItem('sample', '0'));
    await p.goto('http://cursor.test/post');
    assert.equal(await get(), first);
    await p.reload();
    assert.equal(await get(), first);
    await p.goBack();
    assert.equal(await get(), first);
    await p.goForward();
    assert.equal(await get(), first);
  }
  for (const id of [...all, 'missing', 'constructor', '__proto__', 'toString']) {
    await select(id);
    assert.equal(await get(), all.includes(id) ? id : 'black');
  }
  // The three last picks must remain independent of fixed overrides.
  for (const [mode, , ids] of groups) {
    await select(mode);
    assert.equal(await get(), ids.at(-1));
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
  console.log('PASS 21 settings, 18 fixed, 12/6/18 random, invalid ids, per-pool memory, storage');
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await choices(b);
  } finally {
    await b.close();
  }
})();
