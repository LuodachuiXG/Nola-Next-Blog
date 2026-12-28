import { headers } from 'next/headers';
import { apiConfigGetBlogInfo } from '@/api/apiConfig';
import { Post } from '@/models/Post';

/**
 * 站点根地址：优先读环境变量 SITE_URL（可选），否则按当前请求的反向代理头动态解析。
 * 不在代码中写死任何个人域名，方便开源使用者直接部署在自己的域名下。
 */
export async function getSiteOrigin(): Promise<string> {
  const envUrl = process.env.SITE_URL?.trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;

  const h = await headers();
  const rawHost = (h.get('x-forwarded-host') || h.get('host') || '')
    .split(',')[0]
    .trim();
  const host = /^[A-Za-z0-9.\-:[\]]+$/.test(rawHost) ? rawHost : 'localhost:3000';
  const rawProto = (h.get('x-forwarded-proto') || '').split(',')[0].trim();
  const isLocal = /^(localhost|127\.0\.0\.1)(:|$)/i.test(host);
  const proto =
    rawProto === 'http' || rawProto === 'https'
      ? rawProto
      : isLocal
        ? 'http'
        : 'https';
  return `${proto}://${host}`;
}

/**
 * 将图片地址统一为公网可访问的绝对 URL（避免把内网回环地址 127.0.0.1 暴露给搜索引擎）
 */
export function toPublicImageUrl(
  imgUrl: string | null | undefined,
  origin: string,
): string {
  if (!imgUrl || !imgUrl.trim()) return '';
  const u = imgUrl
    .trim()
    .replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i, '');
  if (u.startsWith('http')) return u;
  return `${origin}${u.startsWith('/') ? u : '/' + u}`;
}

export interface SiteSeoInfo {
  origin: string;
  title: string;
  subtitle: string;
  fullTitle: string;
  blogger: string;
  description: string;
  logoUrl: string;
  iconUrl: string;
  keywords: string[];
}

/**
 * 从后端博客配置接口读取站点名称、副标题、博主、Logo、图标等，用于各页面 SEO
 */
export async function getSiteSeoInfo(): Promise<SiteSeoInfo> {
  const [origin, blogRes] = await Promise.all([
    getSiteOrigin(),
    apiConfigGetBlogInfo().catch(() => null),
  ]);
  const blog = blogRes?.data ?? null;
  const title = blog?.title?.trim() || 'Nola';
  const subtitle = blog?.subtitle?.trim() || '';
  const fullTitle = subtitle ? `${title} | ${subtitle}` : title;
  const blogger = blog?.blogger?.trim() || title;
  const keywords = Array.from(
    new Set(
      [blog?.title, blog?.subtitle, blog?.blogger]
        .map((v) => v?.trim())
        .filter((v): v is string => Boolean(v)),
    ),
  );
  return {
    origin,
    title,
    subtitle,
    fullTitle,
    blogger,
    description: subtitle || fullTitle,
    logoUrl: toPublicImageUrl(blog?.logo || blog?.favicon, origin),
    iconUrl: toPublicImageUrl(blog?.favicon || blog?.logo, origin),
    keywords,
  };
}

/**
 * 文章规范 URL（统一使用 slug，避免 ?id= 和多组 query 参数产生重复收录）
 */
export function postCanonicalUrl(post: Pick<Post, 'slug' | 'postId'>): string {
  if (post.slug && post.slug.trim().length > 0) {
    return `/post?slug=${encodeURIComponent(post.slug)}`;
  }
  return `/post?id=${post.postId}`;
}

export function postAbsoluteUrl(
  post: Pick<Post, 'slug' | 'postId'>,
  origin: string,
): string {
  return `${origin}${postCanonicalUrl(post)}`;
}

/**
 * 粗略去除 Markdown 语法标记，提取适合 meta description 的纯文本
 */
export function plainTextFromMarkdown(markdown: string, maxLength = 160): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/[*_~>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

/**
 * 文章 SEO 描述：优先用摘要，其次用正文纯文本，最后回退到标题与分类/标签
 */
export function buildPostDescription(
  post: Pick<Post, 'title' | 'excerpt' | 'encrypted' | 'category' | 'tags'>,
  contentMarkdown?: string,
): string {
  if (post.encrypted) {
    return `《${post.title}》是一篇加密文章，请输入密码查看全文内容。`;
  }
  if (post.excerpt && post.excerpt.trim().length > 0) {
    const cleaned = plainTextFromMarkdown(post.excerpt, 160);
    if (cleaned) return cleaned;
  }
  if (contentMarkdown && contentMarkdown.trim().length > 0) {
    const cleaned = plainTextFromMarkdown(contentMarkdown, 160);
    if (cleaned) return cleaned;
  }
  const tagNames = post.tags?.map((t) => t.displayName).filter(Boolean) ?? [];
  const parts = [
    post.category?.displayName ? `分类：${post.category.displayName}` : '',
    tagNames.length > 0 ? `标签：${tagNames.slice(0, 5).join('、')}` : '',
  ].filter(Boolean);
  return `${post.title}${parts.length > 0 ? `。${parts.join('，')}` : ''}`;
}
