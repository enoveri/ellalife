"use server";
import {requireAdmin} from "@/lib/auth/admin";
import {db,field,uuid} from "@/lib/programs";
import {parseImage,slugify} from "@/lib/site";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {randomBytes} from "node:crypto";
import {ABOUT,ABOUT_KEYS,aboutLimit} from "@/lib/about";

function refreshSite(slug?:string){revalidatePath("/");revalidatePath("/about");revalidatePath("/blog");if(slug)revalidatePath("/blog/"+slug);revalidatePath("/studio/website","layout");}

/** The "Meet Ella" introduction on the home page. */
export async function saveCoach(f:FormData){await requireAdmin();const s=db();
  const name=field(f,"coach_name",80)||"Ella",headline=field(f,"headline",160),bio=field(f,"bio",2000);
  const img=parseImage(f.get("photo"),600000);
  if(f.get("photo")&&!img)redirect("/studio/website?error=photo");
  await s`update ella.site_profile set coach_name=${name},headline=${headline},bio=${bio},updated_at=now() where id`;
  if(img)await s`update ella.site_profile set photo_mime=${img.mime},photo_data=${img.data},updated_at=now() where id`;
  else if(f.get("remove_photo")==="yes")await s`update ella.site_profile set photo_mime=null,photo_data=null,updated_at=now() where id`;
  refreshSite();redirect("/studio/website?saved=1");}

/** The About page, whose words are partly shared with the home page. Boxes left empty or unchanged keep the original wording. */
export async function saveAbout(f:FormData){await requireAdmin();const s=db();const about:Record<string,string>={};
  for(const k of ABOUT_KEYS){const v=String(f.get(k)||"").replace(/\r\n/g,"\n").trim().slice(0,aboutLimit(k));if(v&&v!==ABOUT[k])about[k]=v;}
  await s`update ella.site_profile set about=${JSON.stringify(about)}::jsonb,updated_at=now() where id`;
  const img=parseImage(f.get("story_photo"),600000);
  if(img)await s`update ella.site_profile set story_mime=${img.mime},story_data=${img.data},updated_at=now() where id`;
  else if(f.get("remove_story_photo")==="yes")await s`update ella.site_profile set story_mime=null,story_data=null,updated_at=now() where id`;
  refreshSite();redirect("/studio/website/about?"+(f.get("story_photo")&&!img?"error=photo":"saved=1"));}

/** Creates or updates a blog post; the button pressed decides whether it is published. */
export async function savePost(f:FormData){const u=await requireAdmin();const s=db();
  const id=f.get("id")?uuid(f.get("id")):null,intent=String(f.get("intent")||"draft");
  const title=field(f,"title",150),excerpt=field(f,"excerpt",300),body=String(f.get("body")||"").trim().slice(0,50000),category=field(f,"category",40);
  if(!title)redirect((id?"/studio/website/blog/"+id:"/studio/website/blog/new")+"?error=title");
  let slug=slugify(field(f,"slug",80)||title);
  for(let n=2;n<50;n++){const taken=await s`select 1 from ella.blog_posts where slug=${slug} and (${id}::uuid is null or id<>${id}::uuid)`;if(!taken.length)break;slug=slugify(title).slice(0,70)+"-"+n;}
  const img=parseImage(f.get("cover"),600000);
  if(f.get("cover")&&!img)redirect((id?"/studio/website/blog/"+id:"/studio/website/blog/new")+"?error=photo");
  const publish=intent==="publish"?true:intent==="unpublish"?false:null;
  let postId=id;
  if(id){const r=await s`update ella.blog_posts set title=${title},slug=${slug},excerpt=${excerpt},body=${body},category=${category},
      published_at=case when ${publish}::boolean is true then coalesce(published_at,now()) when ${publish}::boolean is false then null else published_at end,updated_at=now() where id=${id}::uuid returning id`;
    if(!r.length)redirect("/studio/website/blog");}
  else{const r=await s`insert into ella.blog_posts(title,slug,excerpt,body,category,author_id,published_at) values(${title},${slug},${excerpt},${body},${category},${u.id}::uuid,${publish?new Date():null}) returning id`;postId=String(r[0].id);}
  if(img)await s`update ella.blog_posts set cover_mime=${img.mime},cover_data=${img.data},updated_at=now() where id=${postId}::uuid`;
  else if(f.get("remove_cover")==="yes")await s`update ella.blog_posts set cover_mime=null,cover_data=null,updated_at=now() where id=${postId}::uuid`;
  refreshSite(slug);redirect("/studio/website/blog/"+postId+"?saved="+(intent==="publish"?"published":intent==="unpublish"?"unpublished":"draft"));}

export async function deletePost(f:FormData){await requireAdmin();const id=uuid(f.get("id"));
  const r=await db()`delete from ella.blog_posts where id=${id}::uuid returning slug`;refreshSite(r[0]?.slug);redirect("/studio/website/blog?deleted=1");}

/** Approve, hide, feature or delete a member story. */
export async function reviewStory(f:FormData){const u=await requireAdmin();const id=uuid(f.get("id")),a=String(f.get("action"));const s=db();
  if(a==="delete")await s`delete from ella.testimonials where id=${id}::uuid`;
  else if(a==="approve"||a==="hide")await s`update ella.testimonials set status=${a==="approve"?"Approved":"Hidden"},featured=case when ${a}='hide' then false else featured end,reviewed_at=now(),reviewed_by=${u.id}::uuid where id=${id}::uuid`;
  else if(a==="feature"||a==="unfeature")await s`update ella.testimonials set featured=${a==="feature"} where id=${id}::uuid and status='Approved'`;
  refreshSite();redirect("/studio/website/stories");}

/** A story Ella received elsewhere (WhatsApp, email, in person), shown straight away. */
export async function addStory(f:FormData){const u=await requireAdmin();
  const name=field(f,"name",60),context=field(f,"context",80),quote=field(f,"quote",600);
  if(!name||quote.length<10||f.get("permission")!=="yes")redirect("/studio/website/stories?error=invalid");
  await db()`insert into ella.testimonials(name,context,quote,status,consent_at,reviewed_at,reviewed_by) values(${name},${context},${quote},'Approved',now(),now(),${u.id}::uuid)`;
  refreshSite();redirect("/studio/website/stories?added=1");}

/** A link Ella can send so someone can share a story without an account. */
export async function createInvite(f:FormData){const u=await requireAdmin();
  const label=field(f,"label",60),single=f.get("kind")!=="group";
  const token=randomBytes(24).toString("base64url");
  const r=await db()`insert into ella.story_invites(token,label,single_use,expires_at,created_by) values(${token},${label},${single},now()+${single?"60 days":"30 days"}::interval,${u.id}::uuid) returning id`;
  revalidatePath("/studio/website/stories");redirect("/studio/website/stories?invite="+r[0].id+"#invite");}

export async function revokeInvite(f:FormData){await requireAdmin();const id=uuid(f.get("id"));
  await db()`update ella.story_invites set revoked_at=coalesce(revoked_at,now()) where id=${id}::uuid`;
  revalidatePath("/studio/website/stories");redirect("/studio/website/stories#links");}
