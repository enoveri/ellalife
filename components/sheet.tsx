"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {X} from "lucide-react";

/** Native-style bottom sheet: slides up, swipe down (or tap outside / Esc) to dismiss. */
export function Sheet({open,onClose,title,children}:{open:boolean;onClose:()=>void;title:string;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null),drag=useRef<{y:number;t:number}|null>(null),[closing,setClosing]=useState(false);
  useEffect(()=>{
    const d=ref.current;if(!d)return;
    if(open&&!d.open){setClosing(false);d.style.transform="";d.showModal();}
    if(!open&&d.open)d.close();
    if(!open)return;
    const old=document.body.style.overflow;document.body.style.overflow="hidden";
    return()=>{document.body.style.overflow=old};
  },[open]);
  const dismiss=()=>{if(closing)return;setClosing(true);setTimeout(()=>{setClosing(false);onClose();},200);};
  const down=(e:React.PointerEvent)=>{if((e.target as HTMLElement).closest("button"))return;drag.current={y:e.clientY,t:Date.now()};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);};
  const move=(e:React.PointerEvent)=>{const d=ref.current;if(!drag.current||!d)return;const dy=Math.max(0,e.clientY-drag.current.y);d.style.transition="none";d.style.transform=`translateY(${dy}px)`;};
  const up=(e:React.PointerEvent)=>{const d=ref.current,s=drag.current;drag.current=null;if(!d||!s)return;const dy=Math.max(0,e.clientY-s.y),v=dy/Math.max(1,Date.now()-s.t);d.style.transition="";if(dy>110||v>.6){dismiss();}else d.style.transform="";};
  return <dialog ref={ref} aria-label={title} data-closing={closing||undefined}
    onCancel={e=>{e.preventDefault();dismiss()}}
    onClick={e=>{if(e.target===e.currentTarget)dismiss()}}
    className="ella-sheet">
    <div className="ella-sheet-grip" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <span className="ella-sheet-handle" aria-hidden/>
      <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-1">
        <h2 className="font-display text-[22px]">{title}</h2>
        <button type="button" onClick={dismiss} aria-label="Close" className="grid size-9 place-items-center rounded-full bg-[rgba(69,44,41,.07)] text-[#785c58]"><X size={18} strokeWidth={2.2}/></button>
      </header>
    </div>
    <div className="ella-sheet-body">{children}</div>
  </dialog>;
}
