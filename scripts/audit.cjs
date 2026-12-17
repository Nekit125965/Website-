const fs=require('node:fs');const m=JSON.parse(fs.readFileSync('docs/capture-manifest.json'));
console.log('Pages',m.pages.length,'Bytes',m.assets.reduce((a,x)=>a+(x.size||0),0));
console.log('Missing',JSON.stringify(m.failures.slice(0,55),null,2));
for(const p of m.pages){const s=fs.readFileSync(p.source,'utf8');const refs=[...s.matchAll(/(?:href|action)=["']([^"']+)["']/g)].map(x=>x[1]).filter(x=>x.startsWith('/')&&!x.match(/\.(png|webp|jpg|css|js|svg)|^\/plog/));console.log(p.route,[...new Set(refs)].join(' '))}
