import { animate, mode, prepareImage } from './motion';

const stage = document.querySelector<HTMLElement>('#selected-stage')!;
const scenes = [...stage.querySelectorAll<HTMLAnchorElement>('[data-feature-scene]')];
const status = document.querySelector<HTMLElement>('[data-feature-status]')!;
const note = stage.querySelector<HTMLElement>('[data-feature-error]')!;
const counter = stage.querySelector<HTMLElement>('[data-feature-index]')!;
let current = 0;
let requested = 0;
let revision = 0;
let active: (Animation | null)[] = [];

// A selected title, photograph and destination always come from one record.
// Keep the old scene usable while the next image is decoding, even on 3G.
async function change(step: number) {
  const token = ++revision;
  note.hidden = true;
  requested = (requested + step + scenes.length) % scenes.length;
  if (current === requested) { stage.removeAttribute('aria-busy'); return; }
  const target = scenes[requested];
  const picture = target.querySelector<HTMLImageElement>('.selected-photo img')!;
  const detail = target.querySelector<HTMLImageElement>('.selected-detail img')!;
  const paired = matchMedia('(min-width:768px)').matches;
  const images = paired ? [picture,detail] : [picture];
  if (images.some(img=>!img.complete || !img.naturalWidth)) {
    stage.setAttribute('aria-busy','true');
    await Promise.all(images.map(prepareImage));
  }
  if (token !== revision) return;
  stage.removeAttribute('aria-busy');
  if (!picture.naturalWidth) {
    requested = current;
    note.hidden = false;
    status.textContent = note.textContent;
    return;
  }
  const previous = scenes[current];
  const transferFocus = document.activeElement === previous;
  current = requested;
  for (const animation of active) animation?.cancel();
  previous.dataset.active = 'false';
  previous.inert = true;
  previous.setAttribute('aria-hidden','true');
  target.dataset.active = 'true';
  target.inert = false;
  target.removeAttribute('aria-hidden');
  counter.textContent = String(current + 1);
  if (transferFocus) target.focus({preventScroll: true});
  if (mode() === 'full') {
    active = [
      animate(target.querySelector('.selected-caption')!, [
        {opacity: .28, transform: `translateX(${step * 12}px)`}, {opacity: 1, transform: 'none'}
      ], 245),
      animate(picture, [{transform: `translateX(${step * .8}%) scale(1.025)`},{transform:'none'}],425),
      paired ? animate(detail,[{transform:`translateX(${step * 2}%) scale(1.08)`},{transform:'none'}],550) : null
    ];
  }
  status.textContent = target.querySelector('h3')!.textContent!.trim() + ', project ' + (current + 1) + ' of ' + scenes.length;
}
for (const button of stage.querySelectorAll<HTMLButtonElement>('[data-feature-step]')) {
  button.addEventListener('click', () => void change(Number(button.dataset.featureStep)));
}
stage.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  void change(event.key === 'ArrowRight' ? 1 : -1);
});

// Native vertical scrolling and pinch zoom win. A horizontal motion previews
// the direction of travel and never follows the underlying project link.
let drag: {id:number; x:number; y:number; image:HTMLElement; horizontal:boolean} | undefined;
let suppressClickUntil = 0;
function release() {
  if (!drag) return;
  drag.image.style.translate = '';
  drag = undefined;
}
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary) { release(); return; }
  if (event.pointerType === 'mouse' || !(event.target as HTMLElement).closest('.selected-photo,.selected-detail')) return;
  suppressClickUntil = 0;
  drag = {id:event.pointerId,x:event.clientX,y:event.clientY,image:scenes[current].querySelector('img')!,horizontal:false};
});
stage.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX-drag.x;
  if (!drag.horizontal) {
    if (Math.abs(dx)<8) return;
    if (Math.abs(event.clientY-drag.y) > Math.abs(dx)) { release(); return; }
    drag.horizontal = true;
  }
  if (mode() === 'full') drag.image.style.translate = `${Math.max(-22,Math.min(22,dx*.18))}px 0`;
});
// Do not let a horizontal drag start browser momentum or consume the next tap.
stage.addEventListener('touchmove', event => {
  if (drag?.horizontal && event.touches.length === 1 && event.cancelable) event.preventDefault();
}, {passive:false});
stage.addEventListener('pointercancel',release);
stage.addEventListener('lostpointercapture',release);
document.addEventListener('pi:motion',release);
stage.addEventListener('pointerup', event => {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.x;
  if (drag.horizontal) {
    suppressClickUntil = performance.now()+450;
    if (Math.abs(dx) > 38) void change(dx < 0 ? 1 : -1);
    else if (mode() === 'full') animate(drag.image,[{transform:`translateX(${dx*.18}px)`},{transform:'none'}],180);
  }
  release();
});
stage.addEventListener('click', event => {
  if (event.detail && performance.now() < suppressClickUntil && (event.target as HTMLElement).closest('a')) {
    event.preventDefault();
    event.stopPropagation();
  }
},true);
