// The category links and the index share the same project records, including base paths.
const selections: Record<string, string[]> = {
  multifamily: ['crestmont-west', 'lawrie-park', 'monocle-mahogany'],
  commercial: ['seton-crossing', 'seton-mixed-use', 'seton-daycare'],
  industrial: ['berkland-exchange', 'rona', 'nortera-westco'],
  hospitality: ['william-street', 'brookside-lane'],
  'single-homes': ['single-homes', 'pickel-residence', 'ryan-residence'],
  infrastructure: ['sora-lift-station'],
};

export function setupMenuPreviews(overview: HTMLElement, index: HTMLElement) {
  const area = overview.querySelector<HTMLElement>('.project-menu-previews')!;
  const cards = [...area.querySelectorAll<HTMLAnchorElement>('.project-menu-preview')];
  const categories = [...overview.querySelectorAll<HTMLAnchorElement>('[data-project-category]')];
  const projects = [...index.querySelectorAll<HTMLAnchorElement>('[data-catalogue-project]')];
  const all = cards.map((card) => card.dataset.projectCard!);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let version = 0;
  let arrival: Animation | undefined;

  function cancel() {
    clearTimeout(timer);
    ++version;
  }

  function paint(category: string, entries: HTMLAnchorElement[], animate: boolean) {
    arrival?.cancel();
    area.dataset.category = category;
    area.style.setProperty('--preview-count', String(entries.length));
    for (const link of categories) link.dataset.previewActive = String(link.dataset.projectCategory === category);
    cards.forEach((card, i) => {
      const link = entries[i];
      card.hidden = !link;
      if (!link) return;
      const { catalogueProject, previewAlt, previewSrc, previewKind, previewPlace } = link.dataset;
      card.setAttribute('href', link.getAttribute('href')!);
      card.dataset.projectCard = catalogueProject!;
      const img = card.querySelector('img')!;
      img.alt = previewAlt!;
      img.dataset.kind = previewKind!;
      img.src = previewSrc!;
      card.querySelector('.project-menu-preview__name')!.textContent = link.querySelector('span')!.textContent;
      card.querySelector('.project-menu-preview__place')!.textContent = previewPlace!;
      const type = card.querySelector<HTMLElement>('.menu-preview-type')!;
      type.hidden = previewKind === 'photograph';
      type.textContent = type.hidden ? '' : previewKind === 'drawing' ? 'Drawing' : 'Rendering';
    });
    if (animate && document.documentElement.dataset.motion === 'full') {
      arrival = area.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 265, easing: 'cubic-bezier(.2,.7,.25,1)' });
    }
  }

  const choose = (category: string) => {
    const ids = category === 'all' ? all : selections[category] || [];
    const entries = projects.filter(link => category === 'all' ? all.includes(link.dataset.catalogueProject!) : link.dataset.previewCategory === category);
    const rank = (project: HTMLAnchorElement) => {
      const position = ids.indexOf(project.dataset.catalogueProject!);
      return position < 0 ? ids.length : position;
    };
    return entries.sort((a,b) => rank(a) - rank(b)).slice(0, cards.length);
  };

  function queue(category: string, delay: number) {
    cancel();
    if (category === area.dataset.category) return;
    const request = version;
    timer = setTimeout(async () => {
      const entries = choose(category);
      if (!entries.length) return;
      await Promise.all(entries.map(async link => {
        const img = new Image();
        img.src = link.dataset.previewSrc!;
        try { await img.decode(); } catch { /* The image fallback still leaves a named link. */ }
      }));
      if (request === version && !overview.inert) paint(category, entries, true);
    }, delay);
  }

  for (const category of categories) {
    category.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') queue(category.dataset.projectCategory!, 85);
    });
    category.addEventListener('focus', () => queue(category.dataset.projectCategory!, 0));
  }
  // Never change the destination under a pointer or focused thumbnail.
  area.addEventListener('pointerenter', cancel);
  area.addEventListener('focusin', cancel);
  return function resetPreviews() {
    cancel();
    arrival?.cancel();
    if (area.dataset.category !== 'all') paint('all', choose('all'), false);
  };
}
