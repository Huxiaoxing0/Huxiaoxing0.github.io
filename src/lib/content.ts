import { getCollection } from 'astro:content';
import bookRecords from '../data/books.json';
import { campaigns } from '../data/campaigns';
import { newestFirst, published, validateReferences } from './content-rules';

export async function getLibrary() {
  const [articles, books] = await Promise.all([
    getCollection('articles'),
    bookRecords.length ? getCollection('books') : Promise.resolve([]),
  ]);
  validateReferences(articles, books, campaigns);
  return { articles: published(articles).sort(newestFirst(article => article.data.published)), books: published(books) };
}
export async function getArticles() {
  return (await getLibrary()).articles;
}
