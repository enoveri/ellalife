import {auth} from "@/lib/auth/server";export default auth.protect;export const config={matcher:["/customer/:path*","/studio/:path*","/chats/:path*","/notifications"]};
