import { root, mode, read, write, setupReveals, setupImageErrors, prepareImage } from './motion';
// Stable link positions let a visitor skim services without a moving target.
// Keep the current preview until the next photograph can be painted.
const gallery = document.querySelector<HTMLElement>('.service-gallery')!;
const serviceLinks = [...gallery.querySelectorAll<HTMLAnchorElement>('[data-service]')];
const servicePanels = [...gallery.querySelectorAll<HTMLElement>('[data-service-panel]')];
let serviceIntent = 0;
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
async function previewService(id?:string) {
  clearTimeout(hoverTimer);
  const ticket = ++serviceIntent;
  const panel = servicePanels.find(row=>row.dataset.servicePanel===id);
  if (!id || !panel || gallery.dataset.active===id) return;
  const image = panel.querySelector('img')!;
  if (!image.complete || !image.naturalWidth) await prepareImage(image);
  if (ticket!==serviceIntent || !image.naturalWidth) return;
  gallery.dataset.active = id;
  for (const row of servicePanels) row.dataset.active = String(row===panel);
}
for (const [index,link] of serviceLinks.entries()) {
  link.addEventListener('pointerenter',event=>{
    if (event.pointerType!=='mouse' || !matchMedia('(min-width:941px) and (hover:hover)').matches) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(()=>void previewService(link.dataset.service),60);
  });
  link.addEventListener('pointerleave',()=>{clearTimeout(hoverTimer); ++serviceIntent;});
  link.addEventListener('focus',()=>void previewService(link.dataset.service));
  link.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next:number | undefined;
    if (event.key==='ArrowDown'||event.key==='ArrowRight') next=(index+1)%serviceLinks.length;
    if (event.key==='ArrowUp'||event.key==='ArrowLeft') next=(index+serviceLinks.length-1)%serviceLinks.length;
    if (event.key==='Home') next=0;
    if (event.key==='End') next=serviceLinks.length-1;
    if (next!==undefined) {event.preventDefault();serviceLinks[next].focus();}
  });
}
document.addEventListener('pi:service', event=>void previewService((event as CustomEvent<{id:string}>).detail.id));
const requestedService = new URL(location.href).searchParams.get('service');
if (requestedService) void previewService(requestedService);

// P065 / P066 / P109 / P113: background footage follows visibility and the
// shared motion preference. A manual pause wins over automatic restarts.
const video = document.querySelector<HTMLVideoElement>('#hero-video')!;
const hero = document.querySelector<HTMLElement>('#hero')!;
const videoStatus = document.querySelector<HTMLElement>('#video-status')!;
const toggle = document.querySelector<HTMLButtonElement>('#video-toggle')!;
const progress = toggle.querySelector<SVGCircleElement>('.film-progress')!;
let pausedByVisitor = read('pi-film-paused','session') === 'yes';
let heroVisible = true;
let playRequest = 0;
const wantsVideo = () => !pausedByVisitor && !document.hidden && heroVisible && mode() === 'full';
function setPlaybackControl() {
  toggle.hidden = mode() !== 'full' || !!video.error || (!pausedByVisitor && !hero.hasAttribute('data-video-ready'));
  toggle.toggleAttribute('data-paused', pausedByVisitor);
  toggle.title = pausedByVisitor ? 'Play Background Film' : 'Pause Background Film';
  toggle.setAttribute('aria-label',toggle.title);
}
// Draw the ring from frames that actually reach the screen, including stalls
// and loop restarts. Paused and hidden films run no animation timer.
function setProgress(time:number) {
  if (Number.isFinite(video.duration) && video.duration > 0)
    progress.style.strokeDashoffset = String(1 - time/video.duration);
}
if (typeof video.requestVideoFrameCallback === 'function') {
  const showFrame: VideoFrameRequestCallback = (_now,frame) => {
    setProgress(frame.mediaTime);
    video.requestVideoFrameCallback(showFrame);
  };
  video.requestVideoFrameCallback(showFrame);
} else video.addEventListener('timeupdate',()=>setProgress(video.currentTime));
toggle.addEventListener('click', () => {
  pausedByVisitor = !pausedByVisitor;
  write('pi-film-paused',pausedByVisitor ? 'yes' : 'no','session');
  if (pausedByVisitor) {
    suspendVideo();
    setPlaybackControl();
  } else {
    // Keep the same focused button until the film starts, even after a reload.
    void playVideo();
  }
});
setPlaybackControl();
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
    toggle.hidden = true;
    videoStatus.textContent = video.error ? 'The video is unavailable. The project photograph is displayed.' : 'The project photograph is displayed.';
  }
}
function suspendVideo() { ++playRequest; video.pause(); }
video.addEventListener('playing', () => {
  hero.setAttribute('data-video-ready', '');
  setPlaybackControl();
  videoStatus.textContent = '';
});
video.addEventListener('error', () => {
  hero.removeAttribute('data-video-ready');
  setPlaybackControl();
  videoStatus.textContent = 'The video is unavailable. The project photograph is displayed.';
});
const heroObserver = new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (!heroVisible) suspendVideo(); else void playVideo();
}, { threshold: .04 });
heroObserver.observe(hero);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspendVideo(); else void playVideo(); });
document.addEventListener('pi:motion', () => {
  setPlaybackControl();
  if (mode() !== 'full') suspendVideo();
  else void playVideo();
});
window.addEventListener('pagehide', suspendVideo);
window.addEventListener('pageshow', () => { void playVideo(); });

root.dataset.enhanced = 'true';
setupImageErrors();
setupReveals();
