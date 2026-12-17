const dep=require('./deps.cjs'),{chromium}=dep('playwright');
const fs=require('node:fs/promises'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US',reducedMotion:'reduce'});
 await context.route('**/*',r=>/google-analytics|googletagmanager|facebook.net|hubspot|hs-scripts|clarity.ms|justuno|adstub|doubleclick|hs-analytics|hsforms/.test(r.request().url())?r.abort():r.continue());
 const page=await context.newPage(); const network=[];page.on('response',r=>network.push({url:r.url(),status:r.status(),type:r.request().resourceType()}));
 await page.goto('https://www.sharpify.io/',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
 await page.screenshot({path:'screenshots/remote-desktop-initial.png'});
 const info=await page.evaluate(()=>({title:document.title,links:[...document.querySelectorAll('a[href]')].map(a=>({text:a.textContent.trim().slice(0,100),href:a.getAttribute('href')})),scripts:[...document.scripts].map(s=>({src:s.src,inline:s.src?'':s.textContent.slice(0,230)})),styles:[...document.querySelectorAll('h1,h2,.sf-header,header')].slice(0,16).map(el=>({tag:el.tagName,class:el.className,text:el.textContent.slice(0,140),font:getComputedStyle(el).font,padding:getComputedStyle(el).padding,color:getComputedStyle(el).color,rect:el.getBoundingClientRect().toJSON()}))}));
 await fs.writeFile('docs/inspection.json',JSON.stringify({info,network},null,2));
 console.log(JSON.stringify(info,null,2)); await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
