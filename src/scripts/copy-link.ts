// A delayed clipboard result must not update a different moment.
export function bindCopyLink(root: HTMLElement, snapshot: () => { link: string; seconds: string }) {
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
    const {link, seconds} = snapshot();
    try {
      await navigator.clipboard.writeText(link);
      if (attempt !== id) return;
      caption.textContent = 'Copied';
      status.textContent = `Link copied for ${seconds} seconds.`;
      timer = window.setTimeout(reset, 2200);
    } catch {
      if (attempt !== id) return;
      manual.querySelector('span')!.textContent = `Copy the link to ${seconds} seconds`;
      field.value = link;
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
