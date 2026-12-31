import { animate, mode, prepareImage, root, setupImageErrors, setupReveals } from './motion';

root.dataset.enhanced = 'true';
setupImageErrors();
setupReveals();

const ease = 'cubic-bezier(.2,.7,.25,1)';

// Native details retain keyboard and no-script behavior. Measure just the answer,
// and begin a reversal at its current height, even midway through an animation.
const steps = [...document.querySelectorAll<HTMLDetailsElement>('[data-step]')];
const drawings = [...document.querySelectorAll<HTMLImageElement>('[data-step-image]')];
const caption = document.querySelector<HTMLElement>('[data-step-caption]')!;
const movements = new Map<HTMLDetailsElement, Animation>();
let displayedStep = 0;
let requestedStep = 0;

async function showStep(index: number) {
  requestedStep = index;
  const img = drawings[index];
  if (displayedStep === index || !await prepareImage(img) || requestedStep !== index) return;
  img.hidden = false;
  // The previous drawing stays painted while the replacement fades in.
  img.getBoundingClientRect();
  displayedStep = index;
  drawings.forEach((item,i) => {
    item.dataset.active = String(i === index);
    item.setAttribute('aria-hidden', String(i !== index));
  });
  caption.textContent = img.dataset.label!;
  animate(caption,[{opacity:0},{opacity:1}],250,ease);
}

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
    if (open && row.hasAttribute('data-step')) {
      for (const other of steps) if (other !== row && other.dataset.expanded === 'true') disclose(other,false);
      void showStep(Number(row.dataset.step));
    }
    disclose(row, open);
  });
});

function followStageLink() {
  const target = steps.find(step => '#' + step.id === location.hash);
  if (!target) return;
  steps.forEach(row => disclose(row, row === target));
  void showStep(Number(target.dataset.step));
}
followStageLink();
window.addEventListener('hashchange',followStageLink);
function settle() {
  movements.forEach(animation => animation.finish());
}
document.addEventListener('pi:motion', settle);
window.addEventListener('pagehide', settle);
