import { SITE_URL, SITE_NAME, NEWSPAPER_ACCOUNTS, getBlogPosts, postDescription, storyUrl } from '@/lib/steem-server';

export const revalidate = 3600;

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function GET() {
  const lists = await Promise.all(NEWSPAPER_ACCOUNTS.map((a) => getBlogPosts(a, 30)));
  const seen = new Set<string>();
  const posts = lists.flat()
    .filter((p) => { const k = `${p.author}/${p.permlink}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.created.localeCompare(a.created))
    .slice(0, 50);

  const items = posts.map((p) => `    <item>
      <title>${esc(p.title || '(제목 없음)')}</title>
      <link>${storyUrl(p.author, p.permlink)}</link>
      <guid isPermaLink="true">${storyUrl(p.author, p.permlink)}</guid>
      <pubDate>${new Date(`${p.created}Z`).toUTCString()}</pubDate>
      <author>@${esc(p.author)}</author>
      <description>${esc(postDescription(p, 300))}</description>
    </item>`).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}/</link>
    <description>국가와 민족의 미래를 생각하는 독립 디지털 신문</description>
    <language>ko</language>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
