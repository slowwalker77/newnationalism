import type { MetadataRoute } from 'next';
import { SITE_URL, NEWSPAPER_ACCOUNTS, getBlogPosts, storyUrl } from '@/lib/steem-server';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
  ];
  const seen = new Set<string>();
  const lists = await Promise.all(NEWSPAPER_ACCOUNTS.map((a) => getBlogPosts(a, 50)));
  for (const posts of lists) {
    for (const p of posts) {
      const url = storyUrl(p.author, p.permlink);
      if (seen.has(url)) continue;
      seen.add(url);
      entries.push({
        url,
        lastModified: new Date(`${p.created}Z`),
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  }
  return entries;
}
