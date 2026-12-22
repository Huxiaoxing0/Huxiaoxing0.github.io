import type { CollectionEntry } from 'astro:content';
import { site, nav, contentTypes, type DomainId } from '../data/site.ts';
import { articlesForTopic } from './content-rules.ts';

export type Article = CollectionEntry<'articles'>;

export function articleUrl(article: Pick<Article, 'id'>) {
  return '/articles/' + article.id + '/';
}
export function articleSection(article: Article) {
  const section = nav.find(section => section.types.includes(article.data.type));
  if (!section) throw new Error(`文章类型尚未配置栏目 ${article.data.type}`);
  return section;
}
export function articleTopicSection(article: Article) {
  const section = nav.find(section => section.topic && article.data.topics.includes(section.topic));
  return section && { label: section.label, href: section.href + '#entry-' + article.id };
}
export function articleTypeLabel(article: Article) {
  return article.data.type === 'case' && article.data.sample ? '项目框架' : contentTypes[article.data.type];
}
export function articleSourceUrl(article: Article) {
  if (!article.filePath) return undefined;
  return site.repository + '/blob/main/' + article.filePath.replaceAll('\\', '/').split('/').map(encodeURIComponent).join('/');
}
export function articleIndex(articles: Article[], type: Article['data']['type']) {
  return articles.filter(article => article.data.type === type).map(article => ({
    id: article.id, title: article.data.title, date: indexDate(article), href: articleUrl(article),
    label: article.data.type === 'research' ? article.data.brand + ' · ' + article.data.area
      : article.data.type === 'case' ? article.data.area
      : article.data.type === 'review' ? article.data.period : '',
  }));
}
export function topicIndex(articles: Article[], topic: DomainId) {
  return articlesForTopic(articles, topic).map(article => ({
    id: article.id, title: article.data.title, date: article.data.published, href: articleUrl(article),
    label: articleTypeLabel(article),
  }));
}
export function formatDate(date: Date) {
  return date.toISOString().slice(0, 10).replaceAll('-', '.');
}
// 项目索引沿需求发生时间排列，其余栏目沿记录发布日期排列。
export function indexDate({ data }: Article) {
  return data.type === 'case' && data.workedOn ? data.workedOn : data.published;
}
export function excerpt(article: Article) {
  return article.data.summary || article.body?.replace(/[#*>_|`]/g, '').trim().slice(0, 95) || article.data.title;
}
