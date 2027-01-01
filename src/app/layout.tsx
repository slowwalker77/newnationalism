import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const metadata = {
  metadataBase: new URL('https://newnationalism.vercel.app'),
  verification: {
    other: { 'naver-site-verification': '4259a7305fd3020b5be966649359831510735d82' },
  },
  title: '청년신민족회보 | 디지털 신문',
  description: '국가와 민족의 미래를 생각하는 독립 디지털 신문',
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': '/rss.xml' },
  },
  openGraph: {
    type: 'website',
    title: '청년신민족회보 | 디지털 신문',
    description: '국가와 민족의 미래를 생각하는 독립 디지털 신문',
    url: '/',
    siteName: '청년신민족회보',
    locale: 'ko_KR',
  },
  twitter: {
    card: 'summary_large_image',
    title: '청년신민족회보 | 디지털 신문',
    description: '국가와 민족의 미래를 생각하는 독립 디지털 신문',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>{children}  <Analytics />
      </body></html>;
}
