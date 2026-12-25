import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const API = 'https://api.github.com/repos/slowwalker77/newnationalism/contents/src/data/pinned.json';
const hash = (v: string) => createHash('sha256').update(v).digest();
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const { password, action, url } = await request.json();
  const secret = process.env.ADMIN_PASSWORD;
  const token = process.env.GITHUB_TOKEN;
  if (!secret || !token) return fail('Vercel 환경 변수가 설정되지 않았습니다.', 500);
  if (!timingSafeEqual(new Uint8Array(hash(String(password))), new Uint8Array(hash(secret)))) return fail('비밀번호가 다릅니다.', 401);

  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  const res = await fetch(`${API}?ref=main`, { headers, cache: 'no-store' });
  if (!res.ok) return fail(`GitHub 읽기 실패 (${res.status})`, 502);
  const file = await res.json();
  let list: any[] = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
  if (action === 'list') return NextResponse.json({ list });

  const m = String(url).match(/(?:@|\/story\/)([a-z0-9.-]+)\/([^/?#\s]+)/);
  if (!m) return fail('기사 주소를 확인하세요.');
  const [, author, permlink] = m;
  list = list.filter((a) => a.author !== author || a.permlink !== permlink);

  if (action === 'add') {
    const rpc = await fetch('https://api.steemit.com', {
      method: 'POST', cache: 'no-store',
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'condenser_api.get_content', params: [author, permlink] }),
    });
    const post = (await rpc.json()).result;
    if (!post?.author) return fail('기사를 찾지 못했습니다.', 404);
    const excerpt = String(post.body)
      .replace(/<[^>]*>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '')
      .replace(/[#>*_`~]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
    list.unshift({ author, permlink, title: post.title, excerpt });
  } else if (action !== 'remove') return fail('알 수 없는 요청입니다.');

  const save = await fetch(API, {
    method: 'PUT', headers,
    body: JSON.stringify({
      message: `pin: ${action} ${author}/${permlink}`, branch: 'main', sha: file.sha,
      content: Buffer.from(JSON.stringify(list, null, 2) + '\n').toString('base64'),
    }),
  });
  if (!save.ok) return fail(`GitHub 저장 실패 (${save.status})`, 502);
  return NextResponse.json({ list });
}
