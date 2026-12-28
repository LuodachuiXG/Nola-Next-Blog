import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // Configure `pageExtensions` to include markdown and MDX files
  pageExtensions: ['js', 'jsx', 'ts', 'tsx'],
  // isomorphic-dompurify 依赖 jsdom，webpack external 化后 require 失败
  // 让 Node 原生加载，避免 "Cannot read properties of undefined (reading 'bind')"
  serverExternalPackages: ['isomorphic-dompurify'],
  // 强制搜索引擎爬虫走阻塞式 HTML 渲染，保证 title/description/canonical 直接在 <head> 中输出
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|Baiduspider|Bytespider|360Spider|YisouSpider|Sogou|Yandex|Bingbot|BingPreview|applebot|facebookexternalhit|Twitterbot|LinkedInBot|Slackbot/i,
};

export default nextConfig;
