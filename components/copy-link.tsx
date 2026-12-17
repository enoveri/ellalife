"use client";
import {useState} from "react";import {Copy,Check,Share2} from "lucide-react";
/** Copy a link, send it on WhatsApp, or open the phone's share sheet. */
export function CopyLink({url,message}:{url:string;message:string}){const [done,setDone]=useState(false);
  const text=message+" "+url;
  return <div className="space-y-2">
    <div className="flex items-center gap-2 rounded-[14px] border border-[rgba(69,44,41,.14)] bg-white px-3 py-2.5"><span className="min-w-0 flex-1 truncate font-mono text-[13px] text-[#785c58]">{url}</span></div>
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className="ui-btn-secondary !min-h-11 gap-1.5 !text-[14px]" onClick={async()=>{try{await navigator.clipboard.writeText(url);setDone(true);setTimeout(()=>setDone(false),2000)}catch{}}}>{done?<Check size={16}/>:<Copy size={16}/>}{done?"Copied":"Copy link"}</button>
      <a className="ui-btn !min-h-11 gap-1.5 !text-[14px]" href={"https://wa.me/?text="+encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/> WhatsApp</a>
    </div>
    <button type="button" className="ui-link !text-[13px]" onClick={async()=>{try{if(navigator.share)await navigator.share({text:message,url});else{await navigator.clipboard.writeText(text);setDone(true);setTimeout(()=>setDone(false),2000)}}catch{}}}><Share2 size={14}/> Share another way</button>
  </div>}
function WhatsAppIcon(){return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>}
