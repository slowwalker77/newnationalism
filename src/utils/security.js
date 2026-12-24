import DOMPurify from 'dompurify';

// ============================================================
// 이미지 허용 도메인 설정
// ============================================================

// 기본 허용 도메인 (환경변수 없이도 동작)
const DEFAULT_TRUSTED_DOMAINS = [
  'steemitkorea.com',
  'steemitimages.com',
  'images.hive.blog',
  'cdn.steemitimages.com',
  'i.imgur.com',
  'imgur.com',
  'images.ecency.com',
  'files.peakd.com',
];

// 외부 입력: Vercel 환경변수 NEXT_PUBLIC_TRUSTED_IMAGE_DOMAINS="a.com,b.com"
// (클라이언트 컴포넌트에서 쓰이므로 NEXT_PUBLIC_ 접두사가 필요)
const ENV_TRUSTED_DOMAINS = (
  process.env.NEXT_PUBLIC_TRUSTED_IMAGE_DOMAINS ||
  process.env.TRUSTED_IMAGE_DOMAINS ||
  ''
)
  .split(',')
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

const TRUSTED_DOMAINS = Array.from(
  new Set([...DEFAULT_TRUSTED_DOMAINS, ...ENV_TRUSTED_DOMAINS])
);

// ============================================================
// 콘텐츠 새니타이징
// ============================================================

/**
 * 콘텐츠를 안전하게 새니타이징합니다
 * @param {string} content - 새니타이징할 콘텐츠
 * @returns {string} - 새니타이징된 콘텐츠
 */
export const sanitizeContent = (content) => {
  if (typeof content !== 'string') {
    return '';
  }

  // 브라우저 환경에서만 DOMPurify 사용
  if (typeof window !== 'undefined') {
    try {
      return DOMPurify.sanitize(content, {
        ALLOWED_TAGS: [
          'p', 'br', 'strong', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
          'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'img',
        ],
        ALLOWED_ATTR: {
          a: ['href', 'title'],
          img: ['src', 'alt', 'title', 'width', 'height'],
          code: ['class'],
          pre: ['class'],
        },
        ALLOWED_URI_REGEXP: /^(?:(?:https?|ftp):\/\/|data:image\/)/i,
      });
    } catch (error) {
      console.warn('DOMPurify sanitization failed:', error);
      // DOMPurify 실패 시 기본 HTML 태그 제거로 폴백
      return content.replace(/<[^>]*>/g, '');
    }
  }

  // 서버 사이드에서는 기본적인 HTML 태그 제거
  return content.replace(/<[^>]*>/g, '');
};

// ============================================================
// 이미지 URL 검증
// ============================================================

/**
 * 이미지 URL이 안전한지 검증합니다
 * - 프로토콜-상대 URL(//...)을 https로 정규화
 * - 확장자 유무와 무관하게 허용 도메인만 확인
 * @param {string} url - 검증할 URL
 * @returns {boolean} - 안전한 URL인지 여부
 */
export const isValidImageUrl = (url) => {
  if (!url || typeof url !== 'string') return false;

  // //로 시작하는 프로토콜-상대 URL을 https로 정규화
  const normalized = url.startsWith('//') ? `https:${url}` : url;

  try {
    const urlObj = new URL(normalized);

    if (!['https:', 'http:'].includes(urlObj.protocol)) return false;

    const host = urlObj.hostname.toLowerCase();

    return TRUSTED_DOMAINS.some(
      (domain) => host === domain || host.endsWith('.' + domain)
    );
  } catch {
    return false;
  }
};

// ============================================================
// 기타 유틸
// ============================================================

/**
 * 텍스트를 안전하게 이스케이프합니다
 * @param {string} text - 이스케이프할 텍스트
 * @returns {string} - 이스케이프된 텍스트
 */
export const escapeHtml = (text) => {
  if (typeof text !== 'string') {
    return '';
  }

  // 브라우저 환경에서만 DOM 사용
  if (typeof window !== 'undefined') {
    try {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    } catch (error) {
      console.warn('HTML escape failed:', error);
    }
  }

  // 서버 사이드 또는 DOM 실패 시 기본 이스케이프
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * 제목을 안전하게 정리합니다
 * @param {string} title - 정리할 제목
 * @returns {string} - 정리된 제목
 */
export const sanitizeTitle = (title) => {
  if (typeof title !== 'string') {
    return '';
  }

  // 기본적인 HTML 태그 제거 및 특수문자 처리
  return title
    .replace(/<[^>]*>/g, '') // HTML 태그 제거
    .replace(/^[^ ]* /, '') // 첫 번째 단어 제거 (기존 로직 유지)
    .trim()
    .substring(0, 200); // 길이 제한
};
