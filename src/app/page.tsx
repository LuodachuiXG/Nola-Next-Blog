import PostCard from '@/app/post/_components/PostCard';
import { apiPostGetPosts } from '@/api/apiPost';
import PaginationContainer from '@/components/PaginationContainer';
import { stringToNumber } from '@/util/NumberUtil';
import { isInPageSizeList, PAGE_SIZE_LIST } from '@/util/ConstData';
import { redirect } from 'next/navigation';
import ErrorContainer from '@/components/ErrorContainer';
import PostFilterAlert from '@/app/post/_components/PostFilterAlert';
import { apiConfigGetBlogInfo } from '@/api/apiConfig';
import type { Metadata } from 'next';
import { SITE_ORIGIN } from '@/util/SeoUtil';

/**
 * 首页 SEO metadata：筛选参数页 canonical 归一并 noindex，分页页使用自引用 canonical
 */
export async function generateMetadata(props: {
  searchParams?: Promise<{ page?: string; tag?: string; category?: string }>;
}): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const page = stringToNumber(searchParams?.page, 1);
  if (searchParams?.tag || searchParams?.category) {
    return {
      alternates: { canonical: '/' },
      robots: { index: false, follow: true },
    };
  }
  if (page > 1) {
    return { alternates: { canonical: `/?page=${page}` } };
  }
  return { alternates: { canonical: '/' } };
}

// 文章缓存过期时间（秒）
export const revalidate = 0;

/**
 * 博客文章页面
 */
export default async function PostPage(props: {
  searchParams?: Promise<{
    page?: string;
    size?: string;
    tag?: string;
    category?: string;
  }>;
}) {
  const searchParams = await props.searchParams;

  const page = stringToNumber(searchParams?.page, 1);
  const size = stringToNumber(searchParams?.size, 40);
  const tagFilter = searchParams?.tag ?? null;
  const categoryFilter = searchParams?.category ?? null;

  if (searchParams?.size && !isInPageSizeList(searchParams?.size)) {
    // 当前传进来的是非法页码（不在 PAGE_SIZE_LIST 中）
    // 使用默认第一个页码
    redirect(`/?page=${page}&size=${PAGE_SIZE_LIST[2]}`);
  }

  // 获取文章列表和博客信息
  const [postRes, blogInfoRes] = await Promise.all([
    apiPostGetPosts(page, size, null, null, null, tagFilter, categoryFilter),
    apiConfigGetBlogInfo(),
  ]);

  if (postRes.errMsg) {
    return <ErrorContainer msg={postRes.errMsg} />;
  }

  // 文章列表
  const postList = postRes.data;

  const siteTitle = `${blogInfoRes.data?.title ?? 'Loac'}${blogInfoRes.data?.subtitle ? ` | ${blogInfoRes.data.subtitle}` : ''}`;
  const siteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteTitle,
    url: SITE_ORIGIN,
    description:
      'Loac 的个人技术博客，分享 Android、Java、Kotlin、Flutter、后端开发实战经验与日常折腾记录。',
    inLanguage: 'zh-CN',
  };

  return (
    <div className="flex flex-col h-full">
      <h1 className="sr-only">
        {tagFilter || categoryFilter
          ? `${tagFilter ?? categoryFilter} 相关文章 - ${siteTitle}`
          : siteTitle}
      </h1>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
      />
      <div className="flex-grow">
        {/* 文章列表 */}
        {postList && (
          <div className="p-4">
            {/*筛选条件显示*/}
            <PostFilterAlert
              tag={tagFilter}
              category={categoryFilter}
              count={postList.totalData}
            />
            <div className="h-full grid grid-flow-row-dense gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {postList.data?.map((post) => (
                <PostCard key={post.postId} post={post} />
              ))}
            </div>
          </div>
        )}
        {/*暂无文章*/}
        {(!postList || postList.totalData <= 0) && (
          <div className="w-full pl-4  text-3xl font-semibold text-gray-600 dark:text-white">
            暂无文章
          </div>
        )}
      </div>

      {/*分页组件*/}
      {postList && (
        <div className="flex justify-center py-2">
          <PaginationContainer pager={postList} route="/" />
        </div>
      )}
    </div>
  );
}