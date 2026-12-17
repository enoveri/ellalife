import {permanentRedirect} from "next/navigation";
/** The old "Ella edit" placeholder; articles now live at /blog. */
export default function Page(){permanentRedirect("/blog");}
