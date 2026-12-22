// Shared by the content loader and Node tests, without an Astro runtime dependency.
const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function articleId(entry: string) {
  const id = entry.replaceAll('\\', '/').split('/').at(-1)!.replace(/\.md$/, '');
  if (!identifier.test(id)) throw new Error(`文章文件名需要使用英文小写、数字与短横线 ${entry}`);
  return id;
}
export function published<T extends { data: { draft?: boolean } }>(entries: readonly T[]) {
  return entries.filter(entry => !entry.data.draft);
}
export function articlesForTopic<T extends { data: { topics?: readonly string[]; draft?: boolean } }>(entries: T[], topic: string) {
  return published(entries).filter(entry => entry.data.topics?.includes(topic));
}
export function newestFirst<T extends { id: string }>(date: (entry: T) => Date) {
  return (a: T, b: T) => date(b).getTime() - date(a).getTime() || a.id.localeCompare(b.id, 'en');
}
interface DatedArticle { id: string; data: { published: Date; updated?: Date; draft?: boolean } }
// 修订不改变原栏目、前后篇与 RSS 的发布顺序。
export function lastModified(article: DatedArticle) {
  return article.data.updated ?? article.data.published;
}
export function recentArticles<T extends DatedArticle>(entries: readonly T[], currentId: string, limit = 3) {
  return published(entries).filter(article => article.id !== currentId)
    .sort(newestFirst(lastModified)).slice(0, Math.max(0, limit));
}
interface ReferencedEntry {
  id: string;
  data: { draft?: boolean; related?: readonly string[]; type?: string; brand?: string };
}
interface CampaignReference { id: string; brand: string; research?: string }
export function validateReferences(articles: ReferencedEntry[], books: ReferencedEntry[], campaigns: readonly CampaignReference[]) {
  const byId = new Map(articles.map(article => [article.id, article]));
  if (byId.size !== articles.length) throw new Error('文章标识重复，请检查不同目录中的同名文件');
  if (new Set(books.map(book => book.id)).size !== books.length) throw new Error('书架记录的 id 重复');
  for (const book of books) if (!identifier.test(book.id)) throw new Error(`书架 id 格式不正确 ${book.id}`);
  for (const entry of [...articles, ...books]) {
    for (const id of entry.data.related ?? []) {
      const target = byId.get(id);
      if (!target) throw new Error(`${entry.id} 引用了不存在的文章 ${id}`);
      if (!entry.data.draft && target.data.draft) throw new Error(`${entry.id} 引用了尚未发布的草稿 ${id}`);
      if (entry.id === id && articles.includes(entry)) throw new Error(`${entry.id} 不能关联自己`);
    }
  }
  const campaignIds = new Set<string>();
  for (const campaign of campaigns) {
    if (campaignIds.has(campaign.id)) throw new Error(`首页活动标识重复 ${campaign.id}`);
    campaignIds.add(campaign.id);
    if (!campaign.research) continue;
    const target = byId.get(campaign.research);
    if (!target) throw new Error(`${campaign.id} 对应的商业研究不存在 ${campaign.research}`);
    if (target.data.type !== 'research' || target.data.brand !== campaign.brand) throw new Error(`${campaign.id} 必须关联同一品牌的商业研究`);
  }
}
