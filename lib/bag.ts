"use client";
import {useSyncExternalStore} from "react";
import {products} from "@/lib/products";
type Bag=Record<string,number>;const KEY="ella-pwa-bag-v1";const EMPTY="{}";const allowed=new Set(products.map(p=>p.id));
function snapshot(){try{return localStorage.getItem(KEY)||EMPTY}catch{return EMPTY}}
function subscribe(fn:()=>void){window.addEventListener("storage",fn);window.addEventListener("ella:bag",fn);return()=>{window.removeEventListener("storage",fn);window.removeEventListener("ella:bag",fn)}}
function parse(raw:string):Bag{try{const o=JSON.parse(raw);if(!o||typeof o!=="object"||Array.isArray(o))return {};return Object.fromEntries(Object.entries(o).filter(([k,v])=>allowed.has(k)&&typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=99)) as Bag}catch{return {}}}
export function setQty(id:string,n:number){if(!allowed.has(id)||!Number.isFinite(n))return;const o=parse(snapshot());if(n<=0)delete o[id];else o[id]=Math.min(99,Math.floor(n));try{localStorage.setItem(KEY,JSON.stringify(o));window.dispatchEvent(new Event("ella:bag"))}catch{}}
export function add(id:string,n=1){setQty(id,(parse(snapshot())[id]||0)+n)}
export function useBag(){const raw=useSyncExternalStore(subscribe,snapshot,()=>EMPTY);const bag=parse(raw);const lines=products.filter(p=>bag[p.id]).map(p=>({...p,qty:bag[p.id]}));return {lines,count:lines.reduce((s,p)=>s+p.qty,0),subtotal:lines.reduce((s,p)=>s+p.qty*p.price,0)}}
export function clearBag(){try{localStorage.setItem(KEY,EMPTY);window.dispatchEvent(new Event("ella:bag"))}catch{}}
