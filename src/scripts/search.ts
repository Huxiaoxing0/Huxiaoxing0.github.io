import { prepareSearch, searchEntries, type SearchEntry } from '../lib/search';
export function setupSearch() {
  const dialog = document.querySelector<HTMLDialogElement>('.search-dialog');
  const input = document.querySelector<HTMLInputElement>('#global-search');
  const results = document.querySelector<HTMLDivElement>('.search-results');
  if (!dialog || !input || !results) return;
  let entries: ReturnType<typeof prepareSearch> | null = null;
  let loading: Promise<void> | null = null;
  let selected = -1;
  let previousFocus: HTMLElement | null = null;

  function status(message: string) {
    const div = document.createElement('div');
    div.className = 'search-hint';
    div.textContent = message;
    results!.replaceChildren(div);
  }
  function render() {
    const query = input!.value.trim().toLowerCase();
    selected = -1;
    if (!entries) return;
    const { entries: matches, total } = searchEntries(entries, query);
    if (!matches.length) { status('暂时没有找到相关内容，换个关键词试试。'); return; }
    const fragment = document.createDocumentFragment();
    const caption = document.createElement('p');
    caption.className = 'search-result-caption';
    caption.textContent = query ? '找到 ' + total + ' 条相关内容' + (total > matches.length ? '，显示前 ' + matches.length + ' 条' : '') : '从这些内容开始探索';
    fragment.append(caption);
    matches.forEach((entry) => {
      const anchor = document.createElement('a');
      anchor.href = entry.url;
      anchor.className = 'search-result';
      const meta = document.createElement('small');
      meta.textContent = [entry.type, entry.topics.join(' · ')].filter(Boolean).join(' / ');
      const title = document.createElement('strong');
      title.textContent = entry.title;
      const excerpt = document.createElement('span');
      excerpt.textContent = entry.summary;
      anchor.append(meta, title, excerpt);
      fragment.append(anchor);
    });
    results!.replaceChildren(fragment);
  }
  async function load() {
    if (entries) { render(); return; }
    if (!loading) {
      status('正在加载知识索引…');
      loading = fetch('/search-index.json').then((response) => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      }).then((data: SearchEntry[]) => { entries = prepareSearch(data); render(); }).catch(() => {
        loading = null;
        status('搜索索引暂时无法加载，请关闭后重试。也可以通过知识地图浏览。');
      });
    }
    await loading;
  }
  function open() {
    if (!dialog!.open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog!.showModal();
    }
    input!.focus();
    void load();
  }
  document.querySelectorAll('[data-open-search]').forEach((button) => button.addEventListener('click', open));
  document.querySelector('.search-close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => previousFocus?.focus({ preventScroll: true }));
  let timer: ReturnType<typeof setTimeout>;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 100); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dialog.open) {
      event.preventDefault();
      dialog.close();
      return;
    }
    if ((event.target as HTMLElement).isContentEditable) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close(); else open();
    }
  });
  input.addEventListener('keydown', (event) => {
    const links = Array.from(results.querySelectorAll<HTMLAnchorElement>('.search-result'));
    if (!links.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      selected = event.key === 'ArrowDown' ? (selected + 1) % links.length : (selected <= 0 ? links.length - 1 : selected - 1);
      links.forEach((link, index) => link.classList.toggle('is-selected', index === selected));
      links[selected]?.scrollIntoView({ block: 'nearest' });
    }
    if (event.key === 'Enter' && selected >= 0) {
      event.preventDefault();
      links[selected]?.click();
    }
  });
}
