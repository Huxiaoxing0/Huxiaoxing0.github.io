import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import bookRecords from './data/books.json';
import { domains } from './data/site';
import { articleId } from './lib/content-rules';

const date = z.union([z.date(), z.iso.date()]).pipe(z.coerce.date());
const topics = z.array(z.enum(domains.map((domain) => domain.id)));
const common = z.object({
  title: z.string().trim().min(1),
  summary: z.string().default(''),
  tags: z.array(z.string()).default([]),
  published: date,
  updated: date.optional(),
  status: z.enum(['阅读整理', '个人推演', '模拟验证', '项目实践']).optional(),
  sample: z.boolean().default(false),
  draft: z.boolean().default(false),
  related: z.array(z.string()).default([]),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles', generateId: ({ entry }) => articleId(entry) }),
  schema: z.discriminatedUnion('type', [
    common.extend({ type: z.enum(['note', 'playbook']), topics: topics.min(1) }),
    common.extend({
      type: z.literal('case'),
      area: z.string().trim().min(1),
      workedOn: date.optional(),
      topics: topics.default([]),
    }),
    common.extend({
      type: z.literal('research'),
      brand: z.string().trim().min(1),
      area: z.string().trim().min(1),
      topics: topics.default([]),
      sources: z.array(z.object({
        title: z.string().trim().min(1),
        url: z.url().refine(value => /^https?:\/\//.test(value), { message: '资料来源需要使用 http 或 https 链接' }),
        published: date.optional(),
      })).default([]),
    }),
    common.extend({
      type: z.literal('review'),
      period: z.enum(['日常', '月度', '阶段']),
      topics: topics.default([]),
    }),
  ]).refine((entry) => entry.type !== 'case' || entry.draft || entry.sample || entry.workedOn, {
    message: '真实案例需要填写需求日期 workedOn',
  }).refine((entry) => entry.type !== 'research' || entry.draft || entry.sources.length > 0, {
    message: '商业研究发布前需要补充公开资料来源',
  }).refine((entry) => !entry.updated || entry.updated >= entry.published, {
    message: '修订日期不能早于发布日期',
  }),
});

const books = defineCollection({
  loader: async () => {
    if (new Set(bookRecords.map((book: { id: string }) => book.id)).size !== bookRecords.length) throw new Error('书架记录的 id 重复');
    return bookRecords;
  },
  schema: z.object({
    title: z.string().trim().min(1),
    author: z.string(),
    date,
    status: z.enum(['想读', '在读', '读过']).default('读过'),
    takeaway: z.string().default(''),
    draft: z.boolean().default(false),
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { articles, books };
