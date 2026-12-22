'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';

type Article = {
  author: string;
  permlink: string;
  title: string;
  excerpt: string;
  created: string;
  images: string[];
  sourceUrl: string;
  isArchive: boolean;
};
type SectionData = {
  id: string;
  name: string;
  account: string;
  allArticles: Article[];
  error: string | null;
};

const SECTION_NAMES: Record<string, string> = {
  domestic: '국내문제',
  'inter-korea': '남북관계',
  international: '국제정치',
  'regional-conflicts': '지역분쟁',
  references: '참고자료',
  eurasia: '유라시아',
};

function formatDate(value: string) {
  return new Date(value).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  });
}

export default function NewspaperSectionPage() {
  const params = useParams();
  const sectionId = decodeURIComponent(params.sectionId as string);
  const [section, setSection] = useState<SectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/newspaper?section=${encodeURIComponent(sectionId)}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '분야별 기사를 불러오지 못했습니다.');
      if (result.section?.error) throw new Error(result.section.error);
      setSection(result.section);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '분야별 기사를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [sectionId]);

  const title = section?.name || SECTION_NAMES[sectionId] || '신문 분야';

  return (
    <main className="section-page">
      <div className="section-toolbar no-print">
        <Link href="/"><ArrowLeft size={15}/> 청년신민족주의 1면</Link>
        <button onClick={load} disabled={loading}><RefreshCw size={14}/> 새로고침</button>
      </div>
      <div className="section-paper">
        <header className="section-masthead">
          <Link href="/" className="section-logo">청년신민족주의</Link>
          <div className="section-rule"><span>STEEM BLOCKCHAIN EDITION</span><span>분야별 기사</span></div>
        </header>
        <div className="section-heading">
          <span className="section-kicker">NEWSPAPER SECTION</span>
          <h1>{title}</h1>
          {section && <p>게시 계정: {section.account} · 총 {section.allArticles.length}편</p>}
          {sectionId === 'eurasia' && <p>2026년 12월 21일 이후 게시된 글</p>}
        </div>

        {loading && <p className="section-state">스팀 블록체인에서 기사를 불러오고 있습니다…</p>}
        {!loading && error && <p className="section-state section-error">{error}</p>}
        {!loading && section && !error && section.allArticles.length === 0 && (
          <p className="section-state">현재 게재할 기사가 없습니다.</p>
        )}
        {!loading && section && !error && section.allArticles.length > 0 && (
          <div className="section-article-list">
            {section.allArticles.map((article) => (
              <article className="section-article" key={`${article.author}/${article.permlink}`}>
                {article.images?.[0] && (
                  <Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`} className="section-image">
                    <img src={article.images[0]} alt="기사 대표 사진" loading="lazy"/>
                  </Link>
                )}
                <div className="section-copy">
                  <div className="section-meta">{article.author} · {formatDate(article.created)}{!article.isArchive && <span className="section-today">오늘의 기사</span>}</div>
                  <h2><Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>{article.title}</Link></h2>
                  <p>{article.excerpt}</p>
                  <Link className="section-read-more" href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>기사 전문 보기 ↗</Link>
                </div>
              </article>
            ))}
          </div>
        )}
        <footer className="section-footer"><Link href="/">청년신민족주의 1면으로 돌아가기</Link></footer>
      </div>
      <style jsx global>{`
        * { box-sizing:border-box; }
        body { margin:0; background:#dedbd3; color:#191714; font-family:'Noto Sans KR',sans-serif; }
        .section-page { min-height:100vh; padding:20px; background:#dedbd3; }
        .section-toolbar { max-width:950px; margin:0 auto 16px; display:flex; justify-content:space-between; align-items:center; }
        .section-toolbar a,.section-toolbar button { display:flex; align-items:center; gap:6px; color:#393329; text-decoration:none; font-size:12px; font-weight:700; }
        .section-toolbar button { border:1px solid #a7a092; background:#fbfaf6; padding:7px 10px; cursor:pointer; }
        .section-paper { max-width:950px; min-height:80vh; margin:auto; padding:36px clamp(20px,6vw,62px); background:#fbfaf6; box-shadow:0 8px 32px #0002; }
        .section-masthead { border-top:5px solid #171717; border-bottom:4px double #171717; text-align:center; padding:8px 0 10px; }
        .section-logo { color:#111; text-decoration:none; font-family:'Noto Serif KR',serif; font-size:clamp(42px,7vw,70px); line-height:1.3; font-weight:900; letter-spacing:-.09em; }
        .section-rule { display:flex; justify-content:space-between; border-top:1px solid #aaa397; padding-top:7px; color:#625d53; font-size:10px; }
        .section-heading { padding:28px 0 15px; border-bottom:3px double #24211c; }
        .section-kicker { color:#887653; font-size:10px; font-weight:800; letter-spacing:.18em; }
        .section-heading h1 { margin:4px 0; font-family:'Noto Serif KR',serif; font-size:clamp(30px,5vw,42px); font-weight:900; letter-spacing:-.06em; }
        .section-heading p { margin:5px 0 0; color:#777064; font-size:11px; }
        .section-state { padding:50px 0; text-align:center; color:#625d53; }
        .section-error { color:#9b342b; }
        .section-article { display:flex; gap:18px; padding:22px 0; border-bottom:1px solid #d9d4ca; break-inside:avoid; }
        .section-image { flex:0 0 150px; height:112px; overflow:hidden; background:#eee9df; }
        .section-image img { width:100%; height:100%; object-fit:cover; }
        .section-copy { min-width:0; }
        .section-meta { color:#837b6d; font-size:10px; }
        .section-today { margin-left:9px; color:#92794c; font-weight:800; }
        .section-copy h2 { margin:6px 0 7px; font-family:'Noto Serif KR',serif; font-size:21px; line-height:1.45; letter-spacing:-.04em; }
        .section-copy h2 a { color:#211d17; text-decoration:none; }
        .section-copy h2 a:hover { text-decoration:underline; text-underline-offset:4px; }
        .section-copy p { margin:0; color:#555047; font-family:'Noto Serif KR',serif; font-size:13px; line-height:1.8; }
        .section-read-more { display:inline-block; margin-top:9px; color:#554a35; font-size:11px; font-weight:700; text-decoration:none; }
        .section-footer { margin-top:25px; padding-top:14px; border-top:4px double #24211c; text-align:center; }
        .section-footer a { color:#554a35; font-size:12px; font-weight:700; text-decoration:none; }
        @media(max-width:600px) { .section-page { padding:10px; } .section-paper { padding:25px 18px; } .section-article { gap:12px; } .section-image { flex-basis:100px; height:85px; } .section-copy h2 { font-size:17px; } .section-copy p { font-size:12px; } }
        @media print { body,.section-page { background:#fff!important; } .no-print { display:none!important; } .section-paper { max-width:none; margin:0; padding:0; box-shadow:none; } }
      `}</style>
    </main>
  );
}
