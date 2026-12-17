/* Recover vendor fonts from the matching public vendor release; disable dead CSS URLs. */
const fs=require('node:fs/promises'),path=require('node:path');
(async()=>{process.chdir(path.resolve(__dirname,'..'));const manifest=JSON.parse(await fs.readFile('docs/capture-manifest.json','utf8'));const recovered=[];
 for(const name of ['fa-brands-400','fa-regular-400','fa-solid-900']){const url='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/webfonts/'+name+'.woff2';const r=await fetch(url);if(!r.ok)continue;const local='assets/vendor/'+name+'.woff2';await fs.mkdir('assets/vendor',{recursive:true});const bytes=Buffer.from(await r.arrayBuffer());await fs.writeFile(local,bytes);recovered.push({url,path:local,bytes:bytes.length});manifest.assets.push({url,path:local,kind:'recovered-vendor-font',status:200,size:bytes.length,type:'font/woff2'});
  for(const a of manifest.assets)if(new URL(a.url).pathname.endsWith('/'+name+'.woff2')){a.path=local;a.size=bytes.length;a.type='font/woff2';a.recoveredFrom=url}
 }
 const byURL=new Map(manifest.assets.filter(a=>a.size).map(a=>[a.url,'/'+a.path]));const changed=[];
 for(const a of manifest.assets.filter(a=>a.size&&/text\/css/.test(a.type))){let css=await fs.readFile(a.path,'utf8');const old=css;css=css.replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g,(m,q,v)=>{if(v.startsWith('data:')||v.startsWith('/assets/'))return m;let url;try{url=new URL(v,a.url).href.split('#')[0]}catch{return 'none'}const local=byURL.get(url);return local?'url("'+local+'")':'none'}).replace(/font-display\s*:\s*block/g,'font-display:swap');if(css!==old){await fs.writeFile(a.path,css);changed.push(a.path)}}
 await fs.writeFile('docs/capture-manifest.json',JSON.stringify(manifest,null,2));await fs.writeFile('docs/resource-repairs.json',JSON.stringify({recovered,cssFilesChanged:[...new Set(changed)]},null,2));console.log('Recovered',recovered.length,'vendor fonts; fixed',changed.length,'CSS files');
})().catch(e=>{console.error(e);process.exit(1)});
