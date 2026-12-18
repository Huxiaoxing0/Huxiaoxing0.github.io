import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getArticles, excerpt } from '../lib/content';
import { site, contentTypes } from '../data/site';
export async function GET(context: APIContext) {
  const articles = await getArticles();
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    trailingSlash: true,
    items: articles.map((article) => ({ title: article.data.title, pubDate: article.data.published, description: excerpt(article), link: '/articles/' + article.id + '/', categories: [contentTypes[article.data.type], ...article.data.tags] })),
    customData: '<language>zh-CN</language>',
  });
}
