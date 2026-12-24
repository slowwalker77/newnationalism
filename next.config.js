/** @type {import('next').NextConfig} */

// 기본 허용 도메인 (환경변수 없이도 동작)
const DEFAULT_IMAGE_DOMAINS = [
  'steemitkorea.com',
  'steemitimages.com',
  'images.hive.blog',
  'cdn.steemitimages.com',
  'i.imgur.com',
  'imgur.com',
  'images.ecency.com',
  'files.peakd.com',
];

// 외부 입력: Vercel 환경변수 TRUSTED_IMAGE_DOMAINS="a.com,b.com" 형식
const envDomains = (process.env.TRUSTED_IMAGE_DOMAINS || '')
  .split(',')
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

const imageDomains = Array.from(
  new Set([...DEFAULT_IMAGE_DOMAINS, ...envDomains])
);

// CSP img-src 문자열 자동 생성 (정확 도메인 + 서브도메인 와일드카드)
const imgSrc = [
  "'self'",
  'data:',
  'blob:',
  ...imageDomains.map((d) => `https://${d}`),
  ...imageDomains.map((d) => `https://*.${d}`),
].join(' ');

const nextConfig = {
  images: {
    remotePatterns: imageDomains.flatMap((hostname) => [
      { protocol: 'https', hostname },
      { protocol: 'https', hostname: `*.${hostname}` },
    ]),
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline' fonts.googleapis.com",
              "font-src 'self' fonts.gstatic.com",
              `img-src ${imgSrc}`,
              "connect-src 'self' https://api.steemit.com wss://api.steemit.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
