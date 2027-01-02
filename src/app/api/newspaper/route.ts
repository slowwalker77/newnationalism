import { NextRequest, NextResponse } from 'next/server';
import steem from 'steem';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const EURASIA_START_DATE = '2026-12-21';
const FALLBACK_ARTICLES_PER_SECTION = 5;
const PAGE_SIZE = 100;
const MAX_PAGES = 20;
// 신문에서 숨길 글의 고유주소
const HIDDEN = new Set<string>([
  'post-my9hmgov',
]);

const SECTIONS: { id: string; account: string; name: string; startDate?: string; ownPostsOnly?: boolean }[] = [
  { id: 'domestic', account: 'section-0', name: '국내문제' },
  { id: 'inter-korea', account: 'section-1', name: '남북관계' },
  { id: 'international', account: 'section-2', name: '국제정치' },
  { id: 'regional-conflicts', account: 'section-3', name: '지역분쟁' },
  { id: 'references', account: 'section-4', name: '참고자료' },
  { id: 'eurasia', account: 'lotusofmymom', name: '뉴스요약', startDate: EURASIA_START_DATE },
];

type RawPost = {
  author?: string;
  permlink?: string;
  title?: string;
  body?: string;
  created?: string;
  json_metadata?: string | Record<string, any>;
};

function getKoreaDate(value?: string) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error('날짜 형식이 올바르지 않습니다.');
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

function fetchBlogPosts(account: string, isEnough: (posts: RawPost[]) => boolean): Promise<RawPost[]> {
  return new Promise((resolve, reject) => {
    const collected: RawPost[] = [];
    const seen = new Set<string>();
    let page = 0;

    const fetchNextPage = () => {
      if (page >= MAX_PAGES) return resolve(collected);
      const last = collected[collected.length - 1];
      const query: Record<string, any> = { tag: account, limit: PAGE_SIZE };
      if (last?.author && last?.permlink) {
        query.start_author = last.author;
        query.start_permlink = last.permlink;
      }

      const timeout = setTimeout(() => reject(new Error(`${account}: Steem API 응답 시간 초과`)), 25000);
      steem.api.getDiscussionsByBlog(query, (error: any, posts: RawPost[]) => {
        clearTimeout(timeout);
        if (error) return reject(new Error(`${account}: ${error.message || '게시글 조회 실패'}`));
        if (!Array.isArray(posts) || posts.length === 0) return resolve(collected);

        const freshPosts = posts.filter((post) => {
          const key = `${post.author || ''}/${post.permlink || ''}`;
          if (!post.author || !post.permlink || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        collected.push(...freshPosts);
        page += 1;

        if (freshPosts.length === 0 || posts.length < PAGE_SIZE || isEnough(collected)) {
          return resolve(collected);
        }
        fetchNextPage();
      });
    };

    fetchNextPage();
  });
}

function parseMetadata(value: RawPost['json_metadata']) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return {}; }
}

function extractImages(body: string, metadata: any): string[] {
  const trustedHosts = ['steemitimages.com', 'images.hive.blog', 'cdn.steemitimages.com', 'i.imgur.com'];
  const fromMetadata = Array.isArray(metadata?.image) ? metadata.image : [];
  const fromMarkdown: string[] = [];
  const markdownImagePattern = /!\[[^\]]*\]\((https?:\/\/[^\s)]+)(?:\s+[^)]*)?\)/g;
  let markdownMatch: RegExpExecArray | null;
  while ((markdownMatch = markdownImagePattern.exec(body)) !== null) fromMarkdown.push(markdownMatch[1]);
  const fromHtml: string[] = [];
  const htmlImagePattern = /<img[^>]+src=["'](https?:\/\/[^"']+)["']/gi;
  let htmlMatch: RegExpExecArray | null;
  while ((htmlMatch = htmlImagePattern.exec(body)) !== null) fromHtml.push(htmlMatch[1]);
  return [...fromMetadata, ...fromMarkdown, ...fromHtml].filter((url, index, all) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || all.indexOf(url) !== index) return false;
    try { const host = new URL(url).hostname; return trustedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`)); }
    catch { return false; }
  });
}

function makeExcerpt(body: string, maxLength = 200) {
  const plain = body
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(?:#{1,6}\s|>|[-*+]\s|\d+\.\s)/gm, '')
    .replace(/[`*_~]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}…`;
}

function toArticle(post: RawPost) {
  const metadata = parseMetadata(post.json_metadata);
  return {
    author: post.author!,
    permlink: post.permlink!,
    title: post.title || '(제목 없음)',
    excerpt: makeExcerpt(post.body || ''),
    created: post.created!,
    images: extractImages(post.body || '', metadata),
    sourceUrl: `https://steemit.com/@${post.author}/${post.permlink}`,
    isArchive: true,
  };
}

async function loadSection(section: typeof SECTIONS[number], date: string, includeAll = false) {
  const isCandidate = (post: RawPost) => !HIDDEN.has(post.permlink || '') && Boolean(post.author && post.permlink && post.created)
    && (!section.ownPostsOnly || post.author === section.account);
  const posts = await fetchBlogPosts(section.account, (collected) => {
    // 시작일이 있는 섹션: 계정 본인의 글이 시작일 이전까지 내려가면 충분
    // (리블로그한 글은 작성일 순서가 아니므로 기준으로 삼지 않는다)
    if (section.startDate && collected.some((post) => post.author === section.account
      && post.created && getKoreaDate(post.created) < section.startDate!)) return true;
    // 전체 목록은 끝까지, 1면은 이전 기사가 채워질 때까지 읽는다
    if (includeAll) return false;
    return collected.filter((post) => isCandidate(post) && getKoreaDate(post.created) < date
      && (!section.startDate || getKoreaDate(post.created) >= section.startDate)).length >= FALLBACK_ARTICLES_PER_SECTION;
  });
  const validPosts = posts
    .filter(isCandidate)
    .filter((post) => {
      const postDate = getKoreaDate(post.created);
      if (postDate > date) return false;
      if (section.startDate && postDate < section.startDate) return false;
      return true;
    })
    .sort((a, b) => (b.created || '').localeCompare(a.created || ''));

  const todaysPosts = validPosts.filter((post) => getKoreaDate(post.created) === date);
  const previousPosts = validPosts.filter((post) => getKoreaDate(post.created) < date);
  const allArticles = validPosts.map((post) => ({
    ...toArticle(post),
    isArchive: getKoreaDate(post.created!) !== date,
  }));

  return {
    ...section,
    todayArticles: todaysPosts.map((post) => ({ ...toArticle(post), isArchive: false })),
    articles: previousPosts.slice(0, includeAll ? previousPosts.length : FALLBACK_ARTICLES_PER_SECTION).map(toArticle),
    allArticles,
    usedFallback: todaysPosts.length === 0,
    error: null,
  };
}

export async function GET(request: NextRequest) {
  const requestedDate = request.nextUrl.searchParams.get('date') || undefined;
  const requestedSection = request.nextUrl.searchParams.get('section') || '';
  let date: string;
  try { date = getKoreaDate(requestedDate); }
  catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '잘못된 날짜입니다.' }, { status: 400 });
  }

  if (requestedSection) {
    const section = SECTIONS.find((item) => item.id === requestedSection);
    if (!section) return NextResponse.json({ error: '존재하지 않는 분야입니다.' }, { status: 404 });
    try {
      const result = await loadSection(section, date, true);
      return NextResponse.json({ date, section: result }, {
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      });
    } catch (error) {
      return NextResponse.json({
        date,
        section: { ...section, todayArticles: [], articles: [], allArticles: [], usedFallback: false,
          error: error instanceof Error ? error.message : '조회 중 오류가 발생했습니다.' },
      }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
    }
  }

  const results = await Promise.all(SECTIONS.map(async (section) => {
    try {
      return await loadSection(section, date, false);
    } catch (error) {
      return { ...section, todayArticles: [], articles: [], allArticles: [], usedFallback: false,
        error: error instanceof Error ? error.message : '조회 중 오류가 발생했습니다.' };
    }
  }));

  const todayArticles = results.flatMap((section) => (section.todayArticles || []).map((article: any) => ({
    ...article, sectionName: section.name, sectionAccount: section.account,
  }))).sort((a, b) => {
    const order = ['section-0', 'section-1', 'section-2', 'section-3', 'lotusofmymom', 'section-4'];
    return order.indexOf(a.sectionAccount) - order.indexOf(b.sectionAccount) || b.created.localeCompare(a.created);
  });

  return NextResponse.json({ date, todayArticles, sections: results }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
