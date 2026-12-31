import {animate,root,setupReveals,setupImageErrors} from './motion';

root.dataset.enhanced='true';
setupImageErrors();
setupReveals();
const entries=[...document.querySelectorAll<HTMLElement>('.experience-entry')];
const filters=[...document.querySelectorAll<HTMLButtonElement>('[data-experience-filter]')];
const expand=document.querySelector<HTMLButtonElement>('.experience-expand')!;
const list=document.querySelector<HTMLElement>('#experience-list')!;
const status=document.querySelector<HTMLElement>('[data-experience-status]')!;
const limit=8;
let expanded=false;
let selected='All';
let transition:Animation|null=null;
function show(change=false) {
  transition?.cancel();
  const matches=entries.filter(entry=>selected==='All'||entry.dataset.experienceCategory!.split('|').includes(selected));
  const shown=selected==='All'&&!expanded?matches.slice(0,limit):matches;
  for(const entry of entries)entry.hidden=!shown.includes(entry);
  for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.experienceFilter===selected));
  expand.hidden=selected!=='All'||matches.length<=limit;
  expand.setAttribute('aria-expanded',String(expanded));
  expand.querySelector('span')!.textContent=expanded?'Show Less':'Show All Experience';
  status.textContent=`${shown.length} of ${matches.length} records shown.`;
  if(change)transition=animate(list,[{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],200);
}
filters.forEach(button=>button.addEventListener('click',()=>{
  if(selected===button.dataset.experienceFilter)return;
  selected=button.dataset.experienceFilter!;
  expanded=false;
  show(true);
}));
expand.addEventListener('click',event=>{
  expanded=!expanded;
  show();
  if(expanded){
    const next=entries[limit];
    animate(next,[{opacity:.42,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],205);
    if(event.detail===0)entries.slice(limit).find(entry=>entry.querySelector('a'))?.querySelector('a')?.focus({preventScroll:true});
  } else {
    expand.scrollIntoView({block:'nearest',behavior:'instant'});
  }
});
show();
