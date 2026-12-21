import test from 'node:test';
import assert from 'node:assert/strict';
import { articleId, articlesForTopic, newestFirst, published, validateReferences } from '../src/lib/content-rules.ts';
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
