import './globals.css';
import { Providers } from './providers';
import Navbar from '@/components/Navbar';
import { apiConfigGetBlogInfo } from '@/api/apiConfig';
import Sidebar from '@/components/Sidebar';
import { apiMenuGetMenuItem } from '@/api/apiMenu';
import { Metadata, Viewport } from 'next';
import Footer from '@/components/Footer';
import { Suspense } from 'react';
import { Skeleton } from '@heroui/skeleton';
import { getSiteSeoInfo } from '@/util/SeoUtil';

export const viewport: Viewport = {
  initialScale: 1,
  width: 'device-width',
};

/**
 * 根据博客信息动态生成 Metadata 数据
 */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSeoInfo();

  return {
    metadataBase: new URL(site.origin),
    title: {
      template: `%s - ${site.fullTitle}`,
      default: site.fullTitle,
    },
    description: site.description,
    keywords: site.keywords,
    applicationName: site.fullTitle,
    authors: [{ name: site.blogger, url: site.origin }],
    creator: site.blogger,
    publisher: site.fullTitle,
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: 'website',
      locale: 'zh_CN',
      url: site.origin,
      siteName: site.fullTitle,
      title: site.fullTitle,
      description: site.description,
      ...(site.logoUrl ? { images: [site.logoUrl] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: site.fullTitle,
      description: site.description,
      ...(site.logoUrl ? { images: [site.logoUrl] } : {}),
    },
    // 博客图标
    ...(site.iconUrl
      ? {
          icons: [
            {
              url: site.iconUrl,
              rel: 'icon',
            },
          ] as NonNullable<Metadata['icons']>,
        }
      : {}),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // 博客信息响应、菜单项响应、概览数据
  const [blogInfoRes, menuItemRes] = await Promise.all([
    apiConfigGetBlogInfo(),
    apiMenuGetMenuItem()
  ]);

  // 博客信息
  const blogInfo = blogInfoRes.data;
  // 菜单项
  const menuItems = menuItemRes.data;
  const site = await getSiteSeoInfo();

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${site.fullTitle} RSS`}
          href={`${site.origin}/rss.xml`}
        />
      </head>
      <body className="w-dvw h-dvh antialiased bg-background text-foreground overflow-clip">
        <Providers>
          <div className="w-dvw h-dvh relative overflow-y-auto scroll-smooth dark:bg-[#18171D] bg-[#F7F9FF]">
            <aside className="fixed top-0 left-0 z-10">
              {/*窄屏 NavBar*/}
              <div className="md:hidden">
                <Navbar blogInfo={blogInfo} menuItems={menuItems} />
              </div>
              {/*宽屏 NavBar*/}
              <div className="hidden md:block">
                <Sidebar blogInfo={blogInfo} menuItems={menuItems} />
              </div>
            </aside>
            <div className="absolute w-full h-full md:w-[calc(100%-4rem)] lg:w-[calc(100%-18rem)] left-0 md:left-16 lg:left-72 top-0 pt-14 md:pt-0 flex flex-col flex-grow z-0">
              <main className="flex-grow">{children}</main>
              <footer>
                <Suspense fallback={<Skeleton className="w-full h-16" />}>
                  <Footer />
                </Suspense>
              </footer>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
