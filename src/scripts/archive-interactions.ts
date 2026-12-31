import { animate, read, root, setupImageErrors, setupReveals, watchReveals, write } from './motion';
import { matches, normalize } from './match';
import { mediaFilters, type ArchivePreview } from '../data/project-media';

root.dataset.enhanced = 'true';
const onHome = !!document.querySelector('[data-home-archive]');
const collection = document.querySelector<HTMLElement>('#project-collection')!;
const entries = Array.from(collection.querySelectorAll<HTMLElement>('[data-project]'), item => {
  const image = item.querySelector('img')!;
  const link = item.querySelector('a')!;
  const medium = item.dataset.kind as ArchivePreview['medium'];
  const label = item.querySelector<HTMLElement>('.archive-medium')!;
  const alternates: ArchivePreview[] = JSON.parse(item.dataset.alternates || '[]');
  item.removeAttribute('data-alternates');
  const cover = {
    src: image.getAttribute('src')!, caption: image.alt, label: label.textContent!, medium,
    value: mediaFilters.find(option => option.medium === medium)!.value
  };
  const ready = () => image.removeAttribute('data-changing');
  image.addEventListener('load', ready);
  image.addEventListener('error', ready);
  return {
    item, image, link, cover, label, options: [cover,...alternates],
    name: item.querySelector('.archive-copy :is(h2,h3)')!.textContent!,
    terms: normalize(item.dataset.search || ''),
    sizes: image.sizes, candidates: image.srcset, href: link.getAttribute('href')!,
  };
});
const alphabetical = [...entries].sort((a,b) => a.name.localeCompare(b.name,'en',{numeric:true}));
const filters = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
const views = [...document.querySelectorAll<HTMLButtonElement>('button[data-view]')];
const categoryChoice = document.querySelector<HTMLSelectElement>('#project-category')!;
const mediaChoice = document.querySelector<HTMLSelectElement>('#project-media')!;
const indicator = document.querySelector<HTMLElement>('.filter-indicator')!;
const search = document.querySelector<HTMLInputElement>('#project-search')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-query')!;
const empty = document.querySelector<HTMLElement>('#project-empty')!;
const emptyHeading = empty.querySelector<HTMLElement>('#empty-heading')!;
const emptyDescription = empty.querySelector<HTMLElement>('#empty-description')!;
const resetMedia = empty.querySelector<HTMLButtonElement>('#reset-media')!;
const resetAll = empty.querySelector<HTMLButtonElement>('#reset-projects')!;
const emptyDefaults = { title:emptyHeading.textContent!, description:emptyDescription.textContent! };
const count = document.querySelector<HTMLElement>('#project-count')!;
let category = 'all';
let media = 'all';
let view = 'grid';
let transition: Animation | null = null;
let reveals: ReturnType<typeof watchReveals> | undefined;
let initial = true;

function positionIndicator() {
  const active = filters.find(button => button.dataset.filter === category)!;
  if (!active.offsetWidth) return;
  indicator.style.transform = `translateX(${active.offsetLeft}px) scaleX(${active.offsetWidth})`;
}
function displayPreview(entry: typeof entries[number], preview: ArchivePreview) {
  const { item, image, link, label, cover, href, candidates } = entry;
  const target = media === 'all' ? href : href + '?media=' + media;
  if (link.getAttribute('href') !== target) link.setAttribute('href', target);
  if (item.dataset.kind === preview.medium) return;
  item.dataset.kind = preview.medium;
  label.textContent = preview.label;
  label.hidden = !preview.label;
  // The previous photograph must not sit behind a new drawing caption while
  // the requested file is still arriving. An offscreen tile stays lazy.
  image.setAttribute('data-changing','');
  image.alt = preview.caption;
  if (preview === cover) image.srcset = candidates;
  else image.removeAttribute('srcset');
  image.src = preview.src;
  if (image.complete && image.naturalWidth) image.removeAttribute('data-changing');
}

function show(animateChange = false) {
  transition?.cancel();
  reveals?.settle();
  // Switching from a sticky filter halfway down the list should show the
  // first match. Anchor the controls before hiding or reordering any rows.
  if (animateChange && !collection.hidden && collection.getBoundingClientRect().top < 60) {
    const controls = document.querySelector<HTMLElement>('.archive-controls')!;
    const top = parseFloat(getComputedStyle(controls).top) || 0;
    const y = collection.getBoundingClientRect().top + scrollY - controls.offsetHeight - top;
    window.scrollTo({top: Math.max(0, y - (collection.dataset.view === 'grid' ? 24 : 0)), behavior:'instant'});
  }
  collection.dataset.media = media;
  const query = search.value.trim();
  const reordered = collection.dataset.view !== view;
  const ordered = view === 'index' ? alphabetical : entries;
  let total = 0;
  let matched = 0;
  for (const entry of ordered) {
    const {item,terms,image,sizes} = entry;
    const preview = media === 'all' ? entry.cover : entry.options.find(option => option.value === media);
    const relevant = (category === 'all' || item.dataset.category === category) && matches(terms,query);
    if (relevant) matched++;
    const visible = !!preview && relevant;
    if (item.hidden === visible) item.hidden = !visible;
    if (visible) {
      if (initial && !onHome && total<3) image.fetchPriority = 'high';
      displayPreview(entry,preview);
      total++;
    }
    if (reordered) image.sizes = view === 'index' ? '108px' : sizes;
  }
  if (reordered) {
    // DOM order is also the reading and tab order.
    collection.replaceChildren(...ordered.map(entry => entry.item));
    collection.dataset.view = view;
  }
  clear.hidden = !search.value;
  categoryChoice.value = category;
  mediaChoice.value = media;
  categoryChoice.dispatchEvent(new Event('pi:sync'));
  mediaChoice.dispatchEvent(new Event('pi:sync'));
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  count.firstElementChild!.textContent = String(total);
  count.lastElementChild!.textContent = total === 1 ? ' project' : ' projects';
  if (!total) {
    // Missing photography should never suggest the practice has no such work.
    const label = mediaFilters.find(option=>option.value===media)?.label;
    emptyHeading.textContent = matched && label ? 'No '+label+' in This Selection' : emptyDefaults.title;
    emptyDescription.textContent = matched ? (matched===1 ? 'One project matches' : matched+' projects match') +
      ' your other filters.' : emptyDefaults.description;
    resetMedia.hidden = !matched;
    resetMedia.querySelector('span')!.textContent = matched===1 ? 'Show All Media' : 'View '+matched+' Projects';
    resetAll.querySelector('span')!.textContent = matched ? 'Reset Filters' : 'Show All Projects';
  }
  empty.hidden = total !== 0;
  collection.hidden = total === 0;
  if (initial) collection.closest('.archive')!.removeAttribute('data-restoring');
  positionIndicator();
  const columns = view === 'index' || innerWidth < 680 ? 1 : innerWidth < 1024 ? 2 : 3;
  const firstVisit = initial && read('pi-project-resume','session') !== 'true';
  const items = ordered.filter(({item}) => !item.hidden).map(({item}) => item);
  reveals = watchReveals(items, {
    includeVisible: firstVisit, duration: 480,
    delay: i => [0,70,115][i % columns] + (!onHome && firstVisit && i < columns ? 85 : 0)
  });
  initial = false;
  if (animateChange) {
    transition = animate(total ? collection : empty, [
      {opacity: .12, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}
    ], 240, 'cubic-bezier(.2,.7,.25,1)');
  }
}
function update(animateChange = true) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({
    category: category !== 'all' ? category : '', media: media !== 'all' ? media : '', view: view === 'index' ? view : '', q: search.value.trim()
  })) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (onHome) url.hash = 'projects';
  history.replaceState(history.state, '', url);
  show(animateChange);
}
function restore() {
  const params = new URL(location.href).searchParams;
  category = filters.find(button => button.dataset.filter === params.get('category'))?.dataset.filter || 'all';
  media = mediaFilters.find(option => option.value === params.get('media'))?.value || 'all';
  view = params.get('view') === 'index' ? 'index' : 'grid';
  search.value = params.get('q') || '';
  show();
}
function changeCategory(next: string) {
  if (next === category) return;
  category = next;
  update();
}
for (const button of filters) button.addEventListener('click', () => changeCategory(button.dataset.filter!));
categoryChoice.addEventListener('change', () => changeCategory(categoryChoice.value));
mediaChoice.addEventListener('change', () => {
  media = mediaChoice.value;
  update();
});
for (const button of views) button.addEventListener('click', () => {
  if (view === button.dataset.view) return;
  view = button.dataset.view!;
  update();
});
search.addEventListener('input', () => update(false));
clear.addEventListener('click', () => {
  search.value = '';
  search.focus({preventScroll: true});
  update(false);
});
resetMedia.addEventListener('click', () => {
  media = 'all';
  update();
  (document.getElementById('project-media-trigger') || mediaChoice).focus({preventScroll:true});
});
resetAll.addEventListener('click', () => {
  category = 'all';
  media = 'all';
  search.value = '';
  update();
  search.focus({preventScroll:true});
});
window.addEventListener('popstate', restore);
new ResizeObserver(positionIndicator).observe(indicator.parentElement!);
restore();
// Keep the gallery usable immediately and keep this component out of
// every other page. On the homepage it loads as the archive approaches.
function loadFilters() {
  void import('./archive-select').then(({enhanceFilter}) => {
    enhanceFilter(categoryChoice);
    enhanceFilter(mediaChoice);
  }).catch(() => { /* Native filters remain usable offline. */ });
}
if (onHome && 'IntersectionObserver' in window) {
  const nearArchive = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    nearArchive.disconnect();
    loadFilters();
  }, {rootMargin:'1100px 0px'});
  nearArchive.observe(categoryChoice.parentElement!.closest('.archive')!);
} else loadFilters();
if (!onHome) { setupImageErrors(); setupReveals(); }
requestAnimationFrame(() => { indicator.dataset.ready = 'true'; });

// Each tab remembers the visible project and the exact search. Browsers may
// restore the page from memory or build it from the URL on Back.
for (const {link} of entries) link.addEventListener('click', event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  write('pi-project-return', JSON.stringify({
    url: location.pathname + location.search, scroll: scrollY, width: innerWidth, id: link.dataset.projectCard
  }), 'session');
});
function resume(event?: PageTransitionEvent) {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const explicit = read('pi-project-resume','session') === 'true';
  if (!explicit && !event?.persisted && navigation?.type !== 'back_forward') return;
  try {
    sessionStorage.removeItem('pi-project-resume');
    const saved = JSON.parse(read('pi-project-return','session') || 'null');
    if (!saved || saved.url !== location.pathname + location.search) return;
    const entry = entries.find(({item}) => item.dataset.project === saved.id && !item.hidden);
    if (!entry) return;
    requestAnimationFrame(() => {
      const box = entry.link.getBoundingClientRect();
      const top = box.top + scrollY - saved.scroll;
      const controls = document.querySelector<HTMLElement>('.archive-controls')!;
      const inset = (parseFloat(getComputedStyle(controls).top) || 0) + controls.offsetHeight + 12;
      const fits = saved.width === innerWidth && top >= inset && top + box.height < innerHeight - 8;
      const center = box.top + scrollY - Math.max(inset, (innerHeight - box.height + inset) / 2);
      window.scrollTo({ top: fits ? saved.scroll : center, behavior: 'instant' });
      entry.link.focus({preventScroll:true});
    });
  } catch { /* The full filter state is still in the URL. */ }
}
window.addEventListener('pageshow', resume);
if (document.readyState === 'complete') resume();
