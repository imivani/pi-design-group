export type MotionMode = 'full' | 'reduced' | 'off';
export const root = document.documentElement;
export const mode = () => root.dataset.motion as MotionMode;
export const read = (key: string, kind: 'local' | 'session' = 'local') => { try { return (kind === 'session' ? window.sessionStorage : window.localStorage).getItem(key); } catch { return null; } };
export const write = (key: string, value: string, kind: 'local' | 'session' = 'local') => { try { (kind === 'session' ? window.sessionStorage : window.localStorage).setItem(key, value); } catch {} };
const activeAnimations = new Set<Animation>();
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

export function animate(element: Element, keyframes: Keyframe[], duration = 320, easing = 'cubic-bezier(.22,1,.36,1)', delay = 0) {
  if (mode() === 'off') return null;
  const frames = mode() === 'reduced' ? keyframes.map(({ opacity }) => ({ opacity })) : keyframes;
  const animation = element.animate(frames, { duration: mode() === 'reduced' ? 100 : duration, easing, delay: mode() === 'full' ? delay : 0, fill: 'backwards' });
  activeAnimations.add(animation);
  animation.finished.catch(() => {}).finally(() => activeAnimations.delete(animation));
  return animation;
}

const motionSelect = document.querySelector<HTMLSelectElement>('#motion-choice');
if (motionSelect) {
  motionSelect.value = read('pi-motion') || 'system';
  const applyMotion = () => {
    const choice = motionSelect.value;
    root.dataset.motion = choice === 'off' ? 'off' : choice === 'reduced' || reducedQuery.matches ? 'reduced' : 'full';
    for (const animation of activeAnimations) { try { animation.finish(); } catch { animation.cancel(); } }
    document.dispatchEvent(new CustomEvent('pi:motion', { detail: { mode: mode() } }));
  };
  motionSelect.addEventListener('change', () => { write('pi-motion', motionSelect.value); applyMotion(); });
  reducedQuery.addEventListener('change', applyMotion);
}

// Start when an element actually enters the viewport. Each group has one
// observer and its own teardown so filtering cannot leave a row transparent.
export function watchReveals(elements: HTMLElement[], options: {
  includeVisible?: boolean; duration?: number; delay?: (index: number) => number;
} = {}) {
  const pending = new Map<HTMLElement, number>();
  const running = new Map<HTMLElement, Animation>();
  const finish = (element: HTMLElement) => {
    observer.unobserve(element);
    pending.delete(element);
    running.get(element)?.cancel();
    running.delete(element);
    element.dataset.revealState = 'done';
  };
  const observer = new IntersectionObserver(items => {
    for (const item of items) {
      const el = item.target as HTMLElement;
      const delay = pending.get(el);
      if (delay === undefined || !item.isIntersecting) continue;
      if (mode() !== 'full' || document.hidden || el.matches(':focus-within')) { finish(el); continue; }
      observer.unobserve(el);
      pending.delete(el);
      el.dataset.revealState = 'running';
      const frames = el.dataset.reveal === 'fade'
        ? [{opacity:0},{opacity:1}]
        : [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }];
      const animation = animate(el, frames, options.duration ?? 520, 'cubic-bezier(.2,.7,.25,1)', delay);
      if (!animation) { finish(el); continue; }
      running.set(el, animation);
      void animation.finished.then(() => {
        if (running.get(el) === animation) finish(el);
      }).catch(() => {});
    }
  }, { rootMargin: '0px 0px -18px 0px' });

  const returning = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'back_forward';
  const shouldAnimate = mode() === 'full' && !returning;
  // Read all positions before changing any style.
  const visible = !options.includeVisible && shouldAnimate
    ? elements.map(el => el.getBoundingClientRect().top < innerHeight - 18) : [];
  elements.forEach((el,i) => {
    if (!shouldAnimate || visible[i]) { finish(el); return; }
    pending.set(el, options.delay?.(i) ?? Number(el.dataset.revealDelay || 0));
    el.dataset.revealState = 'pending';
    observer.observe(el);
  });

  const settle = () => {
    for (const el of [...pending.keys(), ...running.keys()]) finish(el);
    observer.disconnect();
    document.removeEventListener('focusin', interact);
    document.removeEventListener('pointerdown', interact, true);
    document.removeEventListener('pi:motion', onMotion);
    window.removeEventListener('pagehide', settle);
    window.removeEventListener('beforeprint', settle);
  };
  const interact = (event: Event) => {
    const el = (event.target as Element).closest<HTMLElement>('[data-reveal-state]');
    if (el && (pending.has(el) || running.has(el))) finish(el);
  };
  const onMotion = () => { if (mode() !== 'full') settle(); };
  document.addEventListener('focusin', interact);
  document.addEventListener('pointerdown', interact, true);
  document.addEventListener('pi:motion', onMotion);
  window.addEventListener('pagehide', settle);
  window.addEventListener('beforeprint', settle);
  return { settle };
}

export function setupReveals() {
  const elements = [...document.querySelectorAll<HTMLElement>('[data-reveal],[data-spring-reveal]')].flatMap(el =>
    el.dataset.springReveal === 'children' ? Array.from(el.children) as HTMLElement[] : [el]
  );
  return watchReveals(elements);
}

// P093: normal anchor navigation with a stable focus destination.
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!anchor) return;
  const href = anchor.getAttribute('href')!;
  const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
  if (!target) return;
  event.preventDefault();
  if (location.hash !== href) history.pushState(history.state, '', href);
  target.scrollIntoView({ behavior: mode() === 'full' && event.detail ? 'smooth' : 'instant', block: 'start' });
  if (target.matches('[tabindex], input')) target.focus({ preventScroll: true });
});

// Decode before displaying the requested photo. If its previous request failed,
// selecting it again retries the same responsive source without reloading the page.
export async function prepareImage(image: HTMLImageElement) {
  if (image.complete && image.naturalWidth) return true;
  if (image.complete && image.currentSrc) {
    const sources = image.srcset;
    image.removeAttribute('srcset');
    image.src = image.src;
    if (sources) image.srcset = sources;
  }
  image.loading = 'eager';
  await image.decode().catch(() => {});
  return image.naturalWidth > 0;
}

export function setupImageErrors() {
  document.querySelectorAll<HTMLImageElement>('img').forEach(img => {
    // A slow first image gets a small dissolve if its container has already
    // arrived. Subsequent swaps are owned by the carousel or menu itself.
    if (!img.complete && !img.naturalWidth && img.matches('.archive-image img,.project-menu-photo img,.gallery-link img,.selected-photo img,.selected-detail img,.service-view img,.service-hero-photo img,.project-similar-grid img,.service-project-photo img')) {
      img.addEventListener('load', () => {
        if (mode() !== 'full' || document.hidden || img.closest('[inert],[hidden],[data-reveal-state="pending"],[data-reveal-state="running"],[aria-hidden="true"]')) return;
        if (img.hasAttribute('data-primary-project') && root.dataset.projectArrival !== 'done') return;
        const rect = img.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < innerHeight) animate(img, [{opacity:0},{opacity:1}],320,'ease-out');
      }, {once:true});
    }
    const handleError = () => {
      // A responsive derivative can fail independently of the original.
      // Retry the canonical image once before replacing the frame.
      if (img.srcset && img.currentSrc && img.currentSrc !== img.src && img.matches('.project-figure img, .compare-images img, #viewer-image, .service-view img, .service-hero-photo img, .service-index-photo img, .service-thumb img, .selected-detail img, [data-service-image]')) {
        img.removeAttribute('sizes');
        img.removeAttribute('srcset');
        return;
      }
      const parent = img.parentElement;
      if (parent?.matches('.service-view')) { parent.setAttribute('data-media-error', ''); parent.querySelector<HTMLElement>('.service-error')!.textContent = 'Photograph unavailable.'; return; }
      if (parent && !parent.matches('.hero-media, .contact')) {
        if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
        parent.classList.add('media-unavailable'); img.style.opacity = '0';
      }
    };
    img.addEventListener('error', handleError);
    img.addEventListener('load', () => {
      const parent = img.parentElement;
      if (parent?.classList.contains('media-unavailable')) {
        parent.classList.remove('media-unavailable');
        img.style.removeProperty('opacity');
      }
      if (parent?.hasAttribute('data-media-error')) {
        parent.removeAttribute('data-media-error');
        const notice = parent.querySelector('.service-error');
        if (notice) notice.textContent = '';
      }
    });
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) handleError();
  });
}

