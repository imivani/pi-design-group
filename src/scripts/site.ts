import { root, mode, setupReveals, setupImageErrors } from './motion';
type ServiceId = 'multifamily' | 'commercial' | 'parks';
const gallery = document.querySelector<HTMLElement>('.service-gallery')!;
const serviceTabs = [...gallery.querySelectorAll<HTMLButtonElement>('[data-service]')];
const servicePanels = [...gallery.querySelectorAll<HTMLElement>('[data-service-panel]')];
const smallScreen = matchMedia('(max-width:1099px)');
let activeService: ServiceId | null = 'multifamily';
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
function selectService(id: ServiceId | null) {
  clearTimeout(hoverTimer);
  if (id && !serviceTabs.some(tab => tab.dataset.service === id)) return;
  activeService = id;
  gallery.dataset.active = id || 'none';
  servicePanels.forEach(panel => {
    const active = panel.dataset.servicePanel === id;
    panel.dataset.active = String(active);
    panel.querySelector('button')!.setAttribute('aria-expanded', String(active));
    const description = panel.querySelector<HTMLElement>('.service-description')!;
    description.inert = !active;
    description.setAttribute('aria-hidden', String(!active));
  });
}
serviceTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => {
    // The disclosure always changes the panel. Only its explicit link navigates.
    selectService(smallScreen.matches && activeService === tab.dataset.service ? null : tab.dataset.service as ServiceId);
  });
  tab.addEventListener('focus', () => { if (tab.matches(':focus-visible')) selectService(tab.dataset.service as ServiceId); });
  tab.addEventListener('keydown', event => {
    let next: number | undefined;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % serviceTabs.length;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index + serviceTabs.length - 1) % serviceTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = serviceTabs.length - 1;
    if (next !== undefined) { event.preventDefault(); serviceTabs[next].focus({ preventScroll: true }); selectService(serviceTabs[next].dataset.service as ServiceId); }
  });
  const panel = tab.closest<HTMLElement>('.service-panel')!;
  panel.addEventListener('click', event => {
    if ((event.target as Element).closest('button,a')) return;
    selectService(smallScreen.matches && activeService === tab.dataset.service ? null : tab.dataset.service as ServiceId);
  });
  panel.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || smallScreen.matches || !matchMedia('(hover:hover)').matches) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => selectService(tab.dataset.service as ServiceId), 120);
  });
  panel.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
});
new ResizeObserver(() => {
  const padding = innerWidth <= 1199 ? 40 : 56;
  gallery.style.setProperty('--service-copy-width', Math.max(200, (gallery.clientWidth - 28) * 2.2 / 4.2 - padding) + 'px');
}).observe(gallery);
smallScreen.addEventListener('change', () => { clearTimeout(hoverTimer); if (!smallScreen.matches && !activeService) selectService('multifamily'); });
document.addEventListener('pi:service', ((event: CustomEvent<{ id: ServiceId }>) => selectService(event.detail.id)) as EventListener);
const requestedService = new URL(location.href).searchParams.get('service');
selectService(serviceTabs.some(tab=>tab.dataset.service===requestedService) ? requestedService as ServiceId : 'multifamily');
// P065 / P066 / P109 / P113: background footage follows visibility and the
// shared motion preference. The hero intentionally has no playback controls.
const video = document.querySelector<HTMLVideoElement>('#hero-video')!;
const hero = document.querySelector<HTMLElement>('#hero')!;
const videoStatus = document.querySelector<HTMLElement>('#video-status')!;
let heroVisible = true;
let playRequest = 0;
const wantsVideo = () => !document.hidden && heroVisible && mode() === 'full';
// Phones get a lighter portrait cut of the same footage.
// Browsers without H.264 (some Linux builds) get the WebM copy beside each MP4.
const playsMp4 = video.canPlayType('video/mp4; codecs="avc1.42E01E"') !== '';
const videoSource = () => {
  const mp4 = matchMedia('(max-width: 767px)').matches ? video.dataset.srcPhone || video.dataset.src! : video.dataset.src!;
  return playsMp4 ? mp4 : mp4.replace(/\.mp4$/, '.webm');
};
function loadVideo() { if (!video.getAttribute('src')) { video.src = videoSource(); video.load(); } }
async function playVideo() {
  const request = ++playRequest;
  if (!wantsVideo()) return;
  loadVideo();
  if (video.error) return;
  try {
    await video.play();
    if (!wantsVideo()) video.pause();
  } catch {
    if (request !== playRequest) return;
    videoStatus.textContent = video.error ? 'The video is unavailable. The project photograph is displayed.' : 'The project photograph is displayed.';
  }
}
function suspendVideo() { ++playRequest; video.pause(); }
video.addEventListener('playing', () => {
  hero.setAttribute('data-video-ready', '');
  videoStatus.textContent = '';
});
video.addEventListener('error', () => {
  hero.removeAttribute('data-video-ready');
  videoStatus.textContent = 'The video is unavailable. The project photograph is displayed.';
});
const heroObserver = new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (!heroVisible) suspendVideo(); else void playVideo();
}, { threshold: .04 });
heroObserver.observe(hero);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspendVideo(); else void playVideo(); });
document.addEventListener('pi:motion', () => {
  if (mode() !== 'full') suspendVideo();
  else void playVideo();
});
window.addEventListener('pagehide', suspendVideo);
window.addEventListener('pageshow', () => { void playVideo(); });

root.dataset.enhanced = 'true';
setupImageErrors();
setupReveals();
