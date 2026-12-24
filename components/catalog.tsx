"use client";import {useMemo,useState} from "react";import {Search,X,PackageOpen} from "lucide-react";import type {Product} from "@/lib/products";import {ProductCard} from "@/components/product-card";
export function Catalog({products}:{products:Product[]}){const [query,Q]=useState(""),[cat,C]=useState("All");const cats=["All",...new Set(products.map(p=>p.category))];const filtered=useMemo(()=>products.filter(p=>(cat==="All"||p.category===cat)&&(p.name+" "+p.category+" "+p.description).toLowerCase().includes(query.trim().toLowerCase())),[query,cat,products]);
return <>
  <div className="shop-tools">
    <label className="shop-search"><Search size={18} className="text-[#A08A85]"/><input aria-label="Search products" type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="Search the collection" className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none"/>{query&&<button className="grid size-8 place-items-center rounded-full bg-[rgba(69,44,41,.08)]" aria-label="Clear search" onClick={()=>Q("")}><X size={15}/></button>}</label>
    <div className="shop-chips" data-no-ptr>{cats.map(c=><button key={c} onClick={()=>C(c)} aria-pressed={cat===c} className="ui-chip">{c}</button>)}</div>
  </div>
  <p role="status" className="px-1 pb-3 text-[13px] text-[#A08A85]">{filtered.length} {filtered.length===1?"piece":"pieces"}</p>
  <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-5">{filtered.map(p=><ProductCard key={p.id} p={p}/>)}</div>
  {!filtered.length&&<div className="flex flex-col items-center gap-3 p-12 text-center"><span className="ui-icon !size-14 !rounded-2xl"><PackageOpen size={24}/></span><p className="text-[15px]">Nothing matches that just yet.</p><button onClick={()=>{Q("");C("All")}} className="ui-link">Clear filters</button></div>}
</>}
