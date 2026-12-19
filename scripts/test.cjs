const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const suite = process.argv[2];
if (suite && !['--logic', '--ui'].includes(suite)) throw Error('可选参数为 --logic 或 --ui');

// 一个用例一个进程，避免各脚本注入的牌局、定时器和随机数互相影响。
const failed = [];
let total = 0;
for (const file of fs.readdirSync(path.join(root, 'tests')).sort()) {
  if (!file.endsWith('.cjs')) continue;
  const target = path.join(root, 'tests', file);
  const ui = fs.readFileSync(target, 'utf8').includes('scripts/browser.cjs');
  if (suite && suite !== (ui ? '--ui' : '--logic')) continue;
  console.log('\n▶', file);
  total++;
  const result = spawnSync(process.execPath, [target], {cwd: root, stdio: 'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) failed.push(file);
}
if (!total) throw Error('未匹配到测试文件');
console.log('\n通过 ' + (total - failed.length) + '/' + total);
if (failed.length) {
  console.error('失败文件', failed.join(', '));
  process.exitCode = 1;
}
