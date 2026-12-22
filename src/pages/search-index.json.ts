import type { APIRoute } from 'astro';
import { getLibrary } from '../lib/content';
import { excerpt, articleUrl, articleTypeLabel, articleTopicSection } from '../lib/article-meta';
import { domains } from '../data/site';
export const GET: APIRoute = async () => {
  const { articles, books } = await getLibrary();
  const entries = articles.map((article) => {
    const { data } = article;
    const tags = [...data.tags];
    if (data.type === 'research') tags.push(data.brand, data.area, '外部研究');
    if (data.type === 'case') tags.push(data.area);
    if (data.type === 'review') tags.push(data.period);
    const topic = articleTopicSection(article);
    if (topic) tags.push(topic.label.replaceAll(' ', ''));
    return {
      title: data.title,
      summary: excerpt(article),
      url: articleUrl(article),
      type: articleTypeLabel(article),
      topics: data.topics.map((id) => domains.find((domain) => domain.id === id)?.title || id),
      tags,
      text: (article.body || '').replace(/[#*>_|\x60]/g, '').replace(/\s+/g, ' '),
    };
  });
  entries.push(...books.map(({ id, data }) => ({
    title: data.title, summary: data.takeaway || data.author || data.status, url: '/books/#entry-' + id, type: '书架',
    topics: [], tags: [data.author, data.status], text: [data.title, data.author, data.takeaway].join(' '),
  })));
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
