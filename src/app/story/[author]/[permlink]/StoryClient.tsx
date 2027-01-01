'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Printer } from 'lucide-react';
import MarkDownViewer from '@/components/MarkDownViewer';

type FullArticle = { author: string; permlink: string; title: string; body: string; created: string; sourceUrl: string };

export default function StoryClient({ initialArticle }: { initialArticle?: FullArticle | null }) {
  const params = useParams();
  const author = decodeURIComponent(params.author as string);
  const permlink = decodeURIComponent(params.permlink as string);
  const [article, setArticle] = useState<FullArticle | null>(initialArticle ?? null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!initialArticle);

  useEffect(() => {
    if (initialArticle) return;
    let active = true;
    fetch(`/api/newspaper/article?author=${encodeURIComponent(author)}&permlink=${encodeURIComponent(permlink)}`, { cache: 'no-store' })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || '기사를 불러오지 못했습니다.'); return result; })
      .then((result) => { if (active) setArticle(result); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : '기사를 불러오지 못했습니다.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [author, permlink]);

  return <main className="story-page">
    <div className="story-top no-print">
      <Link href="/">← 청년신민족회보 1면</Link>
      <div><span>STEEM BLOCKCHAIN EDITION</span><button onClick={() => window.print()} disabled={!article}><Printer size={14}/> PDF 저장 / 인쇄</button></div>
    </div>
    {loading && <p className="story-state">원문을 불러오고 있습니다…</p>}
    {error && <p className="story-state">{error}</p>}
    {article && <article className="story-paper">
      <div className="story-kicker">청년신민족회보 · 원문 기사</div>
      <h1>{article.title}</h1>
      <div className="story-byline">{article.author} · {new Date(article.created).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</div>
      <div className="story-body"><MarkDownViewer content={article.body}/></div>
      <footer className="no-print"><Link href="/">신문 1면으로 돌아가기</Link><a href={article.sourceUrl} target="_blank" rel="noreferrer">Steem 원문 보기 ↗</a></footer>
    </article>}
    <style jsx global>{`
      body { margin:0; background:#dedbd3; color:#191714; }
      .story-page { min-height:100vh; padding:20px; background:#dedbd3; }
      .story-top { max-width:850px; margin:0 auto 18px; display:flex; justify-content:space-between; align-items:center; gap:12px; color:#6b6254; font-size:11px; }
      .story-top> a { color:#29251f; text-decoration:none; font-weight:700; }
      .story-top>div { display:flex; align-items:center; gap:15px; }
      .story-top button { display:flex; align-items:center; gap:6px; padding:8px 11px; border:1px solid #8f8778; background:#fbfaf6; color:#29251f; font-size:11px; font-weight:700; cursor:pointer; }
      .story-top button:disabled { opacity:.5; cursor:wait; }
      .story-state { max-width:850px; margin:80px auto; text-align:center; }
      .story-paper { max-width:850px; margin:0 auto; padding:55px clamp(22px,7vw,78px); background:#fbfaf6; box-shadow:0 8px 32px #0002; }
      .story-kicker { color:#8b795a; font-size:12px; font-weight:700; letter-spacing:.12em; }
      .story-paper h1 { margin:15px 0; font-family:'Noto Serif KR',serif; font-size:clamp(28px,5vw,44px); line-height:1.4; letter-spacing:-.05em; }
      .story-byline { padding-bottom:20px; border-bottom:3px double #29251f; color:#777064; font-size:12px; }
      .story-body { padding:30px 0; font-family:'Noto Serif KR',serif; font-size:16px; line-height:2; overflow-wrap:anywhere; }
      .story-body img { max-width:100%; height:auto; display:block; margin:24px auto; break-inside:avoid; page-break-inside:avoid; }
      .story-body p { margin:0 0 1.35em; }
      .story-body blockquote { margin:1.5em 0; padding-left:1em; border-left:3px solid #b5a98f; color:#625b4e; }
      .story-paper footer { display:flex; justify-content:space-between; gap:12px; padding-top:18px; border-top:3px double #29251f; font-size:12px; }
      .story-paper footer a { color:#373126; text-decoration:none; font-weight:700; }
      @media(max-width:600px) { .story-page { padding:10px; } .story-paper { padding:30px 20px; } .story-body { font-size:16px; line-height:1.9; } .story-top>div>span { display:none; } }
      @page { size:auto; margin:18mm 16mm; }
      @media print {
        body,.story-page { margin:0!important; padding:0!important; background:#fff!important; color:#111!important; }
        .no-print { display:none!important; }
        .story-paper { max-width:none; margin:0; padding:0; background:#fff; box-shadow:none; }
        .story-paper h1 { font-size:25pt; }
        .story-byline { font-size:10pt; }
        .story-body { padding:12mm 0 0; font-size:11pt; line-height:1.8; }
        .story-body img { max-width:100%!important; max-height:240mm; object-fit:contain; }
        .story-body p,.story-body blockquote { orphans:3; widows:3; }
        a { color:inherit!important; text-decoration:none!important; }
      }
    `}</style>
  </main>;
}
