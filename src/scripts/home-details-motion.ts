import { animate, mode } from './motion';

let caption: Animation | null;
export function showPlace(from: HTMLElement, to: HTMLElement, direction: number) {
  caption?.cancel();
  from.setAttribute('aria-hidden','true');
  to.setAttribute('aria-hidden','false');
  if (mode() === 'full') {
    caption = animate(to.querySelector('figcaption')!,[
      { opacity:.35,transform:`translateX(${direction*8}px)` },
      { opacity:1,transform:'none' }
    ],210);
  }
}
