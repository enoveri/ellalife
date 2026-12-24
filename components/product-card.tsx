import Image from "next/image";import Link from "next/link";import {money,type Product} from "@/lib/products";
export function ProductCard({p}:{p:Product}){return <Link href={"/shop/"+p.id} className="product-card pressable group">
  <div className="product-card-media">{p.image&&<Image src={p.image} alt={p.name} fill sizes="(max-width:767px) 50vw, 25vw" className={"object-contain p-3 transition-transform duration-500 group-hover:scale-[1.03]"+(p.left===0?" opacity-50":"")}/>}{p.left===0&&<span className="product-sold">Sold out</span>}</div>
  <div className="space-y-0.5 px-1 pt-2.5"><p className="text-[10.5px] font-semibold uppercase tracking-[.12em] text-[#9D4455]">{p.category}</p><h3 className="line-clamp-2 text-[14px] font-medium leading-snug">{p.name}</h3><p className="text-[14px] font-semibold tabular-nums">{money(p.price)}</p></div>
</Link>}
