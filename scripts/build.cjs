const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '三国雀弈.html');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8')
  .replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
function asset(file) {
  const data = fs.readFileSync(path.join(root, 'resource', file));
  if (!data.length) throw Error('空素材 ' + file);
  return data.toString('base64');
}

// 所有模块在同一闭包中运行。测试在 tiles.js 之前截取纯规则层。
const modules = [
  'rules', 'engine', 'extra', 'pindian', 'events', 'battle',
  'tiles', 'battleUI', 'eventUI', 'music', 'motion', 'voices', 'actions', 'app'
];
const images = [
  'land', 'heroes', 'more', 'liru', 'mizhu', 'yuji', 'zhonghui', 'xiahoudun',
  'dianwei', 'lingcao', 'zhenji', 'sunquan', 'zhaoyun', 'zhugeliang', 'xiaoqiao',
  'zhouyu', 'machao', 'lubu', 'zhangliao', 'luxun', 'lumeng', 'diaochan', 'zuoci',
  'huangyueying', 'liubei', 'daqiao', 'huatuo', 'zhouchu', 'jianyong', 'wanglang'
];
const assets = images.map(key =>
  '--' + key + ':url(data:image/webp;base64,' + asset('webp/' + key + '.webp') + ');'
).join('\n');

const heroes = JSON.parse(read('rules.js').match(/const HERO=(\[[\s\S]*?\n\]);/)[1]);
const lines = JSON.parse(read('lines.json'));
if (lines.length !== heroes.length) throw Error('台词组数与 HERO 不一致');
const clips = lines.map(([name, ...quotes], i) => {
  if (heroes[i][0] !== name || quotes.length !== 3) {
    throw Error('请核对 src/lines.json 的武将编号和三句台词 ' + i + ' ' + name);
  }
  return quotes.map((quote, j) => [quote, asset('语音/' + name + '-0' + (j+1) + '-' + quote + '.mp3')]);
});
const calls = Object.fromEntries(['吃', '碰', '亮牌', '胡'].map(action =>
  [action, ['男声', '女声'].map(voice => asset('语音/' + action + '-' + voice + '.mp3'))]
));

let script = modules.map(key => read(key + '.js')).join('\n');
for (const [marker, data] of [['/*voiceClips*/[]', clips], ['/*actionClips*/{}', calls]]) {
  if (script.split(marker).length !== 2) throw Error('需要唯一的音频占位符 ' + marker);
  script = script.replace(marker, () => JSON.stringify(data));
}
if (/<\/script\b/i.test(script)) throw Error('脚本中存在未转义的结束标签');
new Function(script); // 先检查拼接后的语法，再写入成品。
const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>三国雀弈 · 2–4 人麻将</title>
<style>:root{${assets}}</style>
<style>${read('style.css')}
${read('actions.css')}</style></head>
<body><svg id="library" width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true"></svg>
<main id="main"></main><div id="pop" aria-live="polite"></div><div id="overlay" hidden></div>
<script>
(()=>{${script}
})();
</script>
</body></html>\n`;

if (process.argv[2] === '--check') {
  if (!fs.existsSync(output) || !fs.readFileSync(output).equals(Buffer.from(html))) {
    throw Error('源码与三国雀弈.html 不一致。请先检查并保留成品中的独立修改，再运行 npm run build。');
  }
  console.log('三国雀弈.html 与源码、内嵌素材逐字节一致');
} else if (process.argv.length === 2) {
  fs.writeFileSync(output, html);
  console.log('已生成三国雀弈.html', Buffer.byteLength(html), '字节');
} else {
  throw Error('仅支持 --check 或不带参数');
}
