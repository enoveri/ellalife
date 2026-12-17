"use client";
import {useState} from "react";import {Share2,Check} from "lucide-react";
/** Opens the phone's share sheet, or copies the link on desktop. */
export function ShareButton({title}:{title:string}){const [done,setDone]=useState(false);
  return <button type="button" className="ui-chip !min-h-9 gap-1.5" onClick={async()=>{const url=location.href;try{if(navigator.share){await navigator.share({title,url});return}await navigator.clipboard.writeText(url);setDone(true);setTimeout(()=>setDone(false),2000)}catch{}}}>{done?<Check size={15}/>:<Share2 size={15}/>}{done?"Link copied":"Share"}</button>}
