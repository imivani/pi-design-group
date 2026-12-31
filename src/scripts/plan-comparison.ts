import { animate, mode, prepareImage } from './motion';

// The four individual studies each use a single pair. Our Approach supplies
// the picker and a caption for each pair in the same frame.
function setupComparison(comparison: HTMLElement) {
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

  let frame: {image: HTMLImageElement; width: number; minimum: number; offset: number} | undefined;
  function fitPhoto(amount: number) {
    if (!frame) return;
    // At rest, compose the photograph in the visible 58% of the frame.
    // Pulling the divider back to reveal more of it uses only a transform.
    const fraction = 1 - Math.min(amount, 42) / 100;
    const scale = Math.max(fraction, frame.minimum);
    const shift = (scale - fraction) * frame.width * frame.offset;
    frame.image.style.transform = `translate(${shift}px,-50%) scale(${scale})`;
  }

  function position(amount: number, smooth = false) {
    const edge = Math.min(32, 100 * 88 / stage.clientWidth);
    const view = amount === 0 ? 'built' : amount === 100 ? 'plan' : 'split';
    clearTimeout(positionTimer);
    stage.toggleAttribute('data-moving', smooth && mode() === 'full');
    if (smooth) positionTimer = setTimeout(() => stage.removeAttribute('data-moving'), 310);
    stage.style.setProperty('--split', amount + '%');
    stage.dataset.view = view;
    fitPhoto(amount);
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
    // Centre the subject inside the initially visible part of each drawing.
    // Each pair owns its crop so the outgoing image cannot jump during a fade.
    const scaledWidth = sheetWidth * scale;
    const scaledHeight = sheetHeight * scale;
    const centre = Number(layer.dataset.focus) * scaledWidth;
    const cropLeft = Math.max(left*scaledWidth, Math.min((left+width)*scaledWidth-w, centre-w*.21));
    const cropTop = (top+height/2)*scaledHeight - h/2;
    const x = (scaledWidth - w) / 2 - cropLeft;
    const y = (scaledHeight - h) / 2 - cropTop;
    layer.style.setProperty('--plan-scale', String(scale));
    layer.style.setProperty('--plan-x', x + 'px');
    layer.style.setProperty('--plan-y', y + 'px');

    const photo = pairs[selected].querySelector<HTMLElement>('[data-layer=built]')!;
    const image = photo.querySelector('img')!;
    const aspect = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
    frame = { image, width:w, minimum:h*aspect/w, offset:1-Number(photo.dataset.focus) };
    fitPhoto(range.valueAsNumber);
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

  function settle() {
    clearTimeout(positionTimer);
    stage.removeAttribute('data-moving');
    finishPair();
  }
  document.addEventListener('pi:motion',settle);
  window.addEventListener('pagehide',() => {
    ++request;
    clearTimeout(statusTimer);
    message();
    settle();
  });
}

document.querySelectorAll<HTMLElement>('[data-compare]').forEach(setupComparison);
