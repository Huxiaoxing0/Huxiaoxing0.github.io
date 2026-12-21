import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { stringify } from 'yaml';
import { articleId } from '../src/lib/content-rules.ts';
import { domains } from '../src/data/site.ts';

const [type, slug, ...args] = process.argv.slice(2);
const options = {};
for (let i = 0; i < args.length; i += 2) {
  if (!args[i].startsWith('--') || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error('参数需要采用 --title "标题" 的形式');
  const key = args[i].slice(2);
  if (!['title', 'topic', 'area', 'brand', 'period', 'author'].includes(key)) throw new Error('未知参数 ' + args[i]);
  options[key] = args[i + 1];
}
if (!['note', 'playbook', 'case', 'research', 'review', 'book'].includes(type) || !slug || !options.title) {
  console.error('用法 npm run new -- note article-id --title "文章标题" --topic growth');
  process.exit(1);
}
if (articleId(slug + '.md') !== slug) throw new Error('文章标识不能包含目录');
const root = resolve(import.meta.dirname, '..');
const now = new Date();
const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
if (type === 'book') {
  const path = join(root, 'src/data/books.json');
  const records = JSON.parse(await readFile(path, 'utf8'));
  if (records.some(book => book.id === slug)) throw new Error('书架标识已存在 ' + slug);
  records.push({ id: slug, title: options.title, author: options.author || '', date, status: '在读', takeaway: '', draft: true });
  await writeFile(path, JSON.stringify(records, null, 2) + '\n');
  console.log('已创建书架草稿 ' + slug);
} else {
  const knowledge = ['note', 'playbook'].includes(type);
  const topic = options.topic || (knowledge ? 'growth' : undefined);
  if (topic && !domains.some(domain => domain.id === topic)) throw new Error('未知知识目录 ' + topic);
  if (['case', 'research'].includes(type) && !options.area) throw new Error('请填写 --area "业务领域"');
  if (type === 'research' && !options.brand) throw new Error('请填写 --brand "品牌"');
  if (type === 'review' && options.period && !['日常', '月度', '阶段'].includes(options.period)) throw new Error('period 可填写日常、月度、阶段');
  const base = join(root, 'src/content/articles');
  const filenames = await readdir(base, { recursive: true });
  if (filenames.some(file => file.endsWith('.md') && articleId(file) === slug)) throw new Error('文章标识已存在 ' + slug);
  const folder = type === 'case' ? 'projects' : type === 'research' ? 'research' : type === 'review' ? 'reviews' : 'knowledge/' + topic;
  const data = { title: options.title, type, published: date, draft: true };
  if (topic) data.topics = [topic];
  if (type === 'case' || type === 'research') data.area = options.area;
  if (type === 'research') { data.brand = options.brand; data.sources = []; }
  if (type === 'review') data.period = options.period || '日常';
  await mkdir(join(base, folder), { recursive: true });
  const path = join(base, folder, slug + '.md');
  await writeFile(path, '---\n' + stringify(data) + '---\n\n', { flag: 'wx' });
  console.log('已创建草稿 ' + path);
}
