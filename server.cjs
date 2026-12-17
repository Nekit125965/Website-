/* Local static server: no dependencies, no proxy, no submission endpoint. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const ROOT=__dirname,PORT=Number(process.env.PORT||4173);
const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'docs/capture-manifest.json'),'utf8'));
const types=new Map(manifest.assets.filter(a=>a.size).map(a=>['/'+a.path,a.type]));
const ext={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.cjs':'application/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.avif':'image/avif','.woff2':'font/woff2','.woff':'font/woff','.mp4':'video/mp4','.ico':'image/x-icon'};
const csp="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'self'";
const compressed=new Map();const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end('Demo only. No data accepted.');}
 let url;try{url=new URL(req.url,'http://localhost');}catch{res.writeHead(400);return res.end()}
 if(url.pathname==='/'){res.writeHead(302,{Location:'/improved/'});return res.end()}
 if(url.pathname==='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('User-agent: *\nDisallow: /\n')}
 let decoded;try{decoded=decodeURIComponent(url.pathname)}catch{res.writeHead(400);return res.end()}
 if(!/^\/(original|improved|assets)\//.test(decoded)){res.writeHead(404);return res.end('Not found')}
 let file=path.resolve(ROOT,'.'+decoded);if(!file.startsWith(ROOT+path.sep)){res.writeHead(403);return res.end()}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory()){if(!url.pathname.endsWith('/')){res.writeHead(302,{Location:url.pathname+'/'+url.search});return res.end()}file=path.join(file,'index.html')}
 if(!fs.existsSync(file)){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});return res.end('<title>Page not found</title><h1>Page not found</h1><a href="/improved/">Return to Sharpify</a>')}
 const size=fs.statSync(file).size,ctype=types.get(decoded)||ext[path.extname(file)]||(/\.js\.download$/.test(file)?'application/javascript':'application/octet-stream');
 const headers={'Content-Type':ctype,'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Cache-Control':decoded.startsWith('/assets/')&&!/\/assets\/(?:local-|improved\.)/.test(decoded)?'public, max-age=86400':'no-cache','Accept-Ranges':'bytes'};
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');if(range){const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),size-1):size-1;if(start>=size){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end()}res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});return fs.createReadStream(file,{start,end}).pipe(res)}
 if(/text\/|javascript|json|svg/.test(ctype)&&size>1024&&/gzip/.test(req.headers['accept-encoding']||'')){const mtime=fs.statSync(file).mtimeMs;let item=compressed.get(file);if(!item||item.mtime!==mtime){item={mtime,bytes:zlib.gzipSync(fs.readFileSync(file))};compressed.set(file,item)}res.writeHead(200,{...headers,'Content-Encoding':'gzip','Vary':'Accept-Encoding','Content-Length':item.bytes.length});return res.end(req.method==='HEAD'?undefined:item.bytes)}
 res.writeHead(200,{...headers,'Content-Length':size});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
});
server.listen(PORT,'127.0.0.1',()=>console.log(`Sharpify local: http://localhost:${PORT}/improved/\nOriginal copy: http://localhost:${PORT}/original/`));
process.on('SIGINT',()=>server.close());
