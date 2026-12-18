import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { articleId } from '../src/lib/content-rules.ts';

export async function readArticles(directory) {
  const entries = [];
  for (const file of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, file.name);
    if (file.isDirectory()) entries.push(...await readArticles(path));
    else if (file.name.endsWith('.md')) {
      const source = await readFile(path, 'utf8');
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
      if (!frontmatter) throw new Error('Missing frontmatter ' + path);
      entries.push({ id: articleId(file.name), path, source, data: parse(frontmatter[1]) });
    }
  }
  return entries;
}
