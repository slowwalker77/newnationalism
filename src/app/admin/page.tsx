'use client';

import { useState } from 'react';

type Item = { author: string; permlink: string; title: string; sectionName?: string };
const key = (a: Item) => `${a.author}/${a.permlink}`;

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [pinned, setPinned] = useState<Item[] | null>(null);
  const [recent, setRecent] = useState<Item[]>([]);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function send(action: string, target = '') {
    setBusy(true); setMessage('처리 중…');
    try {
      const res = await fetch('/api/admin/pin', { method: 'POST', body: JSON.stringify({ password, action, url: target }) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setPinned(result.list);
      setMessage(action === 'list' ? '' : '저장했습니다. 배포가 끝나면 첫 화면에 반영됩니다.');
      if (action === 'list') {
        const data = await (await fetch('/api/newspaper', { cache: 'no-store' })).json();
        setRecent((data.sections || []).flatMap((s: any) =>
          [...s.todayArticles, ...s.articles].map((a: Item) => ({ ...a, sectionName: s.name }))));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '오류가 발생했습니다.');
    } finally { setBusy(false); }
  }

  const box = { border: '1px solid #999', padding: '8px 10px', font: 'inherit' };
  const row = (a: Item, label: string, action: string) => (
    <li key={key(a)} style={{ display: 'flex', gap: 10, justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #ddd' }}>
      <span>{a.sectionName ? `[${a.sectionName}] ` : ''}{a.title}</span>
      <button style={{ ...box, whiteSpace: 'nowrap' }} disabled={busy} onClick={() => send(action, `/story/${key(a)}`)}>{label}</button>
    </li>
  );

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: 20 }}>
      <h1>주요 기사 관리</h1>
      {!pinned ? <p>
        <input style={box} type="password" placeholder="비밀번호" value={password} onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send('list')} />{' '}
        <button style={box} disabled={busy} onClick={() => send('list')}>들어가기</button>
      </p> : <>
        <h2>고정된 기사</h2>
        {pinned.length === 0 ? <p>없음</p> : <ul style={{ padding: 0 }}>{pinned.map((a) => row(a, '삭제', 'remove'))}</ul>}
        <h2>주소로 추가</h2>
        <p style={{ display: 'flex', gap: 8 }}>
          <input style={{ ...box, flex: 1 }} placeholder="기사 주소 붙여넣기" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button style={box} disabled={busy || !url} onClick={() => send('add', url)}>고정</button>
        </p>
        <h2>최신 기사</h2>
        <ul style={{ padding: 0 }}>{recent.filter((a) => !pinned.some((p) => key(p) === key(a))).map((a) => row(a, '고정', 'add'))}</ul>
      </>}
      <p role="status">{message}</p>
    </main>
  );
}
