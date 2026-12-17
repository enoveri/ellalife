"use client";
import {useState} from "react";

export function CopyField({value,label}:{value:string;label:string}){
  const [copied,setCopied]=useState(false);
  return <div className="flex gap-2">
    <input readOnly value={value} aria-label={label} onFocus={e=>e.currentTarget.select()} className="min-w-0 flex-1 rounded-xl border border-[#E8BAB9] bg-white px-3 py-2 text-xs"/>
    <button type="button" className="shrink-0 rounded-xl border border-[#E8BAB9] px-3 py-2 text-sm font-medium text-[#9D4455]"
      onClick={()=>navigator.clipboard?.writeText(value).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);})}>{copied?"Copied":"Copy"}</button>
  </div>;
}
