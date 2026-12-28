import {
  apiPostGetPostById,
  apiPostGetPostBySlug,
  apiPostGetPostContent,
} from '@/api/apiPost';
import PostContentView from './_components/PostContentView';
import { stringToNumber } from '@/util/NumberUtil';
import type { Metadata } from 'next';
import PostInfoHead from './_components/PostInfoHead';
import CommentContainer from './_components/CommentContainer';
import { apiCommentGetComment } from '@/api/apiComment';
import { Post } from '@/models/Post';
import { isInPageSizeList } from '@/util/ConstData';
import { notFound, redirect } from 'next/navigation';
import { clsx } from 'clsx';
import ErrorContainer from '@/components/ErrorContainer';
import PostContentGate from './_components/PostContentGate';
import {
  buildPostDescription,
  getSiteSeoInfo,
  postAbsoluteUrl,
  toPublicImageUrl,
} from '@/util/SeoUtil';

type Props = {
  // 文章 ID
  id?: string;
  // 文章别名
  slug?: string;
  // 评论页码
  page?: string;
  // 评论每页大小
  size?: string;
};

/**
 * 根据文章数据动态生成 Metadata
 * @param props
 */
export async function generateMetadata(props: {
  searchParams?: Promise<Props>;
}): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const hasPostParams = searchParams?.id || searchParams?.slug;

  if (!hasPostParams) {
    return {
      title: '文章不存在',
      robots: { index: false, follow: false },
    };
  }

  const postRes = searchParams.id
    ? await apiPostGetPostById(stringToNumber(searchParams.id))
    : await apiPostGetPostBySlug(searchParams.slug ?? '');
  const post = postRes.data;

  if (!post) {
    return {
      title: '文章不存在',
      robots: { index: false, follow: false },
    };
  }

  const site = await getSiteSeoInfo();
  const description = buildPostDescription(post);
  const canonical = postAbsoluteUrl(post, site.origin);
  const imageUrl =
    toPublicImageUrl(resolveCoverRaw(post), site.origin) || site.logoUrl;
  const tagNames = post.tags?.map((t) => t.displayName) ?? [];
  const keywords = [
    post.title,
    ...tagNames,
    ...(post.category?.displayName ? [post.category.displayName] : []),
  ];

  return {
    title: post.title,
    description,
    keywords,
    alternates: { canonical },
    robots: post.encrypted
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url: canonical,
      publishedTime: new Date(post.createTime).toISOString(),
      modifiedTime: new Date(post.lastModifyTime ?? post.createTime).toISOString(),
      tags: tagNames,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

function resolveCoverRaw(post: Post): string | undefined {
  if (post.cover) return post.cover;
  if (post.category?.cover && post.category.unifiedCover) {
    return post.category.cover;
  }
  return undefined;
}

/**
 * 文章页面
 * ID 和 slug 至少提供一个
 */
export default async function PostPage(props: {
  searchParams?: Promise<Props>;
}) {
  const searchParams = await props.searchParams;

  const page = stringToNumber(searchParams?.page, 1);
  const size = stringToNumber(searchParams?.size, 40);

  // 是否传了文章参数（ID 或 Slug）
  const hasPostParams = searchParams?.id || searchParams?.slug;

  // 没有传文章参数，直接返回真实 HTTP 404
  if (!hasPostParams) notFound();

  if (searchParams?.size && !isInPageSizeList(searchParams?.size)) {
    // 当前传进来的是非法页码（不在 PAGE_SIZE_LIST 中）
    // 使用默认页码
    if (searchParams?.id) {
      redirect(`/post?id=${searchParams.id}`);
    } else if (searchParams?.slug) {
      redirect(`/post?slug=${searchParams.slug}`);
    } else {
      redirect(`/`);
    }
  }

  const [postContentRes, commentRes] = await Promise.all([
    apiPostGetPostContent(
      searchParams?.id ? stringToNumber(searchParams?.id) : undefined,
      searchParams?.slug,
    ),
    apiCommentGetComment(
      searchParams?.id ? stringToNumber(searchParams?.id) : null,
      searchParams?.slug ?? null,
      page,
      size,
    ),
  ]);

  const postContent = postContentRes.data;

  const comments = commentRes.data;

  // Markdown 文章内容
  const content = postContent?.content ?? '';

  if (postContentRes.errMsg || !postContent) {
    // 无法区分"文章不存在"和"加密文章拒绝访问"(两者都返回 409)
    // 取文章信息确认:文章不存在返回真实 404，加密文章渲染密码闸门
    const postRes = searchParams?.id
      ? await apiPostGetPostById(stringToNumber(searchParams.id))
      : await apiPostGetPostBySlug(searchParams?.slug ?? '');
    const post = postRes.data;

    if (!post) {
      notFound();
    }

    if (post.encrypted) {
      return (
        <div className="fadeIn-container flex justify-center">
          <div className="w-full overflow-x-hidden">
            <div className="flex flex-col items-center overflow-hidden w-dvw md:w-auto relative">
              <div className="w-dvw md:max-w-[70ch] lg:max-w-[80ch] 2xl:max-w-[110ch] my-0 md:my-5 rounded-none md:rounded-xl bg-white dark:bg-[#1B1C20] md:border-1 border-[#E3E8F7] dark:border-[#3D3D3F] shadow-lg">
                {/*文章信息头*/}
                <PostInfoHead post={post} />
                {/*加密文章闸门,解锁成功后渲染正文*/}
                <PostContentGate
                  id={
                    searchParams?.id
                      ? stringToNumber(searchParams.id)
                      : undefined
                  }
                  slug={searchParams?.slug}
                  post={post}
                />
                <PostDivider />
                {/*评论组件*/}
                <CommentContainer post={post} commentList={comments} />
              </div>
            </div>
          </div>
        </div>
      );
    }

    return <ErrorContainer msg={postContentRes.errMsg ?? '未知错误'} />;
  }

  const post = postContent.post;
  const site = await getSiteSeoInfo();
  const canonicalUrl = postAbsoluteUrl(post, site.origin);
  const description = buildPostDescription(post, content);
  const tagNames = post.tags?.map((t) => t.displayName) ?? [];
  const coverImageUrl =
    toPublicImageUrl(resolveCoverRaw(post), site.origin) || site.logoUrl;
  const authorName = site.blogger;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description,
      ...(coverImageUrl ? { image: [coverImageUrl] } : {}),
      author: { '@type': 'Person', name: authorName },
      publisher: {
        '@type': 'Organization',
        name: site.fullTitle,
        ...(site.logoUrl
          ? { logo: { '@type': 'ImageObject', url: site.logoUrl } }
          : {}),
      },
      datePublished: new Date(post.createTime).toISOString(),
      dateModified: new Date(post.lastModifyTime ?? post.createTime).toISOString(),
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      url: canonicalUrl,
      inLanguage: 'zh-CN',
      ...(tagNames.length > 0 ? { keywords: tagNames.join(', ') } : {}),
      ...(post.category ? { articleSection: post.category.displayName } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: site.origin },
        ...(post.category
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: post.category.displayName,
                item: `${site.origin}/?category=${encodeURIComponent(post.category.displayName)}`,
              },
            ]
          : []),
        {
          '@type': 'ListItem',
          position: post.category ? 3 : 2,
          name: post.title,
          item: canonicalUrl,
        },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <div className="fadeIn-container flex justify-center">
        <div className="w-full overflow-x-hidden">
          <div className="flex flex-col items-center overflow-hidden w-dvw md:w-auto relative">
            <div className="w-dvw md:max-w-[70ch] lg:max-w-[80ch] 2xl:max-w-[110ch] my-0 md:my-5 rounded-none md:rounded-xl bg-white dark:bg-[#1B1C20] md:border-1 border-[#E3E8F7] dark:border-[#3D3D3F] shadow-lg">
              {/*文章信息头*/}
              <PostInfoHead post={postContent.post} />
              {/*文章*/}
              <PostContentView content={content} />

              <PostDivider />

              {/*评论组件*/}
              <CommentContainer
                post={postContent.post}
                commentList={comments}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * 分割线（水平）
 * @param className
 * @param hasMargin 是否有默认的边距（默认有 true）
 */
function PostDivider({
  className,
  hasMargin,
}: {
  className?: string;
  hasMargin?: boolean;
}) {
  return (
    <div
      className={clsx(className, 'w-full flex flex-col items-center gap-4', {
        'my-16 px-5': hasMargin ?? true,
      })}
    >
      {/*线*/}
      <div className="w-full h-divider bg-divider"></div>
    </div>
  );
}

