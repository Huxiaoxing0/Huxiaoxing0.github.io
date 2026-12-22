import test from 'node:test';
import assert from 'node:assert/strict';
import { articleId, articlesForTopic, lastModified, newestFirst, published, recentArticles, validateReferences } from '../src/lib/content-rules.ts';
import { articleSection, articleSourceUrl, articleTypeLabel, articleUrl, formatDate, indexDate } from '../src/lib/article-meta.ts';
import { knowledgeFolders, readingSequence } from '../src/lib/reading.ts';
import { prepareSearch, searchEntries } from '../src/lib/search.ts';

test('moving an article between folders preserves its public id', () => {
  assert.equal(articleId('knowledge/growth/user-lifecycle.md'), 'user-lifecycle');
  assert.equal(articleId('research\\2026\\user-lifecycle.md'), 'user-lifecycle');
  for (const name of ['中文.md', 'MixedCase.md', 'a b.md', 'note.mdx', '../_.md']) assert.throws(() => articleId(name));
});
test('dates sort consistently with stable identifiers as the tie breaker', () => {
  const date = new Date('2026-01-01');
  assert.deepEqual([{ id: 'z', date }, { id: 'a', date }].sort(newestFirst(item => item.date)).map(item => item.id), ['a', 'z']);
});
test('drafts are omitted from public content', () => {
  assert.deepEqual(published([{ data: {} }, { data: { draft: true } }, { data: { draft: false } }]), [{ data: {} }, { data: { draft: false } }]);
});
const article = (id, type = 'note', data = {}) => ({ id, data: {
  type, title: id, published: new Date('2026-01-01'), topics: ['growth'], tags: [], ...data,
} });
test('recent updates order revisions and publications across original article types', () => {
  const entries = [
    article('old-revised', 'research', { updated: new Date('2026-03-10') }),
    article('new', 'note', { published: new Date('2026-03-09') }),
    article('project', 'case', { workedOn: new Date('2025-01-01'), published: new Date('2026-03-08') }),
    article('older', 'review'),
    article('current', 'playbook', { updated: new Date('2026-03-11') }),
    article('draft', 'note', { published: new Date('2026-03-12'), draft: true }),
  ];
  const snapshot = structuredClone(entries);
  const result = recentArticles(entries, 'current');
  assert.deepEqual(result.map(entry => entry.id), ['old-revised', 'new', 'project']);
  assert.deepEqual(result.map(entry => entry.data.type), ['research', 'note', 'case']);
  assert.deepEqual(entries, snapshot);
  assert.equal(result[0], entries[0]);
});
test('recent updates have a stable tie order and handle small or empty libraries', () => {
  const entries = [article('z'), article('a'), article('m')];
  assert.deepEqual(recentArticles(entries, 'absent').map(entry => entry.id), ['a', 'm', 'z']);
  assert.deepEqual(recentArticles([], 'current'), []);
  assert.deepEqual(recentArticles([article('current')], 'current'), []);
  assert.deepEqual(recentArticles([article('hidden', 'note', { draft: true })], 'current'), []);
  assert.deepEqual(recentArticles(entries, 'current', 0), []);
  assert.deepEqual(recentArticles(entries, 'current', -1), []);
  assert.equal(recentArticles(entries, 'current', 1).length, 1);
});
test('revision dates do not replace publication dates or project work dates', () => {
  const entry = article('case', 'case', { workedOn: new Date('2025-06-01'), updated: new Date('2026-03-01') });
  assert.equal(formatDate(indexDate(entry)), '2025.06.01');
  assert.equal(formatDate(lastModified(entry)), '2026.03.01');
  const note = article('note', 'note', { updated: new Date('2026-03-01') });
  assert.equal(formatDate(indexDate(note)), '2026.01.01');
  assert.equal(formatDate(lastModified(article('new'))), '2026.01.01');
  assert.equal(formatDate(lastModified(article('same-day', 'note', { updated: new Date('2026-01-01') }))), '2026.01.01');
});
test('article metadata shares original links, sections and honest type labels', () => {
  for (const [type, path, label] of [
    ['note', '/map/', '知识笔记'], ['playbook', '/map/', '方法清单'],
    ['case', '/cases/', '项目实践'], ['research', '/research/', '商业研究'], ['review', '/archive/', '复盘手记'],
  ]) {
    const entry = article('stable-id', type);
    assert.equal(articleUrl(entry), '/articles/stable-id/');
    assert.equal(articleSection(entry).href, path);
    assert.equal(articleTypeLabel(entry), label);
  }
  assert.equal(articleTypeLabel(article('sample', 'case', { sample: true })), '项目框架');
  assert.throws(() => articleSection(article('unknown', 'unknown')), /栏目/);
  assert.equal(articleSourceUrl(article('pathless')), undefined);
  assert.ok(articleSourceUrl({ ...article('moved'), filePath: 'src\\content\\新目录\\moved.md' }).endsWith('/src/content/%E6%96%B0%E7%9B%AE%E5%BD%95/moved.md'));
});
test('knowledge folders and reading order omit drafts and preserve primary topics', () => {
  const entries = [
    article('growth', 'note', { topics: ['growth', 'commerce'] }),
    article('strategy', 'playbook', { topics: ['strategy'] }),
    article('commerce', 'note', { topics: ['commerce'] }),
    article('hidden', 'note', { draft: true }),
    article('case', 'case'),
  ];
  const folders = knowledgeFolders(entries);
  assert.deepEqual(folders.flatMap(folder => folder.entries.map(entry => entry.id)), ['strategy', 'growth', 'commerce']);
  assert.deepEqual(readingSequence(entries, entries[0]).map(entry => entry.id), ['strategy', 'growth', 'commerce']);
  assert.deepEqual(folders.find(folder => folder.id === 'commerce').entries.map(entry => entry.id), ['commerce']);
});
test('project reading order uses work dates and keeps research separate despite revisions', () => {
  const entries = [
    article('older', 'case', { workedOn: new Date('2025-01-01'), updated: new Date('2026-12-01') }),
    article('newer', 'case', { workedOn: new Date('2025-06-01') }),
    article('research', 'research'), article('draft', 'case', { draft: true }),
  ];
  assert.deepEqual(readingSequence(entries, entries[0]).map(entry => entry.id), ['newer', 'older']);
  assert.deepEqual(readingSequence(entries, entries[2]).map(entry => entry.id), ['research']);
});
test('a topic includes primary and secondary tags across published article types only', () => {
  const entries = [
    { data: { type: 'note', topics: ['ai'] } },
    { data: { type: 'research', topics: ['commerce', 'ai'] } },
    { data: { type: 'case', topics: ['ai', 'commerce'], draft: false } },
    { data: { type: 'playbook', topics: ['commerce'] } },
    { data: { type: 'review' } },
    { data: { type: 'note', topics: ['ai'], draft: true } },
  ];
  assert.deepEqual(articlesForTopic(entries, 'ai'), entries.slice(0, 3));
  assert.deepEqual(articlesForTopic(entries, 'commerce'), entries.slice(1, 4));
  assert.deepEqual(articlesForTopic(entries, 'growth'), []);
});
const study = { id: 'study', data: { type: 'research', brand: '美团' } };
const note = { id: 'note', data: { type: 'note' } };
test('references reject missing targets, duplicates, self links and public links to drafts', () => {
  assert.throws(() => validateReferences([study, study], [], []), /重复/);
  assert.throws(() => validateReferences([note], [{ id: 'book', data: { related: ['missing'] } }], []), /不存在/);
  assert.throws(() => validateReferences([{ ...note, data: { related: ['note'] } }], [], []), /自己/);
  assert.throws(() => validateReferences([{ ...note, data: { related: ['study'] } }, { ...study, data: { ...study.data, draft: true } }], [], []), /草稿/);
  assert.throws(() => validateReferences([], [{ id: 'a', data: {} }, { id: 'a', data: {} }], []), /重复/);
});
test('campaigns link exclusively to an explicit research reference of the same brand', () => {
  const campaign = { id: 'coupon', brand: '美团', research: 'study' };
  assert.doesNotThrow(() => validateReferences([study, note], [], [campaign, { id: 'unlinked', brand: '瑞幸' }]));
  assert.throws(() => validateReferences([study], [], [{ ...campaign, research: 'missing' }]), /不存在/);
  assert.throws(() => validateReferences([study, note], [], [{ ...campaign, research: 'note' }]), /同一品牌/);
  assert.throws(() => validateReferences([study], [], [{ ...campaign, brand: '瑞幸' }]), /同一品牌/);
  assert.throws(() => validateReferences([study], [], [campaign, campaign]), /重复/);
});
const entry = (title, text = '', type = '知识笔记') => ({ title, text, type, summary: '', url: '/test/', topics: [], tags: [] });
test('search normalizes full-width terms and matches words across fields', () => {
  const index = prepareSearch([entry('ＡＢ测试', '优惠券'), entry('美团', 'AB测试', '商业研究')]);
  assert.equal(searchEntries(index, 'ab测试').entries[0].title, 'ＡＢ测试');
  assert.equal(searchEntries(index, '美团 商业研究').total, 1);
  assert.equal(searchEntries(index, '无匹配').total, 0);
});
test('search returns the real total even when the visible list is capped', () => {
  const result = searchEntries(prepareSearch(Array.from({ length: 30 }, (_, i) => entry('优惠券' + i))), '优惠券');
  assert.equal(result.total, 30);
  assert.equal(result.entries.length, 12);
});
