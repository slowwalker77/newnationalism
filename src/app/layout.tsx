import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const metadata = {
  title: '청년신민족주의 | 디지털 신문',
  description: '국가와 민족의 미래를 생각하는 독립 디지털 신문',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>{children}  <Analytics />
      </body></html>;
}
