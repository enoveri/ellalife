import {getAccountEntry} from "@/lib/auth/entry";import {redirect} from "next/navigation";export const dynamic="force-dynamic";
/** "My space": the member's dashboard (or Studio, or onboarding). The installed app starts here; signed-out visitors opening the app see the home page instead of a sign-in form. */
export default async function Account({searchParams}:{searchParams:Promise<{source?:string}>}){const e=await getAccountEntry();if(e)redirect(e.nextPath);redirect((await searchParams).source==="pwa"?"/":"/auth");}
