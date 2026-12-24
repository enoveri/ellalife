import {cache} from "react";import Image from "next/image";import {notFound} from "next/navigation";import {Truck,Smartphone,ShieldCheck} from "lucide-react";import {money} from "@/lib/products";import {listProducts} from "@/lib/shop";import {AddToBag} from "@/components/add-to-bag";import {ProductCard} from "@/components/product-card";
export const dynamic="force-dynamic";
const all=cache(listProducts);
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const {id}=await params,products=await all();const p=products.find(x=>x.id===id);if(!p)notFound();return {title:p.name,description:p.description.slice(0,150)||`${p.name}, ${money(p.price)}. ${p.category} from the Ella collection.`,alternates:{canonical:"/shop/"+id},robots:{index:true,follow:true}}}
export default async function Product({params}:{params:Promise<{id:string}>}){const {id}=await params,products=await all();const p=products.find(x=>x.id===id);if(!p)notFound();const related=[...products.filter(x=>x.id!==id&&x.category===p.category),...products.filter(x=>x.id!==id&&x.category!==p.category)].slice(0,4);
return <div className="ui-page mx-auto max-w-6xl space-y-6 px-4 pt-3 md:px-8">
  <div className="grid gap-6 md:grid-cols-2 md:gap-10">
    <div className="product-hero">{p.image&&<Image src={p.image} alt={p.name} fill priority sizes="(max-width:767px) 100vw, 50vw" className="object-contain p-6"/>}</div>
    <div className="space-y-5 md:py-6">
      <div className="space-y-2"><p className="ui-eyebrow">{p.category}</p><h1 className="font-display text-[32px] leading-[1.08] md:text-5xl">{p.name}</h1><p className="text-[22px] font-semibold tabular-nums">{money(p.price)}</p></div>
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#785c58]">{p.description||"A thoughtfully selected piece for your everyday life, chosen to make your spaces and routines feel a little more intentional."}</p>
      {p.left!==null&&p.left<=5&&<p className="text-[14px] font-semibold text-[#9D4455]">{p.left?`Only ${p.left} left`:"Sold out for now"}</p>}
      <AddToBag id={p.id} price={p.price} left={p.left}/>
      <div className="ui-list">
        <div className="ui-row"><span className="ui-icon"><Smartphone size={19}/></span><span className="text-[14px]"><strong className="block font-semibold">Pay the way that suits you</strong><span className="text-[#785c58]">Cash on delivery, or Mobile Money when offered at checkout.</span></span></div>
        <div className="ui-row"><span className="ui-icon"><Truck size={19}/></span><span className="text-[14px]"><strong className="block font-semibold">Delivery arranged with you</strong><span className="text-[#785c58]">We confirm the delivery details after you order.</span></span></div>
        <div className="ui-row"><span className="ui-icon"><ShieldCheck size={19}/></span><span className="text-[14px]"><strong className="block font-semibold">Checked before it ships</strong><span className="text-[#785c58]">Specifications and colours are confirmed with you; styling props may not be included.</span></span></div>
      </div>
    </div>
  </div>
  {related.length>0&&<section className="space-y-3"><h2 className="font-display text-[26px]">You may also love</h2><div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4">{related.map(x=><ProductCard key={x.id} p={x}/>)}</div></section>}
</div>}
