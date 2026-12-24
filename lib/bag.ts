"use client";
import {useMemo,useSyncExternalStore} from "react";
import type {Product} from "@/lib/products";
type Bag=Record<string,number>;const KEY="ella-pwa-bag-v1";const EMPTY="{}";
function snapshot(){try{return localStorage.getItem(KEY)||EMPTY}catch{return EMPTY}}
function subscribe(fn:()=>void){window.addEventListener("storage",fn);window.addEventListener("ella:bag",fn);return()=>{window.removeEventListener("storage",fn);window.removeEventListener("ella:bag",fn)}}
function parse(raw:string):Bag{try{const o=JSON.parse(raw);if(!o||typeof o!=="object"||Array.isArray(o))return {};return Object.fromEntries(Object.entries(o).filter(([k,v])=>/^[a-z0-9-]{1,80}$/.test(k)&&typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=99)) as Bag}catch{return {}}}
export function setQty(id:string,n:number){if(!Number.isFinite(n))return;const o=parse(snapshot());if(n<=0)delete o[id];else o[id]=Math.min(99,Math.floor(n));try{localStorage.setItem(KEY,JSON.stringify(o));window.dispatchEvent(new Event("ella:bag"))}catch{}}
export function add(id:string,n=1){setQty(id,(parse(snapshot())[id]||0)+n)}
export function clearBag(){try{localStorage.setItem(KEY,EMPTY);window.dispatchEvent(new Event("ella:bag"))}catch{}}
/** How many things are in the bag. */
export function useBagCount(){const raw=useSyncExternalStore(subscribe,snapshot,()=>EMPTY);return Object.values(parse(raw)).reduce((n,q)=>n+q,0)}
/** The bag matched with what is on sale now. "gone" are things that can no longer be bought. */
export function useBag(products:Product[]){const raw=useSyncExternalStore(subscribe,snapshot,()=>EMPTY);
  return useMemo(()=>{const bag=parse(raw),can=(p:Product)=>p.left!==0;const lines=products.filter(p=>bag[p.id]&&can(p)).map(p=>({...p,qty:p.left===null?bag[p.id]:Math.min(bag[p.id],p.left)}));
    return {lines,gone:Object.keys(bag).filter(id=>!products.some(p=>p.id===id&&can(p))),count:lines.reduce((s,p)=>s+p.qty,0),subtotal:lines.reduce((s,p)=>s+p.qty*p.price,0)}},[raw,products])}
