import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getArticles } from '../lib/content';
import { excerpt, articleUrl, articleTypeLabel } from '../lib/article-meta';
import { site } from '../data/site';
export async function GET(context: APIContext) {
  const articles = await getArticles();
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    trailingSlash: true,
    items: articles.map((article) => ({
      title: article.data.title,
      pubDate: article.data.published,
      description: excerpt(article),
      link: articleUrl(article),
      categories: [articleTypeLabel(article), ...article.data.tags],
    })),
    customData: '<language>zh-CN</language>',
  });
}
