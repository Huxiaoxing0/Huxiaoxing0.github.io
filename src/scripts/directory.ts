export function setupDirectory() {
  const dialog = document.querySelector<HTMLDialogElement>('.knowledge-dialog');
  const triggers = [...document.querySelectorAll<HTMLButtonElement>('[data-open-directory]')];
  const trees = [...document.querySelectorAll<HTMLElement>('[data-reader-tree]')];
  if (!dialog || !trees.length) return;
  const saves: (() => void)[] = [];
  for (const tree of trees) {
    const scroller = tree.closest<HTMLElement>('.reader-tree-scroll')!;
    const folders = [...tree.querySelectorAll<HTMLDetailsElement>('details.reader-folder')];
    const current = tree.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    const key = 'growth:directory:' + tree.dataset.readerTree;
    let ready = false;
    let savedScroll = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (Array.isArray(saved?.open)) {
        for (const folder of folders) folder.open = saved.open.includes(folder.dataset.folder);
      }
      savedScroll = Number.isFinite(saved?.scroll) ? saved.scroll : 0;
    } catch {}
    const currentFolder = current?.closest<HTMLDetailsElement>('details');
    if (currentFolder) currentFolder.open = true;
    const locate = () => {
      scroller.scrollTop = savedScroll;
      if (current) {
        const link = current.getBoundingClientRect();
        const bounds = scroller.getBoundingClientRect();
        if (link.top < bounds.top || link.bottom > bounds.bottom) {
          scroller.scrollTop += link.top - bounds.top - scroller.clientHeight / 2 + link.height / 2;
        }
      }
    };
    requestAnimationFrame(() => { locate(); ready = true; });
    const save = () => {
      if (!ready || !scroller.clientHeight) return;
      savedScroll = scroller.scrollTop;
      try {
        sessionStorage.setItem(key, JSON.stringify({
          open: folders.filter(folder => folder.open).map(folder => folder.dataset.folder),
          scroll: scroller.scrollTop,
        }));
      } catch {}
    };
    saves.push(save);
    for (const folder of folders) folder.addEventListener('toggle', save);
    tree.addEventListener('click', event => { if ((event.target as Element).closest('a')) save(); });
    scroller.addEventListener('scroll', save, { passive: true });
    if (tree.dataset.readerTree === 'mobile') dialog.addEventListener('toggle', locate);
  }
  window.addEventListener('pagehide', () => saves.forEach(save => save()));
  let previous: HTMLElement | null = null;
  const close = () => dialog.close();
  for (const trigger of triggers) {
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      previous = trigger;
      dialog.showModal();
      triggers.forEach(button => button.setAttribute('aria-expanded', 'true'));
      dialog.querySelector<HTMLElement>('a[aria-current="page"]')?.focus({ preventScroll: true });
    });
  }
  dialog.querySelector('[data-close-directory]')?.addEventListener('click', close);
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => {
    triggers.forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (previous && previous.getClientRects().length) previous.focus({ preventScroll: true });
  });
  const desktop = matchMedia('(min-width: 1100px)');
  desktop.addEventListener('change', () => { if (desktop.matches && dialog.open) close(); });
}
