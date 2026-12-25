import Link from 'next/link';
import pinned from '@/data/pinned.json';

export const metadata = { title: '주요기사 | 청년신민족주의' };

const list = pinned as { author: string; permlink: string; title: string; excerpt: string }[];

export default function TopStoriesPage() {
  return (
    <main style={{ minHeight: '100vh', background: '#fbfaf6', color: '#171717' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '30px 20px', fontFamily: "'Noto Serif KR', serif" }}>
        <Link href="/">← 첫 화면</Link>
        <h1 style={{ fontSize: 36, fontWeight: 900, borderBottom: '4px double #222', padding: '16px 0 12px' }}>주요기사</h1>
        {list.length === 0 && <p style={{ padding: '24px 0' }}>등록된 주요기사가 없습니다.</p>}
        {list.map((a) => (
          <article key={`${a.author}/${a.permlink}`} style={{ padding: '20px 0', borderBottom: '1px solid #ccc' }}>
            <Link href={`/story/${encodeURIComponent(a.author)}/${encodeURIComponent(a.permlink)}`}>
              <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px' }}>{a.title}</h2>
              <p style={{ lineHeight: 1.8, margin: 0 }}>{a.excerpt}</p>
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
