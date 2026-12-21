export default {
 async scheduled(event,env){
 for(const host of ["ellalife.org","ella-pwa.vercel.app"]){
 try{
 const r=await fetch("https://"+host+"/api/cron/course-alerts",{headers:{Authorization:"Bearer "+env.COURSE_KEY},redirect:"manual"});
 console.log("Course endpoint",host,r.status);
 if(!r.ok) continue;
 const data=await r.json();
 if(typeof data.queued==="number")return;
 }catch(e){console.log("Course request failed",host,e.name)}
 }
 throw Error("No successful course check");
 }
}
