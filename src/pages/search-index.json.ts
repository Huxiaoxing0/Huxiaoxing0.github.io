import type { APIRoute } from 'astro';
import { getLibrary, excerpt, articleUrl } from '../lib/content';
import { contentTypes, domains } from '../data/site';
export const GET: APIRoute = async () => {
  const { articles, books } = await getLibrary();
  const entries = articles.map((article) => ({
    title: article.data.title,
    summary: excerpt(article),
    url: articleUrl(article),
    type: article.data.type === 'case' && article.data.sample ? '项目框架' : contentTypes[article.data.type],
    topics: article.data.topics.map((id) => domains.find((domain) => domain.id === id)?.title || id),
    tags: [...article.data.tags, ...(article.data.type === 'research' ? [article.data.brand, article.data.area, '外部研究'] : article.data.type === 'case' ? [article.data.area] : article.data.type === 'review' ? [article.data.period] : [])],
    text: (article.body || '').replace(/[#*>_|\x60]/g, '').replace(/\s+/g, ' '),
  }));
  entries.push(...books.map(({ id, data }) => ({
    title: data.title, summary: data.takeaway || data.author || data.status, url: '/books/#entry-' + id, type: '书架',
    topics: [], tags: [data.author, data.status], text: [data.title, data.author, data.takeaway].join(' '),
  })));
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
