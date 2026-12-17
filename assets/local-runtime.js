/* Shared offline interaction adapter. No external API or analytics. */
(() => {
 'use strict';
 const mount=(window.SHARPIFY_BASE_PATH||'').replace(/\/$/,'');
 const version=location.pathname.slice(mount.length).startsWith('/original/')?'original':'improved';
 const base=mount+'/'+version;
 const assetRoot=mount+'/assets';
 // In-memory read adapter for the public careers calendar. No actual booking API.
 window.localDemoFetch=async url=>({ok:true,status:200,json:async()=>{if(String(url).endsWith('/sessions'))return [1,2,3].map((n)=>{const date=new Date();date.setDate(date.getDate()+n);return {id:'demo-'+n,roles:['sales','cs','assistant','social','ai','other'],ymd:date.toISOString().slice(0,10),hm:n===2?'15:00':'14:00',min:30,left:4}});return {ok:false,demo:true}}});
 const isLV=()=>/^lv/.test(document.documentElement.lang)||new URLSearchParams(location.search).get('lang')==='lv';
 const localize=(url)=>{try{const u=new URL(url,location.href);if(/^(www\.)?sharpify\.io$/.test(u.hostname))return base+u.pathname+u.search+u.hash;if(u.origin===location.origin){const route=mount&&u.pathname.startsWith(mount+'/')?u.pathname.slice(mount.length):u.pathname;return (/^\/(original|improved|assets)\//.test(route)?mount:base)+route+u.search+u.hash}return url}catch{return url}};
 // Capture all native submissions before original listeners. No contact data persisted.
 document.addEventListener('submit',event=>{
  if(event.target.closest('#growth-lab'))return;
  event.preventDefault();event.stopImmediatePropagation();const form=event.target;
  if(!form.reportValidity())return;
  if(form.id==='flow'&&!form.querySelector('.time.on')){const err=form.querySelector('#err');if(err)err.textContent=isLV()?'Izvēlies demo laiku.':'Choose a demo time.';return;}
  let status=form.querySelector('.local-form-result');if(!status){status=document.createElement('p');status.className='local-form-result';status.setAttribute('role','status');form.append(status)}
  status.textContent=isLV()?'Demo pieteikums sagatavots. Dati nav nosūtīti un netiek saglabāti.':'Demo request prepared. Your details were not sent or stored.';
  status.tabIndex=-1;status.focus();
 },true);
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');
  if(h&&h.startsWith('/')&&!h.startsWith('//'))a.href=localize(h);
 },true);
 window.localAsset=(url)=>{const u=new URL(url,location.href);return assetRoot+'/'+u.hostname+u.pathname};
 const ready=()=>{
  document.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(h&&!h.startsWith('#'))a.setAttribute('href',localize(h))});
  document.querySelectorAll('form').forEach(f=>{f.action='#';f.method='get';f.querySelectorAll('input:not([type="hidden"]),select,textarea').forEach((el,i)=>{if(!el.getAttribute('aria-label')&&!el.labels?.length)el.setAttribute('aria-label',el.placeholder||el.name||'Field '+(i+1))})});
  if(document.getElementById('flow')){const notice=document.createElement('p');notice.className='local-demo-notice';notice.setAttribute('role','note');notice.textContent=isLV()?'LOKĀLS DEMO · Laiki ir izdomāti. Rezervācijas netiek veiktas.':'LOCAL DEMO · Times are sample data. No appointments are made.';document.querySelector('main')?.prepend(notice);['name','email','phone','commit'].forEach(id=>{const input=document.getElementById(id);if(input)input.required=true})}
  document.querySelectorAll('img').forEach(i=>{if(!i.hasAttribute('alt'))i.alt='';i.decoding='async'});
  // Recover saved Elementor stretched widths for every responsive viewport.
  function stretch(){document.querySelectorAll('.elementor-section-stretched').forEach(el=>{el.style.width='100%';el.style.left='0px'})}stretch();window.addEventListener('resize',stretch,{passive:true});
  // Public testimonial previews stay local; hosted players are not embedded.
  if(typeof window.openVid==='function')window.openVid=(platform,id)=>{const frame=document.getElementById('lbFrame');if(!frame)return;const preview=platform==='yt'?assetRoot+'/i.ytimg.com/vi/'+encodeURIComponent(id)+'/hqdefault.jpg':assetRoot+'/unavailable.svg';frame.innerHTML='<div class="local-testimonial"><img src="'+preview+'" alt="'+(isLV()?'Klienta atsauksmes priekšskatījums':'Client testimonial preview')+'"><p>'+(isLV()?'Lokāls priekšskatījums. Ārējais video atskaņotājs ir atvienots.':'Local preview. The external video player is disconnected.')+'</p></div>';document.getElementById('lightbox')?.classList.add('open')};
  // Offline booking: same CTA path, local demo form.
  document.querySelectorAll('#sharpify-booking,[data-booking-embed]').forEach(el=>{el.innerHTML='<div class="local-booking"><span>SHARPIFY · DEMO</span><h3>'+(isLV()?'Tavs nākamais izaugsmes solis':'Your next step to growth')+'</h3><p>'+(isLV()?'Izvēlies piemērotāko risinājumu. Nekādi dati netiek nosūtīti.':'Build your plan. This local demo never sends your details.')+'</p><button type="button" class="local-plan">'+(isLV()?'Saņemt plānu':'Get the plan')+' ↗</button></div>'});
  document.querySelectorAll('.local-plan').forEach(b=>b.onclick=()=>{if(window.openSharpifyPopup)window.openSharpifyPopup();else if(window.openReviewsPopup)window.openReviewsPopup();else document.querySelector('form')?.scrollIntoView({behavior:'smooth'})});
  // Ensure original saved counters work even when their obsolete WP bundles are absent.
  const counters=document.querySelectorAll('[data-counter] .count,.elementor-counter-number');
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){const el=e.target;const n=el.dataset.toValue||el.dataset.counter; if(n)el.textContent=n;observer.unobserve(el)}}));counters.forEach(el=>observer.observe(el));
  // Saved mobile navigation: keyboard closing, focus return and hidden-state semantics.
  const nav=document.getElementById('mobNav'),burger=document.getElementById('mobBurger');
  if(nav&&burger){burger.setAttribute('aria-controls','mobNav');let wasOpen=false;const syncNav=()=>{const open=nav.classList.contains('open');burger.setAttribute('aria-expanded',String(open));nav.setAttribute('aria-hidden',String(!open));nav.inert=!open;if(open&&!wasOpen)nav.querySelector('button,a')?.focus();if(!open&&wasOpen)burger.focus();wasOpen=open};new MutationObserver(syncNav).observe(nav,{attributes:true,attributeFilter:['class']});syncNav();document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');burger.classList.remove('open');document.documentElement.style.overflow=''}})}
  // Modal semantics and focus management for the original popup.
  const overlays=[...document.querySelectorAll('#sharpify-popup-overlay,#rpOverlay,.popup-overlay')];
  let returnFocus=null;const modalObserver=new MutationObserver(records=>records.forEach(({target})=>{const open=target.classList.contains('active')||target.classList.contains('open');target.setAttribute('aria-hidden',String(!open));if(open){returnFocus=document.activeElement;const panel=target.querySelector('.sharpify-popup,.rp-popup,.popup')||target;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',isLV()?'Saņemt plānu':'Get your plan');setTimeout(()=>target.querySelector('input:not([type=hidden]),button')?.focus(),50)}else if(returnFocus?.isConnected){returnFocus.focus();returnFocus=null}}));
  overlays.forEach(el=>{el.setAttribute('aria-hidden','true');modalObserver.observe(el,{attributes:true,attributeFilter:['class']});});
  document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const el=overlays.find(el=>el.classList.contains('active')||el.classList.contains('open'));if(!el)return;const all=[...el.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[tabindex="0"]')].filter(el=>el.getClientRects().length);if(!all.length)return;const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
