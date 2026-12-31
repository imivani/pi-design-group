import { animate, read, root, setupImageErrors, setupReveals, watchReveals, write } from './motion';
import { matches, normalize } from './match';

root.dataset.enhanced = 'true';
const onHome = !!document.querySelector('[data-home-archive]');
const collection = document.querySelector<HTMLElement>('#project-collection')!;
const entries = Array.from(collection.querySelectorAll<HTMLElement>('[data-project]'), item => ({
  item,
  name: item.querySelector('.archive-copy :is(h2,h3)')!.textContent!,
  terms: normalize(item.dataset.search || ''),
  link: item.querySelector('a')!,
  image: item.querySelector('img')!,
  sizes: item.querySelector('img')!.sizes
}));
const alphabetical = [...entries].sort((a,b) => a.name.localeCompare(b.name,'en',{numeric:true}));
const filters = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
const views = [...document.querySelectorAll<HTMLButtonElement>('button[data-view]')];
const categoryChoice = document.querySelector<HTMLSelectElement>('#project-category')!;
const indicator = document.querySelector<HTMLElement>('.filter-indicator')!;
const search = document.querySelector<HTMLInputElement>('#project-search')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-query')!;
const empty = document.querySelector<HTMLElement>('#project-empty')!;
const count = document.querySelector<HTMLElement>('#project-count')!;
let category = 'all';
let view = 'grid';
let transition: Animation | null = null;
let reveals: ReturnType<typeof watchReveals> | undefined;
let initial = true;

function positionIndicator() {
  const active = filters.find(button => button.dataset.filter === category)!;
  if (!active.offsetWidth) return;
  indicator.style.transform = `translateX(${active.offsetLeft}px) scaleX(${active.offsetWidth})`;
}
function show(animateChange = false) {
  transition?.cancel();
  reveals?.settle();
  // Switching from a sticky filter halfway down the list should show the
  // first match. Anchor the controls before hiding or reordering any rows.
  if (animateChange && collection.getBoundingClientRect().top < 60) {
    const controls = document.querySelector<HTMLElement>('.archive-controls')!;
    const top = parseFloat(getComputedStyle(controls).top) || 0;
    const y = collection.getBoundingClientRect().top + scrollY - controls.offsetHeight - top;
    window.scrollTo({top: Math.max(0, y - (collection.dataset.view === 'grid' ? 24 : 0)), behavior:'instant'});
  }
  const query = search.value.trim();
  const reordered = collection.dataset.view !== view;
  const ordered = view === 'index' ? alphabetical : entries;
  let total = 0;
  for (const {item,terms,image,sizes} of ordered) {
    const visible = (category === 'all' || item.dataset.category === category) && matches(terms,query);
    if (item.hidden === visible) item.hidden = !visible;
    if (visible) total++;
    if (reordered) image.sizes = view === 'index' ? '108px' : sizes;
  }
  if (reordered) {
    // DOM order is also the reading and tab order.
    collection.replaceChildren(...ordered.map(entry => entry.item));
    collection.dataset.view = view;
  }
  clear.hidden = !search.value;
  categoryChoice.value = category;
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  count.firstElementChild!.textContent = String(total);
  count.lastElementChild!.textContent = total === 1 ? ' project' : ' projects';
  empty.hidden = total !== 0;
  collection.hidden = total === 0;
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
    category: category !== 'all' ? category : '', view: view === 'index' ? view : '', q: search.value.trim()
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
document.querySelector('#reset-projects')!.addEventListener('click', () => {
  category = 'all';
  search.value = '';
  update();
  search.focus({preventScroll:true});
});
window.addEventListener('popstate', restore);
new ResizeObserver(positionIndicator).observe(indicator.parentElement!);
restore();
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
      const inset = innerWidth < 768 ? 126 : 150;
      const fits = saved.width === innerWidth && top >= inset && top + box.height < innerHeight - 8;
      const center = box.top + scrollY - Math.max(inset, (innerHeight - box.height + inset) / 2);
      window.scrollTo({ top: fits ? saved.scroll : center, behavior: 'instant' });
      entry.link.focus({preventScroll:true});
    });
  } catch { /* The full filter state is still in the URL. */ }
}
window.addEventListener('pageshow', resume);
if (document.readyState === 'complete') resume();
