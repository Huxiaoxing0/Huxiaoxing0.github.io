import { indexDate, type Article } from './article-meta.ts';
import { domains } from '../data/site.ts';
import { newestFirst, published } from './content-rules.ts';

export const isKnowledgeNote = (article: Article) => article.data.type === 'note' || article.data.type === 'playbook';

export function knowledgeFolders(articles: Article[]) {
  const notes = published(articles).filter(isKnowledgeNote)
    .toSorted(newestFirst(article => article.data.published));
  return domains.map(domain => ({
    ...domain,
    entries: notes.filter(article => article.data.topics[0] === domain.id),
  }));
}

export function readingSequence(articles: Article[], current: Article) {
  if (isKnowledgeNote(current)) return knowledgeFolders(articles).flatMap(folder => folder.entries);
  return published(articles).filter(article => article.data.type === current.data.type)
    .toSorted(newestFirst(indexDate));
}

export function readingSection(article: Article) {
  if (article.data.type === 'case') return article.data.area;
  if (article.data.type === 'research') return article.data.brand + ' · ' + article.data.area;
  if (article.data.type === 'review') return article.data.period + '复盘';
  return domains.find(domain => domain.id === article.data.topics[0])?.title || '知识地图';
}
