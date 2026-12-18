export interface SearchEntry {
  title: string; summary: string; url: string; type: string;
  topics: string[]; tags: string[]; text: string;
}
const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('zh-CN');
export function prepareSearch(entries: SearchEntry[]) {
  return entries.map(entry => {
    const title = normalize(entry.title);
    const headline = normalize([entry.title, entry.summary, entry.type, ...entry.tags, ...entry.topics].join(' '));
    return { entry, title, headline, text: headline + ' ' + normalize(entry.text) };
  });
}
export function searchEntries(index: ReturnType<typeof prepareSearch>, query: string, limit = 12) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const matches = index.filter(item => words.every(word => item.text.includes(word)))
    .map(item => ({ entry: item.entry, score: words.reduce((score, word) => score + (item.title.includes(word) ? 4 : item.headline.includes(word) ? 2 : 1), 0) }))
    .sort((a, b) => b.score - a.score);
  return { entries: matches.slice(0, limit).map(item => item.entry), total: matches.length };
}
