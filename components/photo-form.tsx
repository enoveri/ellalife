"use client";
import {useEffect,useRef,useState} from "react";import {ImageField} from "@/components/image-field";
/** Profile photo picker that saves as soon as a photo is chosen or removed. */
export function PhotoForm({action,current,hasOwn}:{action:(f:FormData)=>Promise<void>;current:string|null;hasOwn:boolean}){
  const form=useRef<HTMLFormElement>(null),[go,setGo]=useState(0);
  useEffect(()=>{if(go)form.current?.requestSubmit()},[go]);
  return <form ref={form} action={action} className="ui-card space-y-3 p-4" aria-busy={go>0}>
    <h2 className="font-display text-[20px]">Profile photo</h2>
    <ImageField name="photo" current={current} max={320} shape="round" label="Add a photo" removeName={hasOwn?"remove_photo":undefined} onPicked={()=>setGo(n=>n+1)}/>
    <p className="text-[12.5px] text-[#A08A85]">{go?"Saving…":hasOwn?"Shown on your My space tab.":current?"You're using your Google photo. Add your own to replace it.":"Without a photo, your initial is shown."}</p>
  </form>}
