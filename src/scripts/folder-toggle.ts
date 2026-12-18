// Both the map and the article directory use native details for populated folders.
export function bindFolderToggle(button: HTMLButtonElement, folders: HTMLDetailsElement[]) {
  if (!folders.length) return;
  const label = button.querySelector<HTMLElement>('[data-toggle-label]')!;
  const allOpen = () => folders.every(folder => folder.open);
  const refresh = () => {
    const expanded = allOpen();
    if (expanded === button.hasAttribute('data-all-open') && !button.hidden) return;
    button.toggleAttribute('data-all-open', expanded);
    label.textContent = expanded ? '全部收起' : '全部展开';
    button.title = label.textContent;
    button.hidden = false;
  };

  button.addEventListener('click', () => {
    const expand = !allOpen();
    for (const folder of folders) folder.open = expand;
    refresh();
  });
  for (const folder of folders) folder.addEventListener('toggle', refresh);
  refresh();
}
