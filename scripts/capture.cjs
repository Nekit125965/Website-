/* Public, read-only capture. Never submits forms or crawls authenticated apps. */
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('./deps.cjs')('playwright');
const ROOT=path.resolve(__dirname,'..'),ORIGIN='https://www.sharpify.io';
const blocked=/google-analytics|googletagmanager|facebook\.net|hubspot|hs-scripts|hs-analytics|hsforms|hscollected|clarity\.ms|justone|justuno|adstub|doubleclick|sentry|analytics\.js|pixels\.js|collectedforms|web-interactives|20683330|ju_.*\.js|v96t7eqsat|utm-persist|sf-src\.js|\/api\/book|\/loader\.js|\/v2\.js|\/js(?:\(\d\))?$/i;
function abs(s,base){try{const u=new URL(s.replaceAll('&amp;','&'),base);u.hash='';return /^https?:/.test(u.protocol)?u.href:null}catch{return null}}
function fileFor(url){const u=new URL(url);let p=decodeURIComponent(u.pathname).split('/').filter(Boolean).map(s=>s.replace(/[<>:"\\|?*]/g,'_')).join('/');if(!p)p='index';if(u.search)p+='__'+crypto.createHash('sha1').update(u.search).digest('hex').slice(0,10);return 'assets/'+u.hostname+'/'+p}
async function write(p,data){await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,data)}
async function fetchResource(url){for(let i=0;i<2;i++){try{const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(25000)});return {status:r.status,type:r.headers.get('content-type')||'',bytes:Buffer.from(await r.arrayBuffer()),url:r.url}}catch(e){if(i) return {status:0,error:e.message}}}}
(async()=>{
 process.chdir(ROOT);const browser=await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({javaScriptEnabled:false});const parser=await context.newPage();await parser.goto('about:blank');
 const sitemap=await fs.readFile('docs/sitemap-source.xml','utf8');const todo=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);for(const p of ['/privacy/','/resursi/','/thankyou/','/paldies/','/careers/thanks/','/resources/unlocked/'])todo.push(ORIGIN+p);
 const pages=[],seenPages=new Set(),assets=new Map(),failures=[],excluded=[];
 function addAsset(value,base,kind='asset'){const u=abs(value,base);if(!u||blocked.test(u)||u===ORIGIN+'/')return;if(!assets.has(u))assets.set(u,{url:u,path:fileFor(u),kind})}
 while(todo.length){
  const url=todo.shift(),u=new URL(url);u.search='';u.hash='';const canonical=u.href;if(seenPages.has(canonical))continue;seenPages.add(canonical);
  const response=await fetchResource(canonical);if(response.status!==200||!response.type.includes('text/html')){failures.push({url:canonical,status:response.status,kind:'page'});continue}
  const html=response.bytes.toString('utf8');const rel=u.pathname.replace(/^\//,'').replace(/\/$/,'');const sourcePath='docs/source/'+(rel?rel+'/':'')+'index.html';await write(sourcePath,html);
  const info=await parser.evaluate(({html,base})=>{const d=new DOMParser().parseFromString(html,'text/html');const absolute=x=>{try{return new URL(x,base).href}catch{return ''}};
   const refs=[];d.querySelectorAll('img,source,video,audio,script[src],link[rel="stylesheet"],link[rel*="icon"],object').forEach(el=>{for(const a of ['src','href','poster','data-src','data-lazy-src','data']){const v=el.getAttribute(a);if(v)refs.push({value:v,kind:el.tagName.toLowerCase()})}for(const a of ['srcset','data-srcset']){const v=el.getAttribute(a);if(v)for(const p of v.split(','))refs.push({value:p.trim().split(/\s+/)[0],kind:'image'})}});
   const css=[...d.querySelectorAll('style,[style]')].map(e=>e.tagName==='STYLE'?e.textContent:e.getAttribute('style')).join('\n');
   const links=[...d.querySelectorAll('a[href],link[rel="alternate"][hreflang]')].filter(a=>!a.closest('[style*="display:none"],[style*="display: none"]')).map(a=>absolute(a.getAttribute('href')));
   return {title:d.title,refs,css,links};
  },{html,base:canonical});
  for(const ref of info.refs)addAsset(ref.value,canonical,ref.kind);
  for(const m of info.css.matchAll(/url\(\s*['"]?([^'"\)]+)['"]?\s*\)/g))addAsset(m[1],canonical,'css-resource');
  // Public animation JSON referenced inside Elementor settings.
  for(const m of html.replaceAll('\\/','/').replaceAll('&quot;','"').matchAll(/https?:\/\/[^\s"<>]+?\.(?:json|lottie)(?:\?[^\s"<>]*)?/g))addAsset(m[0],canonical,'animation');
  for(const href of info.links){try{const v=new URL(href);if(['sharpify.io','www.sharpify.io'].includes(v.hostname)&&! /\.(?:png|webp|jpe?g|svg|pdf|zip|mp4|css|js)$/i.test(v.pathname)&&!/^\/(?:wp-|api|feed|cdn-cgi|search)/.test(v.pathname)){v.hostname='www.sharpify.io';v.search='';v.hash='';if(!seenPages.has(v.href))todo.push(v.href)}}catch{}}
  pages.push({url:canonical,route:u.pathname,source:sourcePath,title:info.title});console.log('Page',pages.length,u.pathname,'assets',assets.size);
  if(pages.length>150)throw new Error('Unexpected public crawl size; review scope');
 }
 // Include resources actually observed by Chrome Network and Sources.
 const inspected=JSON.parse(await fs.readFile('docs/inspection.json','utf8'));
 for(const r of inspected.network)if(r.status===200&&['font','stylesheet','image','script'].includes(r.type)&& !/app\.sharpify|wistia|justone/.test(r.url))addAsset(r.url,ORIGIN,r.type);
 let completed=0;
 while([...assets.values()].some(a=>!a.done)){
  const batch=[...assets.values()].filter(a=>!a.done).slice(0,12);await Promise.all(batch.map(async a=>{a.done=true;const r=await fetchResource(a.url);a.status=r.status;a.type=r.type||'';if(r.status!==200||(/text\/html/.test(r.type)&&a.kind!=='object')){failures.push({url:a.url,status:r.status,kind:a.kind});if(new URL(a.url).pathname.startsWith('/lv/'))a.fallback=ORIGIN+'/'+new URL(a.url).pathname.split('/').pop();return}a.size=r.bytes.length;
   if(/text\/css/.test(r.type)||a.url.match(/\.css(?:\?|$)/)){
    a.css=r.bytes.toString('utf8');for(const m of a.css.matchAll(/url\(\s*['"]?([^'"\)]+)['"]?\s*\)/g))addAsset(m[1],a.url,'css-resource');for(const m of a.css.matchAll(/@import\s+['"]([^'"]+)['"]/g))addAsset(m[1],a.url,'stylesheet');
   }
   await write(a.path,r.bytes);completed++;if(completed%50===0)console.log('Assets saved',completed,'of',assets.size);
  }));
 }
 // Rebase CSS imports and fonts to the local asset store.
 for(const a of assets.values())if(a.css){let css=a.css.replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g,(m,q,v)=>{const item=assets.get(abs(v,a.url));return item?.size?'url("/'+item.path+'")':m});css=css.replace(/@import\s+(['"])([^'"]+)\1/g,(m,q,v)=>{const item=assets.get(abs(v,a.url));return item?.size?'@import "/'+item.path+'"':m});await write(a.path,css);delete a.css}
 for(const a of assets.values())if(a.fallback){const match=assets.get(a.fallback);if(match?.size){a.path=match.path;a.size=match.size;a.type=match.type;a.recoveredFrom=a.fallback}}
 await write('docs/capture-manifest.json',JSON.stringify({capturedAt:new Date().toISOString(),origin:ORIGIN,pages,assets:[...assets.values()],failures,excluded},null,2));
 console.log('Finished',pages.length,'pages',completed,'assets',failures.length,'unavailable');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
module.exports={blocked};
