import {readFile,writeFile} from 'node:fs/promises';
const shell='components/shell.tsx';
let s=await readFile(shell,'utf8');
const marker='if(path==="/auth"||path.startsWith("/auth/"))return';
if(!s.includes(marker)){
const needle='return <><a href="#ella-main"';
if(!s.includes(needle))throw Error('Shell layout insertion point missing');
s=s.replace(needle,marker+' <main id="ella-main" className="min-h-[100dvh] !pb-0">{children}</main>;'+needle);
s=s.replace('href==="/"?path==="/":path.startsWith(href)','href==="/"?path==="/":href==="/account"?path.startsWith("/account")||path.startsWith("/customer"):path.startsWith(href)');
await writeFile(shell,s);
}
const pwa='components/pwa.tsx';let p=await readFile(pwa,'utf8');
if(!p.includes('const path=usePathname()')){
p=p.replace('"use client";','"use client";import {usePathname} from "next/navigation";');
p=p.replace('export function Pwa(){','export function Pwa(){const path=usePathname();');
p=p.replace('if(!show||!event)return null;','if(!show||!event||path==="/auth"||path.startsWith("/auth/")||path==="/account"||path.startsWith("/studio"))return null;');
await writeFile(pwa,p);
}
const auth='app/auth/page.tsx';let a=await readFile(auth,'utf8');
a=a.replace('mx-auto max-w-md space-y-5 px-5 py-10','mx-auto max-w-md space-y-5 px-5 py-7 sm:py-12');
const logo=/<img\b[^>]*src="\/brand\/ella-logo\.svg"[^>]*\/>/g;let count=0;
a=a.replace(logo,m=>++count===1?m.replace('className="ella-brand-mark"','className="ella-brand-mark block mb-3"'):'');
if(count===0)throw Error('Authentication logo missing');
await writeFile(auth,a);
console.log('Authentication layout: one logo, no storefront navigation, no install banner.');
