import type { Metadata } from 'next';
import NextLink from 'next/link';

export const metadata: Metadata = {
  title: '页面不存在',
  description: '您访问的文章或页面不存在，可能已被删除或链接有误。',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="w-full flex flex-col items-center justify-center gap-6 py-24 px-6">
      <p className="text-6xl font-bold text-default-300">404</p>
      <h1 className="text-2xl font-semibold text-foreground">页面或文章不存在</h1>
      <p className="text-default-500 text-center">
        您访问的内容可能已被删除、迁移，或者链接有误。
      </p>
      <NextLink
        href="/"
        className="px-5 py-2 rounded-md bg-primary text-white text-sm hover:opacity-90"
      >
        返回首页
      </NextLink>
    </div>
  );
}
