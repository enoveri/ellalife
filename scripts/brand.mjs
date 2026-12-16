import {readFile,writeFile} from 'node:fs/promises';
const mark='<img src="/brand/ella-logo.svg" alt="Ella Life" width="112" height="58" className="ella-brand-mark" />';
const light='<img src="/brand/ella-logo-light.svg" alt="Ella Life" width="112" height="58" className="ella-brand-mark" />';
const files=['components/shell.tsx','app/studio/page.tsx','app/page.tsx','app/auth/page.tsx','app/install/page.tsx','components/sheet.tsx'];
let count=0;
for(const file of files){let h=await readFile(file,'utf8'),before=h;
 h=h.replace(/ella\s*<span\b[^>]*>\s*\.\s*<\/span>/gi,file==='app/studio/page.tsx'?light:mark)
 .replace(/(?<=>)\s*ella\.\s*(?=<)/gi,file==='app/studio/page.tsx'?light:mark)
 .replace(/(?<=>)\s*ella\.\s*(?=<span\b)/gi,file==='app/studio/page.tsx'?light:mark);
 if(file==='components/shell.tsx'&&h===before){
   h=h.replace(/(<Link\b[^>]*href="\/"[^>]*(?:wordmark|font-display|logo)[^>]*>)[\s\S]*?(<\/Link>)/i,'$1'+mark+'$2');
 }
 if(file==='app/studio/page.tsx'&&h===before){h=h.replace(/(<(?:p|div|Link)\b[^>]*className="[^"]*(?:font-display|wordmark)[^"]*"[^>]*>)\s*ella\.?/i,'$1'+light);}
 if(file==='app/auth/page.tsx'&&h===before){h=h.replace(/(<section\b[^>]*>)/,'$1'+mark);}
 if(file==='app/install/page.tsx'&&h===before){h=h.replace(/(<section\b[^>]*>)/,'$1'+mark);}
 if(h!==before){await writeFile(file,h);count++;console.log('Brand wordmark updated in '+file);}
 if(file==='components/shell.tsx'&&h===before)throw Error('Header logo replacement not found');
}
let css=await readFile('app/globals.css','utf8');if(!css.includes('/* Ella approved mark */'))await writeFile('app/globals.css',css+'\n/* Ella approved mark */\n.ella-brand-mark{display:inline-block;width:104px;height:54px;max-width:100%;object-fit:contain;vertical-align:middle;flex-shrink:0}.ella-topbar .ella-brand-mark{width:84px;height:44px}.ella-menu-sheet .ella-brand-mark{width:102px;height:53px}@media(max-width:380px){.ella-topbar .ella-brand-mark{width:76px;height:40px}}\n');
let layout=await readFile('app/layout.tsx','utf8');layout=layout.replace(/icons:\{icon:"\/icons\/icon-192\.png",apple:"\/icons\/icon-192\.png"\}/,'metadataBase:new URL("https://ellalife.org"),icons:{icon:[{url:"/icons/favicon-32.png?v=2",sizes:"32x32",type:"image/png"},{url:"/icons/brand-192.png",sizes:"192x192",type:"image/png"}],apple:"/icons/apple-touch-icon.png"}');await writeFile('app/layout.tsx',layout);
let manifest=await readFile('app/manifest.ts','utf8');manifest=manifest.replaceAll('/icons/icon-192.png','/icons/brand-192.png').replaceAll('/icons/icon-512.png','/icons/brand-512.png').replaceAll('/icons/maskable-512.png','/icons/brand-maskable-512.png');await writeFile('app/manifest.ts',manifest);
let sw=await readFile('public/sw.js','utf8');sw=sw.replace(/ella-shell-v\d+/,'ella-shell-v3-brand').replaceAll('/icons/icon-192.png','/icons/brand-192.png').replaceAll('/icons/icon-512.png','/icons/brand-512.png');await writeFile('public/sw.js',sw);
let off=await readFile('public/offline.html','utf8');off=off.replace(/<p style="font:44px Georgia">ella\.<\/p>/,'<img src="/icons/brand-192.png" alt="Ella Life" width="96" height="96">');await writeFile('public/offline.html',off);
console.log('Brand surfaces updated: '+count+' source files; metadata and cache version refreshed.');