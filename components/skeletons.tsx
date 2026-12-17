/** Placeholder screens shown while a page loads, shaped like the real layouts. */
export function PageSkeleton({hero=false}:{hero?:boolean}){
  return <div role="status" aria-label="Loading" className="mx-auto max-w-3xl space-y-4 px-4 pt-5">
    {hero?<div className="skeleton h-44 !rounded-[22px]"/>:null}
    <div className="space-y-2.5"><div className="skeleton h-3 w-24"/><div className="skeleton h-8 w-3/4"/><div className="skeleton h-4 w-1/2"/></div>
    <div className="grid grid-cols-3 gap-2"><div className="skeleton h-20 !rounded-[18px]"/><div className="skeleton h-20 !rounded-[18px]"/><div className="skeleton h-20 !rounded-[18px]"/></div>
    <div className="ui-card space-y-3 p-4"><div className="skeleton h-5 w-40"/><div className="skeleton h-4 w-full"/><div className="skeleton h-4 w-5/6"/><div className="skeleton h-11 w-36 !rounded-[14px]"/></div>
    <div className="ui-card space-y-3 p-4"><div className="flex items-center gap-3"><div className="skeleton size-10 !rounded-xl"/><div className="flex-1 space-y-2"><div className="skeleton h-4 w-1/2"/><div className="skeleton h-3 w-1/3"/></div></div><div className="flex items-center gap-3"><div className="skeleton size-10 !rounded-xl"/><div className="flex-1 space-y-2"><div className="skeleton h-4 w-2/3"/><div className="skeleton h-3 w-1/4"/></div></div></div>
    <span className="sr-only">Loading</span>
  </div>;
}
export function GridSkeleton(){
  return <div role="status" aria-label="Loading" className="space-y-4 px-4 pt-5">
    <div className="space-y-2.5"><div className="skeleton h-3 w-24"/><div className="skeleton h-9 w-48"/></div>
    <div className="skeleton h-12 !rounded-[14px]"/>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({length:6},(_,i)=><div key={i} className="space-y-2"><div className="skeleton aspect-[4/5] !rounded-[20px]"/><div className="skeleton h-3 w-2/3"/><div className="skeleton h-3 w-1/3"/></div>)}</div>
    <span className="sr-only">Loading</span>
  </div>;
}
