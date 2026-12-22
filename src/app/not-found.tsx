import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h1>페이지를 찾을 수 없습니다</h1>
      <p><Link href="/">청년신민족주의 1면으로</Link></p>
    </main>
  );
}
