// 서버 전용 Steem 조회 헬퍼 (메타데이터, sitemap, RSS용)
export const SITE_URL = 'https://newnationalism.vercel.app';
export const SITE_NAME = '청년신민족회보';
export const NEWSPAPER_ACCOUNTS = [
  'section-0', 'section-1', 'section-2', 'section-3', 'section-4', 'lotusofmymom',
];

export type SteemPost = {
  author: string; permlink: string; title: string; body: string;
  created: string; category?: string; json_metadata?: string | Record<string, any>;
};

async function rpc(method: string, params: any): Promise<any> {
  const res = await fetch('https://api.steemit.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Steem API ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || 'Steem API 오류');
  return data.result;
}

export async function getPost(author: string, permlink: string): Promise<SteemPost | null> {
  try {
    const post = await rpc('condenser_api.get_content', [author, permlink]);
    return post && post.author ? post : null;
  } catch { return null; }
}

export async function getBlogPosts(account: string, limit = 50): Promise<SteemPost[]> {
  try {
    const posts = await rpc('condenser_api.get_discussions_by_blog', [{ tag: account, limit }]);
    return Array.isArray(posts) ? posts : [];
  } catch { return []; }
}

export function postImages(post: SteemPost): string[] {
  try {
    const meta = typeof post.json_metadata === 'string'
      ? JSON.parse(post.json_metadata || '{}') : (post.json_metadata || {});
    return Array.isArray(meta.image) ? meta.image.filter((u: any) => typeof u === 'string') : [];
  } catch { return []; }
}

export function postDescription(post: SteemPost, max = 150): string {
  return (post.body || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*`\-_~|]/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function storyUrl(author: string, permlink: string): string {
  return `${SITE_URL}/story/${author}/${permlink}`;
}
