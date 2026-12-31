import { animate, mode, root, setupImageErrors, setupReveals } from './motion';

root.dataset.enhanced = 'true';
setupImageErrors();
setupReveals();
if (mode() === 'full') {
  document.querySelectorAll('[data-not-found-arrive]').forEach((row,i) =>
    animate(row, [{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],
      420, 'cubic-bezier(.2,.7,.25,1)', Math.min(i * 40,160)));
}
