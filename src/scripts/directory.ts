import { bindFolderToggle } from './folder-toggle';

export function setupDirectory() {
  const sidebar = document.querySelector<HTMLElement>('.knowledge-sidebar');
  const dialog = document.querySelector<HTMLDialogElement>('#knowledge-dialog');
  const panel = sidebar?.querySelector<HTMLElement>('.knowledge-panel');
  if (!sidebar || !dialog || !panel) return;

  const folders = [...panel.querySelectorAll<HTMLDetailsElement>('details.reader-folder')];
  const toggle = panel.querySelector<HTMLButtonElement>('[data-toggle-folders]')!;
  bindFolderToggle(toggle, folders);

  const scroller = panel.querySelector<HTMLElement>('.reader-tree-scroll')!;
  const locate = panel.querySelector<HTMLButtonElement>('[data-locate-current]')!;
  const current = panel.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
  const folder = current?.closest('details');

  // Scroll only the directory. scrollIntoView would also move the article.
  function showCurrent(center = false) {
    if (!current || !folder?.open || !scroller.clientHeight) return;
    const link = current.getBoundingClientRect();
    const bounds = scroller.getBoundingClientRect();
    if (center || link.top < bounds.top || link.bottom > Math.min(bounds.bottom, innerHeight)) {
      scroller.scrollTop += link.top - bounds.top + (link.height - scroller.clientHeight) / 2;
    }
  }
  if (current && folder) {
    locate.hidden = false;
    locate.addEventListener('click', () => {
      folder.open = true;
      showCurrent(true);
      current.focus({ preventScroll: true });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        current.animate([{ backgroundColor: '#ffd8c5' }, { backgroundColor: 'var(--wash)' }], 650);
      }
    });
  }

  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-open-directory]');
  const desktop = matchMedia('(min-width: 1100px)');
  let previous: HTMLButtonElement | undefined;
  const setExpanded = (open: boolean) => {
    triggers.forEach(button => button.setAttribute('aria-expanded', String(open)));
  };

  // Keep a single copy of the links and preserve manual toggles within this article.
  const placePanel = () => {
    if (desktop.matches) {
      if (dialog.open) dialog.close();
      if (!sidebar.contains(panel)) sidebar.append(panel);
      showCurrent();
    } else {
      dialog.append(panel);
    }
  };
  desktop.addEventListener('change', placePanel);
  placePanel();

  for (const trigger of triggers) {
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      previous = trigger;
      dialog.showModal();
      setExpanded(true);
      showCurrent();
      if (folder?.open) current?.focus({ preventScroll: true });
    });
  }
  panel.querySelector('[data-close-directory]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    setExpanded(false);
    if (previous?.getClientRects().length) previous.focus({ preventScroll: true });
  });
}
