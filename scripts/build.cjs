const fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('./deps.cjs')('playwright');
const ROOT=path.resolve(__dirname,'..');
(async()=>{
 process.chdir(ROOT);const manifest=JSON.parse(await fs.readFile('docs/capture-manifest.json','utf8'));
 const browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto('about:blank');
 const resources=Object.fromEntries(manifest.assets.filter(a=>a.size).map(a=>[a.url,'/'+a.path]));const routes=manifest.pages.map(p=>p.route);const audit=[];
 for(const version of ['original','improved'])for(const p of manifest.pages){
  const raw=await fs.readFile(p.source,'utf8');
  const result=await page.evaluate(({raw,version,base,resources,routes})=>{
   const d=new DOMParser().parseFromString(raw,'text/html'),prefix='/'+version,removed=[];
   const ban=/google-analytics|googletagmanager|facebook\.net|hubspot|hs-scripts|hs-analytics|hsforms|clarity\.ms|justone|justuno|adstub|sexcams|doubleclick|sentry|analytics\.js|pixels\.js|collectedforms|web-interactives|20683330|ju_.*\.js|v96t7eqsat|utm-persist|sf-src\.js|\/api\/book|\/loader\.js|\/v2\.js|\/js(?:\(\d\))?$/i;
   const abs=v=>{try{const u=new URL(v,base);u.hash='';return u.href}catch{return ''}};
   const asset=v=>resources[abs(v)];
   const localLink=v=>{try{const u=new URL(v,base);if(/^(www\.)?sharpify\.io$/.test(u.hostname))return prefix+u.pathname+u.search+u.hash}catch{}return v};
   const css=s=>s.replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g,(m,q,v)=>asset(v)?'url("'+asset(v)+'")':v.startsWith('data:')?m:'none');
   d.querySelectorAll('base,noscript,meta[http-equiv="refresh"],link[rel="preconnect"],link[rel="dns-prefetch"],link[rel="prefetch"],link[rel="preload"][as="script"]').forEach(el=>el.remove());
   d.querySelectorAll('script').forEach(el=>{const src=el.getAttribute('src');let txt=el.textContent;
    if(base.endsWith('/careers/book/'))txt=txt.replace(/\bfetch\s*\(/g,'window.localDemoFetch(');
    if(version==='improved'&&txt.includes('const sliders = document.querySelectorAll'))txt=txt.replace('if(!paused && !pressed){','if(!paused && !pressed && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && viewport.getBoundingClientRect().bottom > 0 && viewport.getBoundingClientRect().top < innerHeight){');
    let reason='';
    if(src&&(ban.test(abs(src))||/banner\.js/.test(src)||!asset(src)))reason='tracking, external service, or unavailable';
    if(!src&&(/gtag\s*\(|fbq\s*\(|_hsq|ju4_|clarity\.ms|SharpifyBooking|fetch\s*\(|XMLHttpRequest|sendBeacon|sf-auto-lang|speculationrules|location\.replace\(/.test(txt+' '+el.id+' '+el.type)))reason='tracking, remote request, auto-route, or prefetch';
    if(src&&/frontend\.min(?:\(1\))?\.js|elements-handlers|webpack|frontend-modules|handler(?:\(1\))?\.js|\/frontend\.js|main\.min\.js|wp-emoji-release/.test(src))reason='obsolete WordPress runtime (missing upstream dynamic chunks)';
    if(reason){removed.push({src:src||el.id||'inline',reason,preview:txt.slice(0,100)});el.remove();return}
    if(src){el.src=asset(src);el.removeAttribute('integrity');el.removeAttribute('crossorigin')}
    else if(!/json/.test(el.type))el.textContent=txt.replace(/(["'`])((?:https?:\/\/|\/|\.\/)[^"'`<>\s]+?\.(?:png|webp|jpe?g|svg|avif|gif|woff2?|mp4|json)(?:\?[^"'`<>\s]*)?)\1/g,(m,q,v)=>asset(v)?q+asset(v)+q:m).replace(/(["'`])(https?:\/\/[^"'`\s<>]+)\1/g,(m,q,v)=>asset(v)?q+asset(v)+q:m).replaceAll('https://flagcdn.com/w20/','/assets/flagcdn.com/w20/').replaceAll('https://i.ytimg.com/vi/','/assets/i.ytimg.com/vi/').replaceAll("RVI='/resources/img/v3/'","RVI='/assets/www.sharpify.io/resources/img/v3/'").replace(/href=(["'])\/(?!\/)/g,'href=$1'+prefix+'/');
   });
   d.querySelectorAll('link[href]').forEach(el=>{const value=el.getAttribute('href');if(/stylesheet|icon|preload/.test(el.rel)){if(asset(value)){el.href=asset(value);el.removeAttribute('integrity');el.removeAttribute('crossorigin')}else el.remove()}else if(el.rel==='canonical'||el.rel==='alternate')el.href=localLink(value)});
   d.querySelectorAll('style,[style]').forEach(el=>{if(el.tagName==='STYLE')el.textContent=css(el.textContent);else el.setAttribute('style',css(el.getAttribute('style')))});
   d.querySelectorAll('img,source,video,audio,object').forEach(el=>{
    for(const a of ['src','poster','data-src','data-lazy-src','data']){const v=el.getAttribute(a);if(!v||v.startsWith('data:'))continue;if(asset(v))el.setAttribute(a,asset(v));else{el.removeAttribute(a);if(a==='src'&&el.tagName==='IMG')el.src='/assets/unavailable.svg'}}
    for(const a of ['srcset','data-srcset']){const v=el.getAttribute(a);if(!v)continue;const local=v.split(',').map(p=>{const [u,...descriptor]=p.trim().split(/\s+/);return asset(u)?asset(u)+' '+descriptor.join(' '):null}).filter(Boolean).join(',');if(local)el.setAttribute(a,local);else el.removeAttribute(a)}
   });
   // Remove hidden unrelated links injected into the archived upstream HTML.
   d.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(ban.test(h)||/adstub|sexcams|casino|\/judi|\/ratu/.test(h)){a.remove();return}if(h&&!h.startsWith('#'))a.setAttribute('href',localLink(h));if(/^https?:|^\/\//.test(a.getAttribute('href'))){a.rel='noopener noreferrer';a.target='_blank'}});
   d.querySelectorAll('iframe').forEach(el=>{if((el.getAttribute('src')||'').includes('epk4bn8q5h')){const video=d.createElement('video');video.src='/assets/video/sharpify-intro.mp4';video.poster='/assets/video/sharpify-intro-poster.jpg';video.controls=true;video.muted=true;video.setAttribute('playsinline','');video.preload='none';video.setAttribute('aria-label','Sharpify introduction — local video');video.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000';el.replaceWith(video);return}const replacement=d.createElement('div');replacement.className='local-media';replacement.innerHTML='<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="30" stroke="currentColor"/><path d="m27 21 17 11-17 11V21Z" fill="currentColor"/></svg><span>Sharpify</span><small>Local preview · External player disconnected</small>';el.replaceWith(replacement)});
   d.querySelectorAll('form').forEach(el=>{el.action='#';el.removeAttribute('data-netlify');el.removeAttribute('netlify');el.removeAttribute('onsubmit');el.method='get';el.querySelectorAll('input[type="hidden"]').forEach(i=>i.remove())});
   // Keep saved heading and grid geometry responsive without obsolete Elementor.
   d.querySelectorAll('.elementor-section-stretched').forEach(el=>{el.style.width='100%';el.style.left='0px'});
   d.querySelectorAll('.elementor-invisible').forEach(el=>el.classList.remove('elementor-invisible'));
   const noindex=d.createElement('meta');noindex.name='robots';noindex.content='noindex, nofollow';d.head.append(noindex);
   const baseStyle=d.createElement('link');baseStyle.rel='stylesheet';baseStyle.href='/assets/local-base.css';d.head.append(baseStyle);
   const runtime=d.createElement('script');runtime.src='/assets/local-runtime.js';d.head.prepend(runtime);
   d.documentElement.dataset.version=version;d.documentElement.dataset.route=new URL(base).pathname;
   if(version==='improved'){
    d.querySelectorAll('img').forEach(img=>{if(!img.closest('header,#heroto'))img.loading='lazy';img.decoding='async'});
    const seen=new Set();d.querySelectorAll('link[rel=stylesheet]').forEach(el=>{if(seen.has(el.href))el.remove();else seen.add(el.href)});
    const early=d.createElement('script');early.textContent='try{document.documentElement.dataset.theme=localStorage.getItem("sharpify_theme")||"dark"}catch(e){document.documentElement.dataset.theme="dark"}';d.head.prepend(early);
    const style=d.createElement('link');style.rel='stylesheet';style.href='/assets/improved.css';d.head.append(style);
    const script=d.createElement('script');script.src='/assets/improved.js';script.defer=true;d.head.append(script);
   }
   return {html:'<!DOCTYPE html>\n'+d.documentElement.outerHTML,removed};
  },{raw,version,base:p.url,resources,routes});
  const target=version+p.route+(p.route.endsWith('/')?'index.html':'/index.html');await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,result.html);if(version==='original')audit.push({route:p.route,removed:result.removed});
 }
 await fs.writeFile('docs/sanitization-report.json',JSON.stringify(audit,null,2));await browser.close();console.log('Built',manifest.pages.length,'pages × 2 versions');
})().catch(e=>{console.error(e);process.exit(1)});
