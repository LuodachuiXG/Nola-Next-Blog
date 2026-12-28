import { Post } from '@/models/Post';

export const SITE_ORIGIN = 'https://loac.cc';
export const SITE_NAME = 'Loac | 我不是罗大锤';

/**
 * 将图片地址统一为公网可访问的绝对 URL（避免把 127.0.0.1:8098 暴露给搜索引擎）
 */
export function toPublicImageUrl(imgUrl: string | null | undefined): string {
  if (!imgUrl || !imgUrl.trim()) return `${SITE_ORIGIN}/logo`;
  let u = imgUrl.trim().replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i, '');
  if (u.startsWith('http')) return u;
  return `${SITE_ORIGIN}${u.startsWith('/') ? u : '/' + u}`;
}
export const DEFAULT_DESCRIPTION =
  'Loac 的个人技术博客，分享 Android、Java、Kotlin、Flutter、后端开发实战经验与日常折腾记录。';

/**
 * 文章规范 URL（统一使用 slug，避免 ?id= 和多组 query 参数产生重复收录）
 */
export function postCanonicalUrl(post: Pick<Post, 'slug' | 'postId'>): string {
  if (post.slug && post.slug.trim().length > 0) {
    return `/post?slug=${encodeURIComponent(post.slug)}`;
  }
  return `/post?id=${post.postId}`;
}

export function postAbsoluteUrl(post: Pick<Post, 'slug' | 'postId'>): string {
  const rel = postCanonicalUrl(post);
  return `${SITE_ORIGIN}${rel}`;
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
 * 文章 SEO 描述：优先用摘要，其次用正文纯文本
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
  return `${post.title}${parts.length > 0 ? `。${parts.join('，')}` : ''} - 来自 Loac 的技术博客。`;
}
