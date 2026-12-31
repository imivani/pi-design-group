import { animate, mode, root, setupImageErrors, setupReveals } from './motion';

root.dataset.enhanced = 'true';
setupImageErrors();
setupReveals();

const ease = 'cubic-bezier(.2,.7,.25,1)';

// Native details retain keyboard and no-script behavior. Measure just the answer,
// and begin a reversal at its current height, even midway through an animation.
const movements = new Map<HTMLDetailsElement, Animation>();

function disclose(row: HTMLDetailsElement, open: boolean) {
  const body = row.querySelector<HTMLElement>(':scope > div')!;
  const height = row.open ? body.getBoundingClientRect().height : 0;
  const opacity = height ? Number(getComputedStyle(body).opacity) : 0;
  movements.get(row)?.cancel();
  movements.delete(row);
  row.dataset.expanded = String(open);
  row.open = true;
  const finish = () => {
    row.open = open;
    body.style.removeProperty('overflow');
    movements.delete(row);
  };
  if (mode() !== 'full') { finish(); return; }
  body.style.overflow = 'hidden';
  const animation = animate(body,[
    {height: height + 'px',opacity},
    {height: (open ? body.scrollHeight : 0) + 'px',opacity:open ? 1 : 0}
  ], open ? 285 : 210, ease);
  if (!animation) { finish(); return; }
  movements.set(row, animation);
  void animation.finished.then(() => {
    if (movements.get(row) === animation) finish();
  }).catch(() => {});
}

document.querySelectorAll<HTMLDetailsElement>('.approach-page main details').forEach(row => {
  row.dataset.expanded = String(row.open);
  row.querySelector('summary')!.addEventListener('click', event => {
    event.preventDefault();
    const open = row.dataset.expanded !== 'true';
    disclose(row, open);
  });
});

function settle() {
  movements.forEach(animation => animation.finish());
}
document.addEventListener('pi:motion', settle);
window.addEventListener('pagehide', settle);
