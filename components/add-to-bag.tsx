"use client";import {useState} from "react";import Link from "next/link";import {Minus,Plus,Check,ShoppingBag} from "lucide-react";import {add} from "@/lib/bag";import {money} from "@/lib/products";
/** Sticky purchase bar on product pages, sitting just above the tab bar. */
export function AddToBag({id,price,left=null}:{id:string;price?:number;left?:number|null}){const [qty,setQty]=useState(1),[added,setAdded]=useState(false);
  if(left===0)return <div className="buy-bar"><button className="ui-btn flex-1" disabled>Sold out</button></div>;
  return <div className="buy-bar">
    <div className="buy-qty"><button aria-label="Decrease quantity" onClick={()=>setQty(q=>Math.max(1,q-1))}><Minus size={16}/></button><span className="tabular-nums">{qty}</span><button aria-label="Increase quantity" onClick={()=>setQty(q=>Math.min(left??99,99,q+1))}><Plus size={16}/></button></div>
    {added
      ?<Link href="/bag" className="ui-btn flex-1"><Check size={18}/> In your bag · View</Link>
      :<button className="ui-btn flex-1" onClick={()=>{add(id,qty);setAdded(true);try{navigator.vibrate?.(10)}catch{}}}><ShoppingBag size={18}/> Add{price?" · "+money(price*qty):" to bag"}</button>}
  </div>}
