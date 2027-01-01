import type { Metadata } from 'next';
import StoryClient from './StoryClient';
import { SITE_NAME, getPost, postDescription, postImages, storyUrl } from '@/lib/steem-server';

type Props = { params: { author: string; permlink: string } };

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const author = decodeURIComponent(params.author);
  const permlink = decodeURIComponent(params.permlink);
  const post = await getPost(author, permlink);
  if (!post) return { title: `${SITE_NAME} | 디지털 신문` };

  const description = postDescription(post);
  const images = postImages(post);
  const url = storyUrl(post.author, post.permlink);

  return {
    title: `${post.title} | ${SITE_NAME}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url,
      siteName: SITE_NAME,
      locale: 'ko_KR',
      publishedTime: `${post.created}Z`,
      authors: [`@${post.author}`],
      images: images.length ? [{ url: images[0] }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: images.length ? [images[0]] : undefined,
    },
  };
}

export default async function NewspaperArticlePage({ params }: Props) {
  const author = decodeURIComponent(params.author);
  const permlink = decodeURIComponent(params.permlink);
  const post = await getPost(author, permlink);

  const initialArticle = post ? {
    author: post.author,
    permlink: post.permlink,
    title: post.title || '(제목 없음)',
    body: post.body || '',
    created: post.created,
    sourceUrl: `https://steemit.com/@${post.author}/${post.permlink}`,
  } : null;

  const jsonLd = post ? {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: postDescription(post),
    datePublished: `${post.created}Z`,
    author: { '@type': 'Person', name: `@${post.author}` },
    publisher: { '@type': 'Organization', name: SITE_NAME },
    mainEntityOfPage: storyUrl(post.author, post.permlink),
    image: postImages(post)[0],
  } : null;

  return <>
    {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    <StoryClient initialArticle={initialArticle} />
  </>;
}
