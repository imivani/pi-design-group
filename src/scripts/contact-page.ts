import { animate, mode, root, setupImageErrors, setupReveals } from './motion';

type ContactImage = { id:string; label:string; src:string; alt:string; caption:string; href:string; kind:string; project:string };
const choices = JSON.parse(document.querySelector('#inquiry-media-data')!.textContent!) as ContactImage[];
const form = document.querySelector<HTMLFormElement>('#inquiry-form')!;
const fields = document.querySelector<HTMLElement>('#inquiry-fields')!;
const image = document.querySelector<HTMLImageElement>('#inquiry-photo')!;
const caption = document.querySelector<HTMLElement>('#inquiry-photo-caption')!;
const photoLink = document.querySelector<HTMLAnchorElement>('#inquiry-photo-link')!;
const typeControl = document.querySelector<HTMLSelectElement>('#inquiry-type')!;
const status = document.querySelector<HTMLElement>('#inquiry-image-status')!;
const prepared = document.querySelector<HTMLElement>('#inquiry-prepared')!;
const feedback = document.querySelector<HTMLElement>('#inquiry-feedback')!;
const emailLink = document.querySelector<HTMLAnchorElement>('#inquiry-email-link')!;
const copyText = document.querySelector<HTMLTextAreaElement>('#inquiry-copy-text')!;
const submit = form.querySelector<HTMLButtonElement>('.inquiry-submit')!;
const submitLabel = document.querySelector<HTMLElement>('#inquiry-submit-label')!;
const error = document.querySelector<HTMLElement>('#inquiry-error')!;
const sent = document.querySelector<HTMLElement>('#inquiry-sent')!;
const direct = form.dataset.delivery === 'direct' && !location.hostname.endsWith('.github.io');
const copyButton = document.querySelector<HTMLButtonElement>('#inquiry-copy')!;
const optional = form.querySelector('details')!;
const animations = new Set<Animation>();
const cache = new Map<string,Promise<void>>();
let displayed = choices[0].project, request = 0;

const track = (animation:Animation|null) => {
  if (!animation) return;
  animations.add(animation);
  void animation.finished.finally(()=>animations.delete(animation)).catch(()=>{});
};
const settle = () => {
  animations.forEach(animation=>animation.cancel());animations.clear();
  document.querySelectorAll('.inquiry-outgoing').forEach(element=>element.remove());
};
const preview = async (id:string) => {
  const ticket=++request;
  const choice=choices.find(item=>item.id===id);if(!choice)return;
  if(choice.project===displayed && (image.naturalWidth || !image.complete)){status.textContent='';return;}
  try {
    if(!cache.has(choice.src)){
      const decoded=new Image();decoded.src=choice.src;
      cache.set(choice.src,decoded.decode().catch(error=>{cache.delete(choice.src);throw error;}));
    }
    await cache.get(choice.src);
    if(ticket!==request)return;
    settle();
    const old=mode()==='off'?null:image.cloneNode() as HTMLImageElement;
    if(old){old.removeAttribute('id');old.alt='';old.className='inquiry-outgoing';old.setAttribute('aria-hidden','true');old.style.zIndex='1';image.parentElement!.append(old);}
    image.src=choice.src;image.alt=choice.alt;image.dataset.kind=choice.kind;displayed=choice.project;
    image.parentElement!.classList.remove('media-unavailable');image.style.removeProperty('opacity');
    photoLink.dataset.projectCard=choice.project;
    caption.textContent=choice.caption;photoLink.href=choice.href;status.textContent='';
    if(mode()==='full')track(animate(image,[{transform:'scale(1.018)'},{transform:'scale(1)'}],310));
    track(animate(caption,[{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],205));
    if(old){const fade=animate(old,[{opacity:1},{opacity:0}],220);track(fade);if(fade)void fade.finished.finally(()=>old.remove()).catch(()=>{});else old.remove();}
  } catch {if(ticket===request)status.textContent='The preview is unavailable. You can still contact Peter.';}
};

root.dataset.enhanced='true';
const params = new URL(location.href).searchParams;
const preset = choices.find(choice=>choice.id===params.get('type'));
// On an inquiry from a project, carry its photo and caption across. Only
// existing portfolio records can supply content, never arbitrary URL values.
if (preset && params.has('project')) {
  const source = [...document.querySelectorAll<HTMLAnchorElement>('[data-catalogue-project]')]
    .find(link => link.dataset.catalogueProject === params.get('project') && link.dataset.previewCategory === preset.id);
  if (source) {
    const data = source.dataset;
    preset.project = data.catalogueProject!;
    preset.kind = data.previewKind!;
    preset.src = data.previewSrc!.replace(/-800\.webp$/, '-1280.webp');
    preset.alt = data.previewAlt!;
    preset.href = source.href;
    const context = preset.kind === 'drawing' ? 'Landscape drawing' :
      preset.kind === 'rendering' ? data.previewCredit : data.previewPlace?.split(',')[0];
    preset.caption = [source.querySelector('span')?.textContent,context].filter(Boolean).join(' · ');
  }
}
if (preset && !typeControl.value) typeControl.value = preset.label;
const updatePhoto = () => void preview(typeControl.selectedOptions[0]?.dataset.inquiryType || choices[0].id);
updatePhoto();
typeControl.addEventListener('change', updatePhoto);
optional.addEventListener('toggle', () => {
  if (optional.open) track(animate(optional.querySelector('div')!, [
    { opacity:.45,transform:'translateY(-4px)' },{ opacity:1,transform:'none' }
  ],190));
});

function revealDraft(message:string) {
  prepared.hidden=false;
  feedback.textContent=message;
  track(animate(prepared,[{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],185));
  prepared.scrollIntoView({block:'nearest',behavior:mode()==='full'?'smooth':'auto'});
}
function compose() {
  if (!form.reportValidity()) return null;
  const data = new FormData(form);
  const value = (key:string) => String(data.get(key)||'').trim();
  for (const name of ['name','email','projectType','location','message']) {
    if (value(name)) continue;
    const input = form.elements.namedItem(name) as HTMLInputElement;
    input.setCustomValidity('Please enter a value.');
    input.reportValidity();
    return null;
  }
  const subject = `Landscape inquiry · ${value('projectType')} in ${value('location')}`;
  const draft = [
    'Hello Peter,', '', value('message'), '',
    [value('projectType'),value('location')].join(' · '),
    [value('stage'),value('timeline')].filter(Boolean).join(' · '),
    '', value('name'),value('organization'),value('email')
  ].filter((line,i) => !!line || [1,3,6].includes(i)).join('\n');
  emailLink.href = 'mailto:peter@pidesigngroup.ca?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(draft);
  copyText.value=draft;
  copyText.hidden=true;
  error.hidden=true;
  prepared.hidden=true;
  return {draft,data,value};
}
function sending(on:boolean) {
  submit.disabled = on;
  fields.setAttribute('aria-busy',String(on));
  for(const input of form.querySelectorAll<HTMLInputElement>('input,textarea,select,#inquiry-copy'))input.disabled=on;
  submit.dataset.sending=String(on);
  submitLabel.textContent=on?'Sending…':direct?'Send Inquiry':'Open Email Draft';
}
function showSent(value:(name:string)=>string) {
  document.querySelector('#inquiry-sent-name')!.textContent=value('name').split(/\s+/)[0];
  document.querySelector('#inquiry-sent-email')!.textContent=value('email');
  document.querySelector('#inquiry-sent-type')!.textContent=value('projectType');
  document.querySelector('#inquiry-sent-location')!.textContent=value('location');
  fields.hidden=true;
  sent.hidden=false;
  document.querySelector<HTMLElement>('#inquiry-sent-title')!.focus({preventScroll:true});
  sent.scrollIntoView({block:'nearest',behavior:mode()==='full'?'smooth':'auto'});
  track(animate(sent,[{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'none'}],230));
  if(mode()==='full') track(animate(sent.querySelector('.inquiry-sent-mark path')!,[{strokeDashoffset:1},{strokeDashoffset:0}],280));
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  const message = compose();
  if(!message || message.value('website'))return;
  if(!direct){
    // This branch makes no web requests. The user sends from their own mail app.
    revealDraft('Draft prepared. Send it in your email app. If it didn’t open, copy the message and email peter@pidesigngroup.ca.');
    emailLink.click();
    return;
  }
  sending(true);
  let response:Response|undefined;
  let accepted=false;
  const controller=new AbortController();
  const timeout=window.setTimeout(()=>controller.abort(),15000);
  try {
    response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.fromEntries(message.data)),signal:controller.signal});
    accepted=response.ok && (await response.json()).ok===true;
  } catch { /* Keep the composed message available if delivery is uncertain. */ }
  finally { clearTimeout(timeout);sending(false); }
  if(accepted){showSent(message.value);return;}
  if(response?.status===400){
    error.textContent='Check your email address and the required details, then try again.';
    error.hidden=false;
    return;
  }
  const unavailable=response && [404,405,503].includes(response.status);
  revealDraft(unavailable?'Direct delivery is unavailable. Open your email app or copy the message to email Peter.':
    'We couldn’t confirm delivery. Your message is still here if you want to email Peter directly.');
});
document.querySelector('#inquiry-again')!.addEventListener('click',()=>{
  form.reset();
  optional.open=false;
  sent.hidden=true;
  fields.hidden=false;
  prepared.hidden=true;
  updatePhoto();
  form.querySelector<HTMLInputElement>('[name=name]')!.focus();
});
copyButton.addEventListener('click',async()=>{
  const message=compose();
  if(!message)return;
  try {
    await navigator.clipboard.writeText(message.draft);
    revealDraft('Message copied. Paste it into an email to peter@pidesigngroup.ca.');
  } catch {
    copyText.hidden=false;
    revealDraft('Copy the text below and email it to peter@pidesigngroup.ca.');
    copyText.focus();copyText.select();
  }
});
form.addEventListener('input', event=>{
  (event.target as HTMLInputElement).setCustomValidity?.('');
  prepared.hidden=true;error.hidden=true;
  copyText.value='';emailLink.href='mailto:peter@pidesigngroup.ca';
});
setupImageErrors();
setupReveals();
document.addEventListener('pi:motion',settle);
window.addEventListener('pagehide',()=>{++request;settle();});
window.addEventListener('pageshow',updatePhoto);
