import { animate, mode, prepareImage } from './motion';
import { showPlace } from './home-details-motion';

const section = document.querySelector<HTMLElement>('.path-study');
if (section) {
  const selectors = [...section.querySelectorAll<HTMLButtonElement>('[data-detail-select]')];
  const places = [...section.querySelectorAll<HTMLElement>('[data-place]')];
  let active = selectors.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  const help = section.querySelector<HTMLElement>('.path-actions p')!;
  const instructions = help.textContent;
  let request = 0;
  async function selectPlace(index: number) {
    const revision = ++request;
    help.textContent = instructions;
    const image = places[index].querySelector('img')!;
    if (index === active && image.naturalWidth) return;
    const ready = await prepareImage(image);
    if (request !== revision) return;
    if (!ready) {
      help.textContent = 'Photo unavailable. Try again.';
      return;
    }
    if (index === active) return;
    selectors[active].setAttribute('aria-pressed','false');
    selectors[index].setAttribute('aria-pressed','true');
    showPlace(places[active],places[index],Math.sign(index-active));
    active = index;
  }
  selectors.forEach((button,index) => {
    button.addEventListener('click', () => void selectPlace(index));
    button.addEventListener('keydown', event => {
      const step = {ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + selectors.length) % selectors.length;
      selectors[next].focus({preventScroll:true});
      void selectPlace(next);
    });
  });

  const drawingLinks = [...section.querySelectorAll<HTMLAnchorElement>('[data-open-drawing]')];
  const viewer = document.querySelector<HTMLDialogElement>('#detail-drawing-viewer')!;
  const viewerImage = document.querySelector<HTMLImageElement>('#detail-viewer-image')!;
  const viewerCaption = document.querySelector<HTMLElement>('#detail-viewer-caption')!;
  const viewerStatus = document.querySelector<HTMLElement>('#detail-viewer-status')!;
  const stage = document.querySelector<HTMLElement>('#detail-viewer-stage')!;
  const zoomButton = document.querySelector<HTMLButtonElement>('#detail-viewer-zoom')!;
  const closeButton = document.querySelector<HTMLButtonElement>('#detail-viewer-close')!;
  let viewerRequest = 0;
  let previousFocus: HTMLElement | null = null;
  let savedOverflow = '';
  let viewerAnimation: Animation | null = null;
  let closing = false;
  let drag: { x: number; y: number; left: number; top: number; pointer: number } | null = null;

  const decode = async (src: string) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    if (!image.naturalWidth) throw new Error('Drawing unavailable');
  };
  function setZoom(zoomed: boolean) {
    viewer.dataset.zoom = String(zoomed);
    zoomButton.setAttribute('aria-pressed', String(zoomed));
    zoomButton.setAttribute('aria-label', zoomed ? 'Fit drawing to screen' : 'Zoom into drawing');
    zoomButton.querySelector('span')!.textContent = zoomed ? 'Fit Drawing' : 'Zoom In';
    if (zoomed) {
      const target = parseFloat(selectors[active].style.left) / 100;
      stage.scrollLeft = stage.scrollWidth * target - stage.clientWidth / 2;
      stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
    } else { stage.scrollLeft = 0; stage.scrollTop = 0; }
  }
  function finishClose() {
    viewerAnimation?.cancel(); viewerAnimation = null;
    viewer.close(); closing = false;
    document.documentElement.style.overflow = savedOverflow;
    setZoom(false);
    drag = null; delete viewer.dataset.dragging;
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }
  function closeViewer() {
    if (!viewer.open || closing) return;
    ++viewerRequest; closing = true;
    viewerAnimation?.cancel();
    viewerAnimation = animate(viewer, [{ opacity: 1 }, { opacity: 0 }], 160);
    if (!viewerAnimation) { finishClose(); return; }
    void viewerAnimation.finished.then(finishClose).catch(() => {});
  }
  async function openViewer(invoker: HTMLElement) {
    if (viewer.open) return;
    const token = ++viewerRequest;
    const drawing = drawingLinks[0].href;
    closing = false;
    previousFocus = invoker;
    savedOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    viewerCaption.textContent = places[active].querySelector('figcaption p')!.textContent;
    viewerStatus.textContent = 'Loading drawing…';
    viewerImage.hidden = true;
    zoomButton.disabled = true;
    setZoom(false);
    viewer.showModal(); closeButton.focus({ preventScroll: true });
    viewerAnimation?.cancel();
    viewerAnimation = animate(viewer, [{ opacity: 0 }, { opacity: 1 }], 180);
    try {
      await decode(drawing);
      if (token !== viewerRequest || !viewer.open) return;
      viewerImage.src = drawing;
      viewerImage.hidden = false;
      viewerStatus.textContent = '';
      viewerImage.style.removeProperty('opacity');
      stage.classList.remove('media-unavailable');
      animate(viewerImage, [{ opacity: 0 }, { opacity: 1 }], 180);
      zoomButton.disabled = false;
    } catch {
      if (token !== viewerRequest || !viewer.open) return;
      zoomButton.disabled = true;
      viewerStatus.textContent = 'The drawing could not load. Close this view and open the drawing again to retry.';
    }
  }

  drawingLinks.forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); void openViewer(link);
  }));
  closeButton.addEventListener('click', closeViewer);
  viewer.addEventListener('cancel', event => { event.preventDefault(); closeViewer(); });
  zoomButton.addEventListener('click', () => setZoom(viewer.dataset.zoom !== 'true'));
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...viewer.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]')];
    const first = focusable[0]; const last = focusable.at(-1)!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  stage.addEventListener('dblclick',() => setZoom(viewer.dataset.zoom !== 'true'));
  stage.addEventListener('pointerdown', event => {
    if (viewer.dataset.zoom !== 'true' || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop, pointer: event.pointerId };
    stage.setPointerCapture(event.pointerId); viewer.dataset.dragging = 'true'; event.preventDefault();
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    stage.scrollLeft = drag.left - (event.clientX - drag.x);
    stage.scrollTop = drag.top - (event.clientY - drag.y);
  });
  const endDrag = () => { drag = null; delete viewer.dataset.dragging; };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);
  document.addEventListener('pi:motion', () => {
    if (mode() === 'full') return;
    if (closing) finishClose();
    else { viewerAnimation?.cancel(); viewerAnimation = null; }
  });
  window.addEventListener('pagehide', () => {
    ++request; ++viewerRequest;
    if (viewer.open) finishClose();
  });
}
