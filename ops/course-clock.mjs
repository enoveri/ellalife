export default {
 async scheduled(event,env,ctx){
 const r=await fetch("https://ellalife.org/api/cron/course-alerts",{headers:{Authorization:"Bearer "+env.COURSE_KEY},redirect:"error"});
 if(!r.ok) throw Error("Schedule returned "+r.status);
 const data=await r.json(); console.log({queued:data.queued,processed:data.processed});
 }
}
