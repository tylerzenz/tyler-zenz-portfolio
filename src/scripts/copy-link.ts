type Selection = { link: string } & ({ seconds: string } | { packet: number });

// A delayed clipboard result must not update a different selection.
export function bindCopyLink(root: HTMLElement, snapshot: () => Selection) {
  const button = root.querySelector<HTMLButtonElement>('[data-copy-moment]')!;
  const caption = button.querySelector('span')!;
  const status = root.querySelector<HTMLElement>('[data-copy-status]')!;
  const manual = root.querySelector<HTMLLabelElement>('[data-manual-link]')!;
  const field = manual.querySelector('input')!;
  let timer: number | undefined;
  let attempt = 0;

  function reset() {
    attempt++;
    window.clearTimeout(timer);
    caption.textContent = 'Copy link';
    status.textContent = '';
    manual.hidden = true;
  }

  button.addEventListener('click', async () => {
    reset();
    const id = attempt;
    const selection = snapshot();
    const label = 'packet' in selection ? `packet ${selection.packet}` : `${selection.seconds} seconds`;
    try {
      await navigator.clipboard.writeText(selection.link);
      if (attempt !== id) return;
      caption.textContent = 'Copied';
      status.textContent = `Link copied for ${label}.`;
      timer = window.setTimeout(reset, 2200);
    } catch {
      if (attempt !== id) return;
      manual.querySelector('span')!.textContent = `Copy the link to ${label}`;
      field.value = selection.link;
      manual.hidden = false;
      field.focus();
      field.select();
    }
  });
  field.addEventListener('keydown', event => {
    if (event.key === 'Escape') { reset(); button.focus(); }
  });
  root.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('button') && !button.contains(event.target)) reset();
  });
  root.querySelector('input[type=range]')!.addEventListener('input', reset);
  window.addEventListener('pagehide', reset);
  return reset;
}
