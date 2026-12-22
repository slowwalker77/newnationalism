import { NextRequest, NextResponse } from 'next/server';
import steem from 'steem';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const author = request.nextUrl.searchParams.get('author') || '';
  const permlink = request.nextUrl.searchParams.get('permlink') || '';
  const valid = /^[a-zA-Z0-9._-]+$/;
  if (!valid.test(author) || !valid.test(permlink)) {
    return NextResponse.json({ error: '기사 주소가 올바르지 않습니다.' }, { status: 400 });
  }

  return new Promise<NextResponse>((resolve) => {
    const timeout = setTimeout(() => resolve(NextResponse.json({ error: 'Steem API 응답 시간이 초과되었습니다.' }, { status: 504 })), 25000);
    steem.api.getContent(author, permlink, (error: any, post: any) => {
      clearTimeout(timeout);
      if (error || !post || !post.author) {
        resolve(NextResponse.json({ error: '기사를 불러오지 못했습니다.' }, { status: 404 }));
        return;
      }
      let metadata: any = {};
      try { metadata = typeof post.json_metadata === 'string' ? JSON.parse(post.json_metadata) : (post.json_metadata || {}); } catch {}
      resolve(NextResponse.json({
        author: post.author,
        permlink: post.permlink,
        title: post.title || '(제목 없음)',
        body: post.body || '',
        created: post.created,
        category: post.category || '',
        sourceUrl: `https://steemit.com/@${post.author}/${post.permlink}`,
        images: Array.isArray(metadata.image) ? metadata.image : [],
      }, { headers: { 'Cache-Control': 'no-store, max-age=0' } }));
    });
  });
}
