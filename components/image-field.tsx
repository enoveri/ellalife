"use client";
import {useRef,useState} from "react";import {Camera,Trash2} from "lucide-react";
/** Picks an image, shrinks it in the browser and puts it in a hidden field as a data: URL. */
export function ImageField({name,current,max=1200,shape="wide",label="Choose photo",removeName,onPicked}:{name:string;current?:string|null;max?:number;shape?:"round"|"wide";label?:string;removeName?:string;onPicked?:()=>void}){
  const pick=useRef<HTMLInputElement>(null),[value,setValue]=useState(""),[preview,setPreview]=useState(current||""),[removed,setRemoved]=useState(false),[error,setError]=useState("");
  async function choose(file?:File){setError("");if(!file)return;if(!/^image\//.test(file.type)){setError("Choose an image file.");return}
    try{const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));const c=document.createElement("canvas");c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const g=c.getContext("2d")!;g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,0,0,c.width,c.height);
      let q=.86,url=c.toDataURL("image/jpeg",q);while(url.length>520000&&q>.5){q-=.08;url=c.toDataURL("image/jpeg",q)}
      setValue(url);setPreview(url);setRemoved(false);onPicked?.()}catch{setError("That image couldn't be read. Try a JPEG or PNG.")}}
  return <div className="flex items-center gap-4">
    <button type="button" onClick={()=>pick.current?.click()} className={"img-field "+(shape==="round"?"is-round":"")} aria-label={label}>{preview&&!removed?<img src={preview} alt="" referrerPolicy="no-referrer"/>:<Camera size={22}/>}</button>
    <div className="space-y-1.5"><button type="button" onClick={()=>pick.current?.click()} className="ui-btn-secondary !min-h-9 !px-3.5 !text-[13px]">{preview&&!removed?"Change":label}</button>
      {removeName&&preview&&!removed&&<button type="button" onClick={()=>{setRemoved(true);setValue("");onPicked?.()}} className="flex items-center gap-1 text-[12.5px] font-semibold text-[#9D4455]"><Trash2 size={14}/> Remove</button>}
      {error&&<p role="alert" className="text-[12.5px] text-[#9D4455]">{error}</p>}</div>
    <input ref={pick} type="file" accept="image/*" hidden onChange={e=>choose(e.target.files?.[0])}/>
    <input type="hidden" name={name} value={value}/>{removeName&&<input type="hidden" name={removeName} value={removed?"yes":""}/>}
  </div>}
