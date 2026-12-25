import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { readArticles } from './helpers.mjs';
import { campaigns } from '../src/data/campaigns.ts';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const sources = await readArticles(join(root, 'src/content/articles'));
const articles = sources.filter(entry => !entry.data.draft);
const articleFiles = articles.map(entry => entry.path);
const metadata = articles.map(({ id, data }) => ({ ...data, id, date: data.workedOn || data.published }));
const bookRecords = JSON.parse(await readFile(join(root, 'src/data/books.json'), 'utf8')).filter(book => !book.draft);
const htmlFiles = [];
async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await scan(path);
    else if (entry.name.endsWith('.html')) htmlFiles.push(path);
  }
}
await scan(dist);

test('all primary sections and article pages are generated', async () => {
  for (const page of ['index.html', 'map/index.html', 'cases/index.html', 'research/index.html', 'ai/index.html', 'notes/index.html', 'books/index.html', 'archive/index.html', 'about/index.html', 'lab/index.html', '404.html']) {
    await assert.doesNotReject(access(join(dist, page)), page);
  }
  const ids = articles.map(article => article.id);
  assert.ok(articles.length > 0);
  for (const id of ids) await access(join(dist, 'articles', id, 'index.html'));
  assert.ok(htmlFiles.length >= 15 + articles.length);
});

test('every page has a title, description, language and exactly one h1', async () => {
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /<title>[^<]+<\/title>/, file);
    assert.match(html, /<meta name="description" content="[^"]+"/, file);
    assert.match(html, /<html lang="zh-CN">/, file);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, file);
    assert.ok(!html.includes('undefined'), file);
  }
});

test('home and inner pages share six entrances without a home sidebar or feed', async () => {
  const paths = ['/map/', '/cases/', '/research/', '/ai/', '/books/', '/archive/'];
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  assert.match(html, /增长营销/);
  const entrances = html.match(/<nav class="home-entries"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(entrances);
  assert.deepEqual([...entrances.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), paths);
  assert.doesNotMatch(html, /class="(?:article-row|growth-diagram|hero-stat|featured-grid)/);
  for (const file of htmlFiles) {
    const page = await readFile(file, 'utf8');
    assert.doesNotMatch(page, /class="sidebar"|site-sidebar|data-menu-open/, file);
    if (file === join(dist, 'index.html')) continue;
    const navigation = page.match(/<nav class="main-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(navigation, file);
    assert.deepEqual([...navigation.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), paths, file);
  }
});

test('home presents eight branded campaigns with a single clear headline', async () => {
  const home = await readFile(join(dist, 'index.html'), 'utf8');
  assert.match(home, /<h1 aria-label="拉新有策，留存有道，促活有方"/);
  const headline = home.match(/<h1\b[\s\S]*?<\/h1>/)[0];
  assert.match(headline, /<span>留存<\/span>/);
  assert.doesNotMatch(headline, /<(?:em|svg)\b/);
  assert.match(home, /class="footer-lab" href="\/lab\/">增长实验室/);
  assert.match(home, /增长手记<\/a>/);
  assert.match(home, /class="footer-purpose"[^>]*>[^<]*复利/);
  assert.match(home, /data-open-search/);
  assert.doesNotMatch(home, /<kbd|按年归档|Ctrl K|增长手记[。.]|增长营销。|奖品转盘|campaign-wordmark|class="ticket"|工程师/);
  const slots = ['membership', 'coupon', 'draw', 'referral', 'benefits', 'flash', 'points', 'collect'];
  assert.deepEqual(campaigns.map(campaign => campaign.id).sort(), slots.sort());
  assert.doesNotMatch(home, /Shot on iPhone|Airbnb Icons|AFTER DARK|Spotify/);
  const images = [...home.matchAll(/<img [^>]*src="(\/_astro\/[^"]+\.webp)"[^>]*>/g)];
  assert.equal(images.length, 8);
  assert.equal(new Set(images.map(([, path]) => path)).size, images.length);
  for (const [tag, path] of images) {
    assert.match(tag, /alt="[^"]+"/);
    assert.match(tag, /width="\d+" height="\d+"/);
    const bytes = await readFile(join(dist, path));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  }
  const about = await readFile(join(dist, 'about/index.html'), 'utf8');
  assert.match(about, /我做过秒杀活动/);
  assert.match(about, /保持连接/);
  await access(join(dist, 'campaign/display.woff2'));
  await access(join(dist, 'campaign/mark.svg'));
});

test('the poster and its share card are self-contained', async () => {
  const home = await readFile(join(dist, 'index.html'), 'utf8');
  assert.match(home, /<meta name="theme-color" content="#ffffff"/);
  assert.match(home, /property="og:image" content="[^"]+\/og\.png"/);
  assert.doesNotMatch(home, /(?:src|poster)="https?:\/\/|noto-serif-sc\.[^"]+\.css/);
  const card = await readFile(join(dist, 'og.png'));
  assert.equal(card.toString('ascii', 1, 4), 'PNG');
  assert.equal(card.readUInt32BE(16), 1200);
  assert.equal(card.readUInt32BE(20), 630);
});

test('cases, books and reviews share a dated index with isolated entries', async () => {
  for (const [page, entries] of [
    ['cases', metadata.filter((article) => article.type === 'case')],
    ['archive', metadata.filter((article) => article.type === 'review')],
    ['research', metadata.filter((article) => article.type === 'research')],
    ['books', bookRecords],
  ]) {
    const html = await readFile(join(dist, page, 'index.html'), 'utf8');
    if (page === 'cases') {
      assert.match(html, /data-open-search/);
      assert.doesNotMatch(html.match(/<main[\s\S]*?<\/main>/)?.[0] || '', /data-filter-|type="search"|<select/);
    }
    const years = [...new Set(entries.map(({ date }) => date.slice(0, 4)))].sort().reverse();
    const sections = [...html.matchAll(/<section class="index-year" id="year-(\d{4})"[^>]*>([\s\S]*?)<\/section>/g)];
    assert.deepEqual(sections.map(([, year]) => year), years);
    const links = [...html.matchAll(/href="#year-(\d{4})"/g)].map(([, year]) => year);
    assert.deepEqual(links, years.length > 1 ? years : []);
    const ids = [];
    for (const [, year, section] of sections) {
      const rows = [...section.matchAll(/<li id="entry-([^"]+)">([\s\S]*?)<\/li>/g)];
      const dates = [];
      for (const [, id, row] of rows) {
        const data = entries.find((entry) => entry.id === id);
        assert.ok(data, id);
        const date = row.match(/<time datetime="([^"]+)"/)?.[1];
        assert.equal(date, data.date);
        assert.equal(date.slice(0,4), year);
        assert.ok(row.includes('class="record-label">' + (data.brand ? data.brand + ' · ' + data.area : data.area || data.period || data.status || '读过') + '</span>'));
        if (page !== 'books') assert.ok(row.includes('href="/articles/' + id + '/"'));
        if (data.takeaway) assert.match(row, /<details><summary class="record">/);
        dates.push(date);
        ids.push(id);
      }
      assert.deepEqual(dates, [...dates].sort().reverse());
    }
    assert.deepEqual(ids.sort(), entries.map(({ id }) => id).sort());
    if (!ids.length) assert.match(html, /class="index-empty"/);
  }
});

test('AI marketing lists only public AI articles, preserving their own type, date and return links', async () => {
  const html = await readFile(join(dist, 'ai/index.html'), 'utf8');
  assert.match(html, /<h1>AI 营销<\/h1>/);
  assert.match(html, /class="exploration-status">探索中/);
  assert.match(html, /href="\/ai\/" aria-current="page"/);
  const expected = metadata.filter(entry => entry.topics?.includes('ai'))
    .sort((a, b) => b.published.localeCompare(a.published) || a.id.localeCompare(b.id, 'en'));
  const rows = [...html.matchAll(/<li id="entry-([^"]+)">([\s\S]*?)<\/li>/g)];
  assert.deepEqual(rows.map(([, id]) => id), expected.map(entry => entry.id));
  assert.equal(html.includes('class="ai-directions"'), !expected.length);
  const labels = { note: '知识笔记', playbook: '方法清单', case: '项目实践', research: '商业研究', review: '复盘手记' };
  for (const [i, entry] of expected.entries()) {
    const row = rows[i][2];
    const label = entry.type === 'case' && entry.sample ? '项目框架' : labels[entry.type];
    assert.ok(row.includes('href="/articles/' + entry.id + '/"'));
    assert.ok(row.includes('datetime="' + entry.published + '"'));
    assert.ok(row.includes('class="record-label">' + label + '</span>'));
  }
  for (const { id, topics } of metadata) {
    const article = await readFile(join(dist, 'articles', id, 'index.html'), 'utf8');
    const returns = [...article.matchAll(/class="article-topic-return" href="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(returns, topics?.includes('ai') ? Array(2).fill('/ai/#entry-' + id) : [], id);
  }
});

test('the map opens notes directly and articles return to their own index', async () => {
  const html = await readFile(join(dist, 'map/index.html'), 'utf8');
  const outlines = [...html.matchAll(/<details class="topic-branch" id="([^"]+)"[^>]*>/g)];
  assert.ok(outlines.length);
  for (const outline of outlines) assert.doesNotMatch(outline[0], /\bopen\b/);
  assert.doesNotMatch(html, /href="\/notes\/|href="\/map\/[^"]+|进入主题|筛选笔记/);
  const displayed = [...html.matchAll(/href="\/articles\/([^/]+)\/"/g)].map(([, id]) => id);
  assert.deepEqual(displayed.sort(), metadata.filter(({ type }) => ['note', 'playbook'].includes(type)).map(({ id }) => id).sort());
  for (const { id, type } of metadata) {
    const article = await readFile(join(dist, 'articles', id, 'index.html'), 'utf8');
    const section = type === 'case' ? '/cases/' : type === 'review' ? '/archive/' : type === 'research' ? '/research/' : '/map/';
    assert.ok(article.includes('href="' + section + '" aria-current="page"'), id);
    const backLink = article.match(/<a class="back-link" href="([^"]+)"/)?.[1];
    if (section === '/map/') {
      const branch = outlines.find(([, folder]) => backLink === '/map/#' + folder);
      assert.ok(branch, id);
      assert.ok(html.slice(branch.index).split('</details>')[0].includes('href="/articles/' + id + '/"'), id);
    } else assert.equal(backLink, section);
  }
});

test('internal links resolve to real files and existing fragment targets', async () => {
  const cache = new Map();
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    for (const match of html.matchAll(/\bhref="([^"]+)"/g)) {
      const href = match[1].replaceAll('&amp;', '&');
      if (!href.startsWith('/') && !href.startsWith('#')) continue;
      assert.ok(href !== '#', 'Empty link in ' + file);
      const currentPath = file.slice(dist.length).replaceAll('\\', '/').replace(/index\.html$/, '');
      const targetUrl = new URL(href, 'https://huxiaoxing0.github.io' + currentPath);
      const pathname = decodeURIComponent(targetUrl.pathname);
      const destination = join(dist, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
      await assert.doesNotReject(access(destination), 'Missing ' + href + ' in ' + file);
      if (targetUrl.hash && destination.endsWith('.html')) {
        if (!cache.has(destination)) cache.set(destination, await readFile(destination, 'utf8'));
        const id = decodeURIComponent(targetUrl.hash.slice(1));
        assert.ok(cache.get(destination).includes('id="' + id + '"'), 'Missing fragment ' + href + ' in ' + file);
      }
    }
  }
});

test('search index includes every article with real destinations', async () => {
  const entries = JSON.parse(await readFile(join(dist, 'search-index.json'), 'utf8'));
  assert.equal(entries.length, articleFiles.length + bookRecords.length);
  assert.equal(new Set(entries.map((entry) => entry.url)).size, entries.length);
  for (const entry of entries) {
    assert.ok(entry.title && entry.summary && entry.text.trim().length > 0);
    assert.ok(entry.topics.length || entry.tags.length);
    const destination = new URL(entry.url, 'https://example.com');
    await access(join(dist, destination.pathname, 'index.html'));
  }
});

test('article relationships and book references are valid', () => {
  const ids = articles.map(article => article.id);
  for (const entry of [...articles, ...bookRecords.map(book => ({ id: book.id, data: book }))]) {
    for (const id of entry.data.related || []) assert.ok(ids.includes(id), entry.id + ' references ' + id);
  }
});

test('RSS, search and pages keep editorial metadata out of visible labels', async () => {
  const rss = await readFile(join(dist, 'rss.xml'), 'utf8');
  assert.equal((rss.match(/<item>/g) || []).length, articleFiles.length);
  await access(join(dist, 'sitemap-index.xml'));
  if (!bookRecords.length) assert.match(await readFile(join(dist, 'books/index.html'), 'utf8'), /还没有阅读记录/);
  for (const file of htmlFiles) {
    assert.doesNotMatch(await readFile(file, 'utf8'), /sample-label|建站示例|>示例<|标有「示例」/, file);
  }
  assert.doesNotMatch(rss, /（示例）<\/title>/);
  for (const { type } of JSON.parse(await readFile(join(dist, 'search-index.json'), 'utf8'))) {
    assert.doesNotMatch(type, /示例/);
  }
});

test('SVG optimization handles selectors with the patched dependency', async () => {
  const { optimize } = await import('svgo');
  const result = optimize('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><style>.mark{fill:#234c3d}</style><rect class="mark" x="2" y="2" width="20" height="20" rx="3"/></svg>');
  assert.match(result.data, /<svg/);
  assert.match(result.data, /#234c3d/);
});

test('article neighbors follow the visible index and stay in the correct section', async () => {
  const map = await readFile(join(dist, 'map/index.html'), 'utf8');
  const sequences = [[...map.matchAll(/href="\/articles\/([^/]+)\/"/g)].map(([, id]) => id)];
  for (const index of ['cases', 'archive', 'research']) {
    const html = await readFile(join(dist, index, 'index.html'), 'utf8');
    sequences.push([...html.matchAll(/href="\/articles\/([^/]+)\/"/g)].map(([, id]) => id));
  }
  for (const sequence of sequences) {
    assert.equal(new Set(sequence).size, sequence.length);
    for (const [i, id] of sequence.entries()) {
      const article = await readFile(join(dist, 'articles', id, 'index.html'), 'utf8');
      const back = article.match(/<a class="back-link" href="([^"]+)"/)?.[1];
      const nav = article.match(/<nav class="reading-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      assert.ok(nav, id);
      const previous = nav.match(/href="\/articles\/([^/]+)\/" rel="prev"/)?.[1];
      const next = nav.match(/href="\/articles\/([^/]+)\/" rel="next"/)?.[1];
      assert.equal(previous, sequence[i - 1], id + ' previous');
      assert.equal(next, sequence[i + 1], id + ' next');
      assert.ok(nav.includes('href="' + back + '"'), id + ' bottom return');
      assert.match(article, /data-reading-bar hidden/);
      assert.ok(article.includes('class="reading-return" href="' + back + '"'), id + ' floating return');
      if (i === 0) assert.doesNotMatch(nav, /rel="prev"/);
      if (i === sequence.length - 1) assert.doesNotMatch(nav, /rel="next"/);
    }
  }
});

test('every section keeps global search while articles have no related-reading block', async () => {
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /data-open-search/, file);
    assert.match(html, /class="search-dialog"/, file);
    assert.doesNotMatch(html, /延伸阅读|article-connections/, file);
  }
});

test('article footers show up to three latest publications or revisions with original destinations', async () => {
  const labels = { note: '知识笔记', playbook: '方法清单', case: '项目实践', research: '商业研究', review: '复盘手记' };
  for (const current of articles) {
    const html = await readFile(join(dist, 'articles', current.id, 'index.html'), 'utf8');
    const section = html.match(/<section class="recent-updates"[^>]*>[\s\S]*?<\/section>/)?.[0];
    const expected = articles.filter(entry => entry.id !== current.id)
      .sort((a, b) => new Date(b.data.updated || b.data.published) - new Date(a.data.updated || a.data.published) || a.id.localeCompare(b.id, 'en'))
      .slice(0, 3);
    if (!expected.length) { assert.equal(section, undefined, current.id); continue; }
    assert.ok(section, current.id);
    assert.match(section, /aria-labelledby="recent-updates-title"/);
    assert.match(section, /<h2 id="recent-updates-title"[^>]*>最近更新<\/h2>/);
    assert.ok(html.indexOf(section) > html.indexOf('class="reading-navigation"'), current.id);
    const rows = [...section.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(match => match[1]);
    assert.equal(rows.length, expected.length, current.id);
    for (const [i, row] of rows.entries()) {
      const { id, data } = expected[i];
      assert.ok(row.includes('href="/articles/' + id + '/"'), current.id + ' → ' + id);
      assert.match(row, new RegExp('datetime="' + (data.updated || data.published) + '"'));
      assert.ok(row.includes(data.updated ? '修订' : '发布'), id);
      assert.ok(row.includes(data.type === 'case' && data.sample ? '项目框架' : labels[data.type]), id);
    }
    assert.doesNotMatch(section, /<img\b|<p\b|<script\b/);
  }
});

test('knowledge articles have a direct folder tree with only knowledge notes', async () => {
  const expected = metadata.filter(({type}) => ['note', 'playbook'].includes(type)).map(({id}) => id).sort();
  for (const entry of metadata) {
    const html = await readFile(join(dist, 'articles', entry.id, 'index.html'), 'utf8');
    if (!['note', 'playbook'].includes(entry.type)) {
      assert.doesNotMatch(html, /class="knowledge-sidebar"/);
      continue;
    }
    const sidebar = html.match(/<aside class="knowledge-sidebar"[\s\S]*?<\/aside>/)?.[0];
    assert.ok(sidebar, entry.id);
    assert.deepEqual([...sidebar.matchAll(/href="\/articles\/([^/]+)\/"/g)].map(([,id])=>id).sort(), expected);
    assert.equal((sidebar.match(/aria-current="page"/g)||[]).length,1);
    assert.ok(sidebar.includes('href="/articles/'+entry.id+'/" aria-current="page"'));
    assert.equal((html.match(/id="reader-tree"/g) || []).length, 1, entry.id);
    const folders = [...sidebar.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)];
    const open = folders.filter(([, attributes]) => /\bopen\b/.test(attributes));
    assert.equal(open.length, 1, entry.id);
    assert.ok(open[0][1].includes('data-folder="' + entry.topics[0] + '"'), entry.id);
    assert.match(open[0][2], /aria-current="page"/, entry.id);
    for (const action of ['data-locate-current', 'data-toggle-folders']) {
      const button = sidebar.match(new RegExp('<button [^>]*' + action + '[^>]*>'))?.[0];
      assert.ok(button?.includes('aria-controls="reader-tree"') && button.includes('hidden'), entry.id);
    }
    assert.match(html,/class="knowledge-dialog" id="knowledge-dialog"/);
    assert.match(html,/data-open-directory/);
  }
});

test('external research shows sources and a distinct origin from project practice', async () => {
  const projects = await readFile(join(dist,'cases/index.html'),'utf8');
  const research = await readFile(join(dist,'research/index.html'),'utf8');
  assert.match(projects, /<h1>项目实践<\/h1>/);
  assert.match(research, /<h1>商业研究<\/h1>/);
  for (const entry of metadata.filter(({type})=>type==='research')) {
    assert.ok(!projects.includes('href="/articles/'+entry.id+'/'));
    assert.ok(research.includes('href="/articles/'+entry.id+'/'));
    const html=await readFile(join(dist,'articles',entry.id,'index.html'),'utf8');
    assert.match(html,/公开资料研究/);
    assert.match(html,/class="research-sources"/);
    assert.match(html,/href="https:\/\//);
    assert.match(html,/<a class="back-link" href="\/research\/"/);
  }
});

test('campaign tiles only link to their published corresponding research', async () => {
  const home = await readFile(join(dist, 'index.html'), 'utf8');
  for (const campaign of campaigns) {
    const tile = home.match(new RegExp('<figure class="campaign-tile ' + campaign.id + '"[\\s\\S]*?</figure>'))?.[0];
    assert.ok(tile, campaign.id);
    assert.ok(tile.includes('class="campaign-mechanism">' + campaign.category + '</span>'), campaign.id);
    const target = articles.find(article => article.id === campaign.research);
    const link = tile.match(/<a class="campaign-link" href="([^"]+)"/);
    assert.equal(link?.[1], target ? '/articles/' + target.id + '/' : undefined);
    if (target) { assert.equal(target.data.type, 'research'); assert.equal(target.data.brand, campaign.brand); }
  }
});

test('article source links follow the real file path after reorganization', async () => {
  for (const article of articles) {
    const html = await readFile(join(dist, 'articles', article.id, 'index.html'), 'utf8');
    const relative = article.path.slice(root.length + 1).replaceAll('\\', '/');
    assert.ok(html.includes('/blob/main/' + relative), article.id);
  }
});

test('drafts have no page, search entry, RSS item or sitemap entry', async () => {
  const publicText = await Promise.all(['search-index.json', 'rss.xml', 'sitemap-0.xml'].map(path => readFile(join(dist, path), 'utf8')));
  for (const draft of sources.filter(entry => entry.data.draft)) {
    await assert.rejects(access(join(dist, 'articles', draft.id, 'index.html')));
    for (const text of publicText) assert.ok(!text.includes('/articles/' + draft.id + '/'));
  }
});

test('all local image variants are available as static files', async () => {
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    for (const [, value] of html.matchAll(/\b(?:src|srcset|poster)="([^"]+)"/g)) {
      for (const candidate of value.split(',')) {
        const path = candidate.trim().split(/\s+/)[0];
        if (path.startsWith('/')) await assert.doesNotReject(access(join(dist, decodeURIComponent(path))), file + ' resource ' + path);
      }
    }
  }
});
