// 从磁盘打开未经注入的成品，检查断网运行、立绘和所有语音的解码。
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const lines = require('../src/lines.json');

(async () => {
  const browser = await require('../scripts/browser.cjs')();
  try {
    const page = await browser.newPage({offline: true, reducedMotion: 'reduce'});
    const errors = [];
    const file = pathToFileURL(path.resolve(__dirname, '../三国雀弈.html')).href;
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => {
      // 音乐计时 Worker 由本页在内存中创建。
      if (r.url() !== file && !/^(data|blob):/.test(r.url())) errors.push(r.url());
    });
    await page.goto(file);
    assert.equal(await page.locator('.gallery .card').count(), lines.length);
    const counts = await page.evaluate(async () => {
      const images = new Set([...document.querySelector('style').textContent
        .matchAll(/data:image\/webp;base64,[A-Za-z0-9+/=]+/g)].map(match => match[0]));
      if (!images.size || !getComputedStyle(document.querySelector('.lobby')).backgroundImage.includes('data:image/webp;')) {
        throw Error('大厅背景缺失');
      }
      for (const el of document.querySelectorAll('.gallery .portrait')) {
        const url = getComputedStyle(el, '::before').backgroundImage;
        if (!url.startsWith('url("data:image/webp;')) throw Error('立绘缺失 ' + el.className);
      }
      for (const src of images) {
        const image = new Image();
        image.src = src;
        await image.decode();
      }
      const code = document.scripts[0].textContent;
      const read = key => JSON.parse(code.split('const ' + key + '=')[1].split(';\n')[0]);
      const clips = read('voiceClips').flat().map(([, mp3]) => mp3);
      clips.push(...Object.values(read('actionClips')).flat());
      const audio = new OfflineAudioContext(1, 1, 24000);
      for (const mp3 of clips) {
        const bytes = Uint8Array.from(atob(mp3), c => c.charCodeAt(0));
        await audio.decodeAudioData(bytes.buffer);
      }
      return {images: images.size, clips: clips.length};
    });
    assert.equal(counts.clips, lines.length * 3 + 8);
    await page.locator('[data-do="hero 0"]').click();
    await page.locator('[data-do="start"]').click();
    await page.locator('#arena .mine').waitFor({timeout: 5000});
    assert.deepEqual(errors, []);
    console.log('断网打开、选将、开局和媒体解码通过', counts);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
