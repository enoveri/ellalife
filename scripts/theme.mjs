import {readFile,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
// Keep legacy utility names for compatibility with all current screens.
// Olive is now the accessible dusty-rose primary; ivory is warm petal cream.
const palette={'#f8f1e7':'#FFF2EC','#b96a4e':'#B56A72','#c98e8a':'#E8BAB9','#687750':'#9D4455','#3e2f26':'#452C29','#dbc9b9':'#E6C6C0','#eadfd3':'#F4DDD7','#69584c':'#76504C','#e1e5d5':'#F6DAD5','#efd7d2':'#F2D2D0','#fffcf7':'#FFF9F6','#e7d6c9':'#EBD2CB'};
let changed=0;
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const p=join(dir,entry.name);if(entry.isDirectory()){await walk(p);continue}if(!/\.(tsx?|css|html|mjs)$/.test(p))continue;const before=await readFile(p,'utf8');let after=before.replace(/#[0-9a-f]{6}\b/gi,m=>palette[m.toLowerCase()]||m).replace(/rgba\(\s*248\s*,\s*241\s*,\s*231\s*,/g,'rgba(255,242,236,');if(after!==before){await writeFile(p,after);changed++}}}
for(const dir of ['app','components','public'])await walk(dir);
const icons='scripts/icons.mjs';let icon=await readFile(icons,'utf8');icon=icon.replace(/#[0-9a-f]{6}\b/gi,m=>palette[m.toLowerCase()]||m);await writeFile(icons,icon);
const cssPath='app/globals.css';const css=await readFile(cssPath,'utf8');
const extra='/* ELLA ROSE THEME */\n:root{color-scheme:light;--ella-cream:#FFF2EC;--ella-blush:#F6DAD5;--ella-rose:#9D4455;--ella-deep:#452C29;--ella-paper:#FFF9F6}body{background:var(--ella-cream);color:var(--ella-deep);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}h1.font-display,h2.font-display{letter-spacing:-.035em;font-weight:400}h1.font-display{color:inherit}input,select,textarea{accent-color:var(--ella-rose)}::selection{background:#E8BAB9;color:#452C29}.ella-topbar,.ella-bottom-nav{background:rgba(255,242,236,.97)}.ella-nav-item.active{background:#F6DAD5;color:#9D4455}.ella-icon-tile{background:#F6DAD5;color:#9D4455}.ella-nav-item svg,.ella-icon-tile svg{stroke-width:1.75}.ella-topbar,.ella-bottom-nav{border-color:#E6C6C0}.ella-menu-sheet{background:#FFF9F6}button:focus-visible,a:focus-visible{outline-color:#9D4455}';
if(!css.includes('/* ELLA ROSE THEME */'))await writeFile(cssPath,css+'\n'+extra+'\n');
console.log('Ella rose theme applied to '+changed+' source files; existing navigation and component structures preserved.');
