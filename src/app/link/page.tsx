import { Metadata } from 'next';
import { getSiteSeoInfo } from '@/util/SeoUtil';
import { apiLinkGetLinks } from '@/api/apiLink';
import LinkCard from './_components/LinkCard';
import ErrorContainer from '@/components/ErrorContainer';

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSeoInfo();
  return {
    title: '友情链接',
    description: `${site.fullTitle} 的友情链接。`,
    alternates: { canonical: '/link' },
  };
}

export const revalidate = 0;

/**
 * 友情链接页面
 * @constructor
 */
export default async function LinkPage() {
  // 默认获取所有友情链接，不分页
  const [linkRes] = await Promise.all([apiLinkGetLinks(0, 0)]);

  if (linkRes.errMsg) {
    return <ErrorContainer msg={linkRes.errMsg} />;
  }

  // 正常链接
  const linkList = linkRes.data?.data?.filter((link) => !link.isLost) ?? [];

  // 已失联的链接
  const ripLink = linkRes.data?.data?.filter((link) => link.isLost) ?? [];

  // 总友情链接数量
  const totalData = linkRes?.data?.totalData ?? 0;
  return (
    <div className="flex flex-col h-full">
      <div className="pt-6 pl-6 pr-1 text-3xl font-semibold text-gray-600 select-none dark:text-white">
        <p>{totalData > 0 ? `@ ${totalData} 个友联` : '暂无友联'}</p>
      </div>

      <div className="flex-grow">
        {linkList ? (
          <div className="p-4">
            <div className="flex gap-4 flex-wrap">
              {/*先显示正常链接*/}
              {linkList.map((link, i) => (
                <LinkCard link={link} key={i} />
              ))}

              {/*再显示失联链接*/}
              {ripLink.map((link, i) => (
                <LinkCard link={link} key={i} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
