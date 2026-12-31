import { animate, mode, prepareImage, root, setupImageErrors, setupReveals } from './motion';

root.dataset.enhanced = 'true';
setupImageErrors();
setupReveals();

const comparison = document.querySelector<HTMLElement>('[data-compare]')!;
const stage = comparison.querySelector<HTMLElement>('.compare-images')!;
const picker = [...comparison.querySelectorAll<HTMLButtonElement>('[data-compare-tab]')];
const pairs = [...comparison.querySelectorAll<HTMLElement>('[data-pair]')];
const notes = [...comparison.querySelectorAll<HTMLElement>('[data-compare-note]')];
const positions = [...comparison.querySelectorAll<HTMLButtonElement>('[data-show]')];
const range = comparison.querySelector<HTMLInputElement>('.compare-range')!;
const status = comparison.querySelector<HTMLElement>('.compare-status')!;
const ease = 'cubic-bezier(.2,.7,.25,1)';
let selected = 0;
let pending = 0;
let request = 0;
let photoTransition: Animation | null = null;
let captionTransition: Animation | null = null;
let positionTimer: ReturnType<typeof setTimeout> | undefined;
let statusTimer: ReturnType<typeof setTimeout> | undefined;

function position(amount: number, smooth = false) {
  const view = amount === 0 ? 'built' : amount === 100 ? 'plan' : 'split';
  clearTimeout(positionTimer);
  stage.toggleAttribute('data-moving', smooth && mode() === 'full');
  if (smooth) positionTimer = setTimeout(() => stage.removeAttribute('data-moving'), 310);
  stage.style.setProperty('--split', amount + '%');
  stage.dataset.view = view;
  const edge = Math.min(32, 100 * 88 / stage.clientWidth);
  stage.dataset.edge = amount < edge ? 'left' : amount > 100 - edge ? 'right' : '';
  range.value = String(amount);
  range.setAttribute('aria-valuetext', amount + '% plan, ' + (100 - amount) + '% photograph');
  for (const button of positions) button.setAttribute('aria-pressed', String(button.dataset.show === view));
}

function fitDrawing() {
  const layer = pairs[selected].querySelector<HTMLElement>('[data-layer=plan]')!;
  const plan = layer.querySelector('img')!;
  const [left,top,width,height] = layer.dataset.area!.split(' ').map(Number);
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  const ratio = Number(plan.getAttribute('width')) / Number(plan.getAttribute('height'));
  const sheetWidth = Math.min(w, h * ratio);
  const sheetHeight = sheetWidth / ratio;
  const scale = Math.max(w / (sheetWidth * width), h / (sheetHeight * height));
  // Keep the planting or path toward the visible left side on narrow screens.
  // Values live on this pair so the outgoing drawing cannot jump during a fade.
  const scaledWidth = sheetWidth * scale;
  const cropLeft = left * scaledWidth + (width * scaledWidth - w) * .08;
  const x = (scaledWidth - w) / 2 - cropLeft;
  const y = (.5 - top - .5 * height) * sheetHeight * scale;
  layer.style.setProperty('--plan-scale', String(scale));
  layer.style.setProperty('--plan-x', x + 'px');
  layer.style.setProperty('--plan-y', y + 'px');
}

function message(text = '') {
  status.textContent = text;
  status.hidden = !text;
}

function finishPair() {
  photoTransition?.cancel();
  captionTransition?.cancel();
  pairs.forEach((pair,i) => {
    pair.hidden = i !== selected;
    pair.style.removeProperty('visibility');
    pair.style.removeProperty('opacity');
  });
}

async function choosePair(i: number) {
  const token = ++request;
  pending = i;
  clearTimeout(statusTimer);
  message();
  stage.removeAttribute('aria-busy');
  if (i === selected) return;
  const pair = pairs[i];
  stage.setAttribute('aria-busy', 'true');
  statusTimer = setTimeout(() => message('Loading ' + picker[i].textContent!.trim() + '…'), 360);
  const ready = await Promise.all([...pair.querySelectorAll('img')].map(prepareImage));
  if (request !== token) return;
  stage.removeAttribute('aria-busy');
  clearTimeout(statusTimer);
  if (ready.includes(false)) {
    message('One image could not load. Choose the project again to retry.');
    pending = selected;
    return;
  }
  message();
  finishPair();
  const old = pairs[selected];
  old.dataset.active = 'false';
  old.setAttribute('aria-hidden','true');
  old.style.visibility = 'visible';
  old.style.opacity = '1';
  selected = i;
  pair.hidden = false;
  pair.dataset.active = 'true';
  pair.setAttribute('aria-hidden','false');
  fitDrawing();
  picker.forEach((button,j) => button.setAttribute('aria-pressed', String(j === i)));
  notes.forEach((note,j) => note.hidden = i !== j);
  range.setAttribute('aria-label', picker[i].textContent!.trim() + ' landscape plan shown');
  photoTransition = animate(pair, [{ opacity: 0 }, { opacity: 1 }], 350, ease);
  captionTransition = animate(notes[i], [{ opacity: 0, transform:'translateY(6px)' }, { opacity: 1, transform:'none' }], 300, ease, 40);
  const current = photoTransition;
  const cleanup = () => {
    if (current !== photoTransition) return;
    old.hidden = true;
    old.style.removeProperty('visibility');
    old.style.removeProperty('opacity');
  };
  if (current) void current.finished.then(cleanup).catch(() => {});
  else cleanup();
}

picker.forEach((button,i) => {
  button.addEventListener('click', () => void choosePair(i));
  button.addEventListener('keydown', event => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step && !['Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = step ? (i + step + picker.length) % picker.length : event.key === 'End' ? picker.length - 1 : 0;
    picker[next].focus({ preventScroll:true });
    void choosePair(next);
  });
  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || i === selected || i === pending) return;
    pairs[i].querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
  });
});

positions.forEach(button => button.addEventListener('click', () => {
  position(button.dataset.show === 'built' ? 0 : button.dataset.show === 'plan' ? 100 : 42, true);
}));
range.addEventListener('input', () => position(range.valueAsNumber));
new ResizeObserver(fitDrawing).observe(stage);
finishPair();
position(range.valueAsNumber);
fitDrawing();
comparison.dataset.ready = 'true';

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
  clearTimeout(positionTimer);
  stage.removeAttribute('data-moving');
  finishPair();
  movements.forEach(animation => animation.finish());
}
document.addEventListener('pi:motion',settle);
window.addEventListener('pagehide',() => {
  ++request;
  clearTimeout(statusTimer);
  message();
  settle();
});
