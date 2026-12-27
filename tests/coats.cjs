const { chromium } = require('playwright-core');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 1230 },
      deviceScaleFactor: 1,
    });
    const code = fs.readFileSync('build/generated/cursor/cat-cursor.js', 'utf8');
    const before = code.indexOf('const options = document.currentScript.dataset;');
    assert(before > 0);
    await page.addScriptTag({
      content:
        code.slice(0, before) +
        'window.renderTest={CatRig,drawPet,clips:engine.CatClips.clips,coatIds,catIds,selectPet};})();',
    });
    // Compare with the engine's separate rim pass switched off. Checking the
    // palette alone would also flag intentional marks such as the pug's curl.
    const checks = await page.evaluate(() => {
      const { CatRig, drawPet, clips, coatIds, selectPet } = window.renderTest;
      const c = document.createElement('canvas');
      c.width = c.height = 440;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      let count = 0;
      for (const id of coatIds) {
        selectPet(id);
        for (const [action, yaw, scale] of [
          ['idle', 0.1, 0.7],
          ['run', -1.3, 1.6],
          ['walk', 2.7, 1.3],
          ['sleep', -0.75, 1],
        ]) {
          const options = { x: 220, y: 260, scale, fx: false, shadow: false };
          function pixels(draw) {
            const pose = clips[action].pose(0.36);
            pose.root.yaw += yaw;
            ctx.clearRect(0, 0, c.width, c.height);
            draw(ctx, pose, options);
            return new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer);
          }
          const actual = pixels(drawPet);
          const reference = pixels((ctx, pose, options) =>
            CatRig.draw(ctx, pose, { ...options, rim: id === 'black' }),
          );
          if (actual.some((pixel, i) => pixel !== reference[i]))
            throw Error('unexpected internal contour ' + [id, action, scale]);
          count++;
        }
      }
      // At high DPI the old face decal left a thin brown wedge below the
      // far ear. Inspect the same cheek relative to the moving head.
      selectPet('siamese');
      function darkCheekPixels(yaw) {
        const pose = clips.idle.pose(0.36);
        pose.root.yaw += yaw;
        ctx.clearRect(0, 0, c.width, c.height);
        const scale = 1.6 * 2;
        const bones = drawPet(ctx, pose, { x: 220, y: 284, scale, fx: false, shadow: false });
        const head = CatRig.project(bones.head);
        const { data } = ctx.getImageData(220 + head.x * scale, 284 + head.y * scale, 90, 30);
        let dark = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 3] > 200 && data[i] < 130) dark++;
        return dark;
      }
      if (darkCheekPixels(0.1) < 1000 || darkCheekPixels(2.1) > 3)
        throw Error('Siamese mask missing or leaking onto the back of the head');
      return count;
    });
    assert.equal(checks, 18 * 4);
    console.log('PASS', checks, 'internal contour checks and Siamese mask occlusion');
    const result = await page.evaluate(() => {
      const { drawPet, clips, coatIds, catIds, selectPet } = window.renderTest;
      const names = [
        '黑猫',
        '橘猫',
        '白猫',
        '狸花',
        '奶牛',
        '三花',
        '英短蓝猫',
        '美短银虎斑',
        '暹罗猫',
        '布偶猫',
        '缅因猫',
        '孟加拉豹猫',
        '棕色小狗',
        '巴哥犬',
        '腊肠犬',
        '金丝熊',
        '灰兔',
        '赤狐',
      ];
      const c = document.createElement('canvas'),
        ctx = c.getContext('2d', { willReadFrequently: true });
      c.width = c.height = 440;
      const hashes = new Set();
      let frames = 0;
      const scenes = [
        ['idle', 0],
        ['walk', 1.55],
        ['run', Math.PI],
        ['pawLeft', -0.6],
        ['sleep', 0.75],
        ['stretch', -0.7],
        ['pawRight', 0.6],
        ['pawBoth', 0],
        ['roll', 1.3],
        ['sit', -1.1],
        ['lieDown', 0.8],
        ['wake', 0],
        ['purr360', 0],
        ['spinFall', -0.38],
      ];
      const sheet = document.createElement('canvas');
      sheet.width = 1200;
      sheet.height = 1230;
      document.body.style.margin = 0;
      document.body.append(sheet);
      const pen = sheet.getContext('2d');
      pen.fillStyle = '#f8f5ef';
      pen.fillRect(0, 0, sheet.width, sheet.height);
      pen.font = 'bold 27px Microsoft YaHei,sans-serif';
      pen.fillStyle = '#342922';
      pen.fillText('猫猫光标   /   12 款猫咪', 38, 54);
      pen.fillText('其他宠物   /   6 款', 38, 778);
      function render(id, action, yaw, scale) {
        selectPet(id);
        const pose = clips[action].pose(0.36);
        pose.root.yaw += yaw;
        if (action === 'idle' && yaw !== 0 && !['hamster', 'rabbit'].includes(id)) {
          pose.tail.side = catIds.includes(id) ? -1.49 : -1.1;
          pose.tail.lift = 0.12;
          pose.tail.curlUp = catIds.includes(id) ? 1.03 : 0.6;
          pose.tail.curlSide = 0;
          pose.tail.ground = 0;
        }
        ctx.clearRect(0, 0, 440, 440);
        drawPet(ctx, pose, { x: 220, y: 260, scale, fx: false });
      }
      const icons = [];
      const icon = document.createElement('canvas');
      icon.width = icon.height = 168;
      const iconPen = icon.getContext('2d');
      for (const [i, id] of coatIds.entries()) {
        for (const size of [0.6, 0.7, 1, 1.3, 1.6])
          for (const [action, yaw] of scenes) {
            if (!clips[action]) throw Error(action);
            render(id, action, yaw, size);
            const data = ctx.getImageData(0, 0, 440, 440).data;
            let pixels = 0;
            for (let j = 3; j < data.length; j += 4)
              if (data[j] > 127) {
                pixels++;
                const x = (j >> 2) % 440,
                  y = Math.floor(j / 1760);
                if (Math.abs(x - 220) > 149 * size || Math.abs(y - 260 + 40 * size) > 149 * size)
                  throw Error('clipped ' + [id, action, size]);
              }
            if (pixels < 300) throw Error('blank ' + [id, action]);
            frames++;
          }
        const cat = catIds.includes(id);
        const colCount = cat ? 4 : 3;
        const index = cat ? i : i - catIds.length;
        const width = 1160 / colCount;
        const row = Math.floor(index / colCount);
        const col = index % colCount;
        const x = 25 + col * width;
        const y = (cat ? 84 : 798) + row * 216;
        const light = (col + row) % 2 === 0;
        pen.fillStyle = light ? '#ffe3b8' : '#29323c';
        pen.beginPath();
        pen.roundRect(x, y, width - 11, 204, 20);
        pen.fill();
        render(id, 'idle', -0.08, 1.31);
        hashes.add(c.toDataURL());
        iconPen.clearRect(0, 0, 168, 168);
        iconPen.drawImage(c, 84 - 220, 134 - 260);
        icons.push({ id, name: names[i], cat, icon: icon.toDataURL() });
        pen.drawImage(c, x + width * 0.24 - 220, y + 136 - 260);
        render(id, 'walk', 1.24, 1.24);
        pen.drawImage(c, x + width * 0.71 - 220, y + 136 - 260);
        pen.fillStyle = light ? '#463021' : '#fff2da';
        pen.font = 'bold 18px Microsoft YaHei,sans-serif';
        pen.textAlign = 'center';
        pen.fillText(names[i], x + (width - 11) / 2, y + 180);
      }
      return { frames, distinct: hashes.size, icons };
    });
    assert.equal(result.distinct, 18);
    assert.equal(result.frames, 18 * 5 * 14);
    console.log('PASS', result.frames, 'frames,', result.distinct, 'distinct pets');
    fs.mkdirSync('docs', { recursive: true });
    await page.screenshot({ path: 'docs/pets.png' });
    const read = (path) => fs.readFileSync(path, 'utf8');
    const demo = read('docs/preview.template.html')
      .replace('{{PETS}}', () => JSON.stringify(result.icons))
      .replace('{{LOGO}}', () => read('src/main/resources/logo.svg'))
      .replace(
        '{{LICENSE}}',
        () =>
          read('LICENSE') +
          '\n' +
          read('vendor/catcursor/LICENSE') +
          '\n' +
          read('vendor/catcursor/NOTICE.md'),
      )
      .replace('{{BUNDLE}}', () => code);
    fs.mkdirSync('build/distributions', { recursive: true });
    const preview = 'build/distributions/cat-cursor-preview.html';
    fs.writeFileSync(preview, demo);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(3500);
    await page.goto(require('node:url').pathToFileURL(preview).href);
    for (const [i, pet] of result.icons.entries()) {
      if (i === 12) await page.locator('#others').click();
      await page.locator('#picker button').nth(i).click();
      assert.equal(await page.locator('#halo-cat-cursor').getAttribute('data-coat'), pet.id);
      assert.equal(await page.locator('#halo-cat-cursor').count(), 1);
      await page.locator('#halo-cat-cursor canvas').first().waitFor({ state: 'visible' });
    }
    await page.locator('#theme').click();
    await page.locator('#pointer').click();
    await page.locator('#size').selectOption('1');
    await page.locator('#size').focus();
    await page.mouse.move(320, 220);
    await page.mouse.down();
    await page.locator('#play').dispatchEvent('pointerleave', { pointerType: 'mouse' });
    await page.mouse.move(600, 260, { steps: 15 });
    await page.locator('#halo-cat-cursor canvas').last().waitFor({ state: 'visible' });
    await page.mouse.up();
    await page.locator('#cats').click();
    await page.locator('#picker button').first().click();
    assert.equal(await page.locator('#halo-cat-cursor').getAttribute('data-coat'), 'black');
    const sample = await page.locator('#sample').boundingBox();
    await page.mouse.move(sample.x + 18, sample.y + 16);
    await page.locator('#halo-cat-cursor[data-reading=hover]').waitFor();
    await page.mouse.down();
    await page.mouse.move(sample.x + 157, sample.y + 48, { steps: 12 });
    await page.mouse.up();
    await page.locator('#halo-cat-cursor[data-reading=selection]').waitFor();
    await page.mouse.click(600, 210);
    await page.locator('#halo-cat-cursor:not([data-reading])').waitFor();
    assert.equal(await page.evaluate(() => getSelection().isCollapsed), true);
    await page.locator('#reading').click();
    assert.equal(await page.locator('#live').getAttribute('data-reading'), 'false');
    await page.locator('#reading').click();
    assert.equal(await page.locator('#live').getAttribute('data-reading'), 'true');
    const random = page.locator('#random');
    const active = () => page.locator('#halo-cat-cursor').getAttribute('data-coat');
    for (const mode of ['random', 'random-other', 'random-all']) {
      const pool = result.icons.filter((pet) => mode === 'random-all' || pet.cat === (mode === 'random'));
      await random.selectOption(mode);
      const first = await active();
      assert(pool.some((pet) => pet.id === first));
      await page.reload();
      assert.equal(await random.inputValue(), mode);
      const next = await active();
      assert.notEqual(next, first);
      assert(pool.some((pet) => pet.id === next));
      await page.locator('#theme').click();
      assert.equal(await active(), next);
      await page.locator('#draw').click();
      const drawn = await active();
      const current = pool.find((pet) => pet.id === drawn);
      assert(current && current.id !== next);
      assert.equal(await page.locator('#picker button[aria-pressed=true]:visible').innerText(), current.name);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    for (const group of ['cats', 'others']) {
      await page.locator('#' + group).click();
      assert.equal(await random.inputValue(), '');
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    console.log('PASS interactive preview');
  } finally {
    await browser.close();
  }
})();
