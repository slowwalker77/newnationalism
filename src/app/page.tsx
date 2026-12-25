'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import pinnedData from '@/data/pinned.json';
import { CalendarDays, ExternalLink, Printer, RefreshCw } from 'lucide-react';

const pinned: { author: string; permlink: string; title: string; excerpt: string }[] = pinnedData;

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
type Section = { id: string; account: string; name: string; todayArticles: Article[]; articles: Article[]; usedFallback: boolean; error: string | null };
type NewspaperData = { date: string; todayArticles: (Article & { sectionName: string; sectionAccount: string })[]; sections: Section[] };

function todayKorea() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function displayDate(value: string) {
  const [year, month, day] = value.split('-');
  return `${year}년 ${Number(month)}월 ${Number(day)}일`;
}
function formatTime(value: string) {
  return new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
}

export default function NewspaperFrontPage() {
  const [date, setDate] = useState(todayKorea);
  const [data, setData] = useState<NewspaperData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/newspaper?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '신문 자료를 가져오지 못했습니다.');
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '신문 자료를 가져오지 못했습니다.');
      setData(null);
    } finally { setLoading(false); }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  // 같은 기사가 1면 두 곳에 실려도 한 번만 센다
  const totalArticles = useMemo(() => new Set([
    ...(data?.todayArticles || []),
    ...(data?.sections.flatMap((section) => section.articles) || []),
  ].map((article) => `${article.author}/${article.permlink}`)).size, [data]);

  return (
    <main className="paper-site min-h-screen">
      <div className="paper-tools no-print">
        <div className="paper-tools-inner">
          <span className="paper-edition-label">STEEM BLOCKCHAIN NEWSPAPER</span>
          <div className="paper-controls">
            <label htmlFor="issue-date"><CalendarDays size={15}/> 발행일</label>
            <input id="issue-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            <button onClick={load} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''}/> 새로고침</button>
            <button onClick={() => window.print()} disabled={!data || totalArticles === 0}><Printer size={15}/> 인쇄 / PDF</button>
          </div>
        </div>
      </div>

      <div className="paper-page">
        <header className="paper-masthead">
          <div className="paper-masthead-top"><span>창간 디지털판</span><span>국가와 민족의 미래를 생각하는 신문</span><span>{displayDate(date)}</span></div>
          <Link href="/" className="paper-logo">청년신민족주의</Link>
          <div className="paper-masthead-bottom"><span>민족의 현실을 직시하고 미래를 논하다</span><span>STEEM BLOCKCHAIN EDITION</span><span>총 {totalArticles}개 기사</span></div>
        </header>

        <nav className="paper-section-nav no-print" aria-label="신문 섹션">
          <a href="#today-all">오늘의 전체 기사</a>{(data?.sections || []).map((section) => <Link key={section.id} href={`/section/${section.id}`}>{section.name}</Link>)}
        </nav>

        {pinned.length > 0 && <section className="paper-today-section">
          <div className="paper-major-heading"><div><span className="paper-kicker">TOP STORIES</span><h1>주요 기사</h1></div></div>
          <div className="paper-today-grid">
            {pinned.map((article) => (
              <article key={`${article.author}/${article.permlink}`} className="paper-today-card">
                <div className="paper-today-copy">
                  <h2><Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>{article.title}</Link></h2>
                  <p>{article.excerpt}</p>
                  <div className="paper-article-meta">{article.author}</div>
                </div>
              </article>
            ))}
          </div>
        </section>}

        {loading && <div className="paper-status">스팀 블록체인에서 기사를 불러오고 있습니다…</div>}
        {!loading && error && <div className="paper-error">{error}<button onClick={load}>다시 시도</button></div>}

        {!loading && data && <>
          <section className="paper-today-section" id="today-all">
            <div className="paper-major-heading">
              <div><span className="paper-kicker">TODAY&apos;S EDITION</span><h1>오늘의 전체 기사</h1></div>
              <span className="paper-total-count">당일 기사 {data.todayArticles.length}편</span>
            </div>
            {data.todayArticles.length === 0 ? <p className="paper-no-today">선택한 날짜에 새로 게시된 기사가 없습니다. 아래 섹션별 최신 기사를 확인해 주세요.</p> : <div className="paper-today-grid">
              {data.todayArticles.map((article, index) => (
                <article key={`${article.author}/${article.permlink}`} className={`paper-today-card ${index === 0 ? (article.images[0] ? 'paper-today-featured' : 'paper-today-wide') : ''}`}>
                  {article.images[0] && <Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`} className="paper-today-image"><img src={article.images[0]} alt="기사 대표 사진" loading="lazy"/></Link>}
                  <div className="paper-today-copy">
                    <span className="paper-article-section-label">{article.sectionName}</span>
                    <h2><Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>{article.title}</Link></h2>
                    <p>{article.excerpt}</p>
                    <div className="paper-article-meta">{article.author} · {formatTime(article.created)} <Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>전체 기사 ↗</Link></div>
                  </div>
                </article>
              ))}
            </div>}
          </section>

          <section className="paper-archive-area" id="sections">
            <div className="paper-major-heading paper-archive-title"><div><span className="paper-kicker">FROM THE ARCHIVES</span><h1>섹션별 최신 기사</h1></div><span className="paper-total-count">분야별 최근 기사</span></div>
            <div className="paper-front-grid">
              {data.sections.map((section, sectionIndex) => {
                const displayArticles = section.articles.length > 0 ? section.articles : section.todayArticles;
                const showingTodayFallback = section.articles.length === 0 && section.todayArticles.length > 0;
                return <section id={`section-${sectionIndex}`} key={section.account} className={`paper-section paper-section-${sectionIndex}`}>
                  <div className="paper-section-heading"><span className="paper-section-number">0{sectionIndex + 1}</span><h2><Link href={`/section/${section.id}`}>{section.name}</Link></h2><span className="paper-section-count">{displayArticles.length}편 · <Link href={`/section/${section.id}`}>전체 목록 ↗</Link></span></div>
                  {section.error ? <p className="paper-empty">기사를 불러오지 못했습니다: {section.error}</p> : displayArticles.length === 0 ? <p className="paper-empty">현재 확인할 수 있는 기사가 없습니다.</p> : <div className="paper-article-list">
                    {displayArticles.map((article) => (
                      <article key={`${article.author}/${article.permlink}`} className="paper-article">
                        {article.images[0] && <Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`} className="paper-thumb"><img src={article.images[0]} alt="기사 대표 사진" loading="lazy"/></Link>}
                        <div className="paper-article-copy">
                          {article.isArchive && <span className="paper-archive-label">지난 기사 · {formatTime(article.created)}</span>}
                          {showingTodayFallback && <span className="paper-archive-label">오늘의 기사</span>}
                          <h3><Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>{article.title}</Link></h3>
                          <p>{article.excerpt}</p>
                          <div className="paper-article-meta">{article.author} · {formatTime(article.created)} <Link href={`/story/${encodeURIComponent(article.author)}/${encodeURIComponent(article.permlink)}`}>전체 기사 ↗</Link></div>
                        </div>
                      </article>
                    ))}
                  </div>}
                </section>;
              })}
            </div>
          </section>
        </>}

        <footer className="paper-footer"><strong>청년신민족주의</strong><span>Steem 블록체인에 기록된 글을 바탕으로 발행합니다.</span><a className="no-print" href="https://steemit.com" target="_blank" rel="noreferrer">Steem <ExternalLink size={12}/></a></footer>
      </div>
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #dedbd3; color: #171717; font-family: 'Noto Sans KR', sans-serif; }
        .paper-site { background: #dedbd3; color: #171717; min-height: 100vh; }
        .paper-tools { background: #191919; color: #f4f0e7; }
        .paper-tools-inner { max-width: 1180px; margin: auto; padding: 12px 24px; display:flex; justify-content:space-between; align-items:center; gap:16px; }
        .paper-edition-label { font-size:10px; letter-spacing:.18em; color:#c5bda9; }
        .paper-controls { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .paper-controls label { display:flex; align-items:center; gap:5px; font-size:12px; }
        .paper-controls input,.paper-controls button { border:1px solid #777; border-radius:2px; background:#282828; color:#f5f1e8; padding:7px 9px; font:inherit; font-size:12px; }
        .paper-controls button { display:flex; align-items:center; gap:6px; cursor:pointer; }
        .paper-controls button:disabled { opacity:.5; cursor:wait; }
        .paper-page { max-width:1180px; margin:24px auto; padding:34px 48px 22px; background:#fbfaf6; box-shadow:0 8px 32px #0002; min-height:calc(100vh - 110px); }
        .paper-masthead { border-top:5px solid #171717; border-bottom:4px double #171717; text-align:center; padding:10px 0 13px; }
        .paper-masthead-top,.paper-masthead-bottom { display:flex; justify-content:space-between; gap:12px; color:#625d53; font-size:11px; }
        .paper-logo { display:block; color:#111; text-decoration:none; font-family:'Noto Serif KR',serif; font-weight:900; font-size:clamp(48px,8vw,92px); line-height:1.3; letter-spacing:-.09em; }
        .paper-masthead-bottom { border-top:1px solid #aaa397; padding-top:8px; margin-top:5px; }
        .paper-section-nav { display:flex; justify-content:center; gap:0; border-bottom:1px solid #aaa397; margin-bottom:24px; }
        .paper-section-nav a { padding:12px 25px; text-decoration:none; color:#29251f; font-family:'Noto Serif KR',serif; font-weight:700; font-size:14px; }
        .paper-section-nav a+a { border-left:1px solid #d0cbc1; }
        .paper-section-nav a:hover { background:#eeeae1; }
        .paper-lead { padding:25px 5% 28px; text-align:center; border-bottom:3px double #29251f; }
        .paper-lead-kicker { color:#766a52; font-size:12px; font-weight:700; letter-spacing:.15em; }
        .paper-lead h1 { max-width:900px; margin:12px auto; font-family:'Noto Serif KR',serif; font-size:clamp(26px,4vw,42px); line-height:1.35; font-weight:900; letter-spacing:-.05em; }
        .paper-lead h1 a,.paper-article h3 a { color:inherit; text-decoration:none; }
        .paper-lead h1 a:hover,.paper-article h3 a:hover { text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:4px; }
        .paper-lead>p { max-width:780px; margin:12px auto; color:#514d46; font-family:'Noto Serif KR',serif; font-size:16px; line-height:1.9; }
        .paper-byline { margin-top:15px; color:#777064; font-size:11px; }
        .paper-byline span { margin-left:12px; color:#28231b; font-weight:700; }
        .paper-status,.paper-error { padding:50px 15px; text-align:center; color:#625d53; }
        .paper-error button { margin-left:12px; padding:5px 10px; border:1px solid #aaa; }
        .paper-major-heading { display:flex; justify-content:space-between; align-items:end; gap:15px; border-bottom:3px double #24211c; padding:25px 0 12px; margin-bottom:8px; }
        .paper-major-heading h1 { margin:3px 0 0; font-family:'Noto Serif KR',serif; font-size:clamp(27px,4vw,38px); font-weight:900; letter-spacing:-.06em; }
        .paper-kicker { color:#887653; font-size:10px; font-weight:800; letter-spacing:.18em; }
        .paper-total-count { color:#777064; font-size:11px; white-space:nowrap; }
        .paper-today-section { padding-bottom:20px; border-bottom:4px double #24211c; }
        .paper-today-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 28px; }
        .paper-today-card { display:flex; gap:14px; padding:18px 0; border-bottom:1px solid #d9d4ca; min-width:0; }
        .paper-today-card:nth-child(odd) { padding-right:12px; }
        .paper-today-card:nth-child(even) { padding-left:12px; }
        .paper-today-featured { grid-column:1 / -1; display:grid; grid-template-columns:minmax(240px, .9fr) 1.1fr; gap:24px; padding:22px 0; border-bottom:2px solid #aaa397; }
        .paper-today-image { display:block; min-width:0; height:190px; overflow:hidden; background:#eee9df; }
        .paper-today-image img { width:100%; height:100%; object-fit:cover; }
        .paper-today-copy { min-width:0; }
        .paper-today-wide { grid-column:1 / -1; }
        .paper-today-card:not(.paper-today-featured) .paper-today-image { flex:0 0 112px; height:86px; }
        .paper-article-section-label { color:#887653; font-size:10px; font-weight:800; letter-spacing:.08em; }
        .paper-today-copy h2 { margin:6px 0 8px; font-family:'Noto Serif KR',serif; font-size:20px; font-weight:900; line-height:1.45; letter-spacing:-.04em; }
        .paper-today-copy h2 a { color:inherit; text-decoration:none; }
        .paper-today-copy h2 a:hover { text-decoration:underline; text-underline-offset:4px; }
        .paper-today-copy p { margin:0; color:#555047; font-family:'Noto Serif KR',serif; font-size:13px; line-height:1.85; }
        .paper-no-today { padding:20px 0; color:#625d53; font-family:'Noto Serif KR',serif; }
        .paper-archive-area { padding-top:8px; }
        .paper-archive-title { margin-bottom:0; }
        .paper-front-grid { display:grid; grid-template-columns:1fr 1fr; column-gap:32px; }
        .paper-section { padding:25px 0 20px; border-bottom:1px solid #bcb6aa; scroll-margin-top:15px; }
        .paper-section:nth-child(odd) { padding-right:16px; border-right:1px solid #d4cfc5; }
        .paper-section:nth-child(even) { padding-left:16px; }
        .paper-section-heading { display:flex; align-items:baseline; gap:9px; border-bottom:2px solid #24211c; padding-bottom:8px; margin-bottom:15px; }
        .paper-section-number { color:#9b8d72; font-size:11px; font-weight:700; }
        .paper-section-heading h2 { margin:0; font-family:'Noto Serif KR',serif; font-size:24px; font-weight:900; letter-spacing:-.05em; } .paper-section-heading h2 a { color:inherit; text-decoration:none; } .paper-section-heading h2 a:hover { text-decoration:underline; text-underline-offset:4px; } .paper-section-count a { color:inherit; text-decoration:none; }
        .paper-section-count { margin-left:auto; color:#777064; font-size:11px; }
        .paper-article { display:flex; gap:13px; padding:13px 0; border-bottom:1px solid #e0dcd4; }
        .paper-article:last-child { border-bottom:0; }
        .paper-thumb { width:112px; min-width:112px; height:86px; overflow:hidden; background:#eee9df; }
        .paper-thumb img { width:100%; height:100%; object-fit:cover; }
        .paper-article-copy { min-width:0; }
        .paper-archive-label { display:block; margin-bottom:4px; color:#92794c; font-size:10px; font-weight:700; }
        .paper-article h3 { margin:0 0 6px; font-family:'Noto Serif KR',serif; font-size:17px; font-weight:800; line-height:1.5; letter-spacing:-.04em; }
        .paper-article p { margin:0; color:#555047; font-family:'Noto Serif KR',serif; font-size:12px; line-height:1.75; display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden; }
        .paper-article-meta { display:flex; justify-content:space-between; gap:8px; margin-top:8px; color:#8a8377; font-size:10px; }
        .paper-article-meta a { color:#3b352b; font-weight:700; text-decoration:none; white-space:nowrap; }
        .paper-fallback-note { margin:5px 0 0; color:#8c7650; font-size:10px; }
        .paper-empty { color:#777064; font-size:12px; padding:12px 0; }
        .paper-footer { display:flex; justify-content:space-between; align-items:center; gap:12px; border-top:4px double #222; margin-top:25px; padding:13px 0 0; color:#777064; font-size:10px; }
        .paper-footer strong { color:#211d17; font-family:'Noto Serif KR',serif; font-size:16px; }
        .paper-footer a { display:flex; gap:4px; align-items:center; color:#514b40; text-decoration:none; }
        .spin { animation:paper-spin 1s linear infinite; } @keyframes paper-spin { to { transform:rotate(360deg); } }
        @media(max-width:760px) { .paper-tools-inner { align-items:flex-start; flex-direction:column; padding:12px 16px; } .paper-page { margin:0; padding:22px 18px; } .paper-masthead-top,.paper-masthead-bottom { font-size:9px; } .paper-section-nav { overflow-x:auto; justify-content:flex-start; } .paper-section-nav a { padding:11px 13px; white-space:nowrap; font-size:12px; } .paper-front-grid { grid-template-columns:1fr; } .paper-today-grid { grid-template-columns:1fr; } .paper-today-featured { grid-template-columns:1fr; } .paper-today-card:nth-child(odd),.paper-today-card:nth-child(even) { padding-left:0; padding-right:0; } .paper-section:nth-child(odd),.paper-section:nth-child(even) { padding-left:0; padding-right:0; border-right:0; } .paper-logo { font-size:clamp(36px,12vw,56px); white-space:nowrap; } .paper-lead { padding-left:0; padding-right:0; } }
        @media print { body,.paper-site { background:#fff!important; } .no-print { display:none!important; } .paper-page { max-width:none; margin:0; padding:0; box-shadow:none; } .paper-section { break-inside:avoid; } .paper-article { break-inside:avoid; } .paper-article p { display:block; overflow:visible; } }
      `}</style>
    </main>
  );
}
