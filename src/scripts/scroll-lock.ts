// Reserve a scrollbar track only when one existed before a modal opened.
// Overlay-scrollbar browsers and full-screen photos get the entire width.
const owners = new Set<HTMLDialogElement>();
let overflow = '';
let gutter = '';

export function lockPage(owner:HTMLDialogElement) {
  const root = document.documentElement;
  if (!owners.size) {
    overflow = root.style.overflow;
    gutter = root.style.scrollbarGutter;
    if (innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
  }
  owners.add(owner);
}

export function unlockPage(owner:HTMLDialogElement) {
  if (!owners.delete(owner) || owners.size) return;
  const root = document.documentElement;
  root.style.overflow = overflow;
  root.style.scrollbarGutter = gutter;
}
