// 사용법: node scripts/pin.mjs add <기사주소> | remove <번호> | list
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const FILE = 'src/data/pinned.json';
const [cmd, arg] = process.argv.slice(2);
const run = (c) => execSync(c, { stdio: 'inherit' });
const load = () => JSON.parse(readFileSync(FILE, 'utf8'));
const show = (list) => console.log(list.map((a, i) => `${i + 1}. ${a.title} (${a.author})`).join('\n') || '고정 기사 없음');

if (cmd === 'list') { show(load()); process.exit(0); }
if (!['add', 'remove'].includes(cmd) || !arg) {
  console.log('사용법: add <기사주소> | remove <번호> | list');
  process.exit(1);
}
run('git pull --ff-only');
let list = load();

if (cmd === 'add') {
  const m = arg.match(/(?:@|\/story\/)([a-z0-9.-]+)\/([^/?#\s]+)/);
  if (!m) throw new Error('기사 주소를 확인하세요.');
  const [, author, permlink] = m;
  const res = await fetch('https://api.steemit.com', {
    method: 'POST',
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'condenser_api.get_content', params: [author, permlink] }),
  });
  const post = (await res.json()).result;
  if (!post?.author) throw new Error('기사를 찾지 못했습니다.');
  const excerpt = post.body
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#>*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  list = [{ author, permlink, title: post.title, excerpt }, ...list.filter((a) => a.author !== author || a.permlink !== permlink)];
} else {
  const n = Number(arg);
  if (!Number.isInteger(n) || n < 1 || n > list.length) throw new Error('list 에 나온 번호를 입력하세요.');
  list.splice(n - 1, 1);
}

writeFileSync(FILE, JSON.stringify(list, null, 2) + '\n');
run(`git add ${FILE}`);
run(`git commit -m "pin: ${cmd}" -- ${FILE}`);
run('git push');
show(list);
