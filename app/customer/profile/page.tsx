import {member,db} from "@/lib/programs";import {redirect} from "next/navigation";import {ProfileDemographics} from "@/components/demographic-fields";import {saveProfile,savePhoto} from "./actions";import {PhotoForm} from "@/components/photo-form";import {letterAvatar,photoUrl} from "@/lib/site";import {CalendarFeed} from "@/components/calendar-feed";import {CheckCircle2,Mail} from "lucide-react";export const dynamic="force-dynamic";
const label="block text-[13px] font-semibold text-[#785c58]",field="ui-input mt-1.5";
export default async function Profile({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){const u=await member();const p=(await db()`select display_name,phone,city,country_code,gender,community_email_notifications,onboarding_completed_at from ella.profiles where user_id=${u.id}::uuid`)[0];if(!p?.onboarding_completed_at)redirect("/onboarding");const params=await searchParams;const name=String(p.display_name||u.name||"");const [photo,own]=await Promise.all([photoUrl(u),db()`select 1 from ella.profile_photos where user_id=${u.id}::uuid`]);const av=letterAvatar(name||u.email);
return <section className="mx-auto max-w-xl space-y-5 px-4 py-5 md:px-8">
  <header className="profile-card"><span className="dash-avatar overflow-hidden" style={photo?undefined:{background:av.color}}>{photo?<img src={photo} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:av.initial}</span><span className="min-w-0"><p className="ui-eyebrow">My profile</p><h1 className="truncate font-display text-[30px] leading-tight">{name||"Ella member"}</h1><p className="truncate text-[14px] text-[#785c58]">{u.email}</p></span></header>
  {params.saved&&<p role="status" className="ui-card-tint flex items-center gap-2 p-3 text-[14px] font-medium text-[#833646]"><CheckCircle2 size={18}/> {params.saved==="photo"?"Photo updated.":"Profile saved."}</p>}
  {params.error&&<p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">{params.error==="photo"?"That photo couldn't be saved. Try a different image.":"Please check your details and try again."}</p>}
  <PhotoForm action={savePhoto} current={photo} hasOwn={own.length>0}/>
  <form action={saveProfile} className="space-y-5">
    <div className="ui-card space-y-4 p-4"><h2 className="font-display text-[20px]">Personal details</h2>
      <label className={label}>Preferred name<input name="name" defaultValue={p.display_name} required maxLength={100} className={field}/></label>
      <label className={label}>Phone number<input type="tel" name="phone" defaultValue={p.phone||""} required className={field}/></label>
      <ProfileDemographics initialCountry={p.country_code||""} initialGender={p.gender||""}/>
      <label className={label}>City <span className="font-normal text-[#A08A85]">(optional)</span><input name="city" defaultValue={p.city||""} className={field}/></label>
      <p className="text-[12.5px] text-[#A08A85]">Your country and gender are never shown in community chats.</p>
    </div>
    <label className="ui-card flex cursor-pointer items-start gap-3 p-4"><span className="ui-icon"><Mail size={19}/></span><span className="flex-1"><strong className="block text-[15px] font-semibold">Email updates</strong><small className="block text-[13px] text-[#785c58]">Relevant program and community news by email.</small></span><input type="checkbox" name="email_updates" defaultChecked={!!p.community_email_notifications} className="ui-switch mt-1"/></label>
    <button className="ui-btn w-full">Save profile</button>
  </form>
  <CalendarFeed userId={String(u.id)} admin={false}/>
</section>}
