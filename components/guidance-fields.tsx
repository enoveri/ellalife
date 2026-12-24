import {categories, formats, cin} from "@/lib/consultations";

/** The questions of a guidance request, shared by the member form and the page a floating note opens. */
export function GuidanceFields({category = "", context = "", barriers = "", support = ""}: {category?: string; context?: string; barriers?: string; support?: string}) {
  const label = "block text-sm font-medium", field = cin + " mt-1";
  return <>
    <label className={label}>Focus area<select name="category" className={field} defaultValue={category} required><option value="">Choose a focus area</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    <label className={label}>Why is this goal important to you?<textarea className={field} rows={4} name="context" defaultValue={context} required maxLength={4000} placeholder="Your motivation, situation and what success looks like…" /></label>
    <label className={label}>What is holding you back? (optional)<textarea className={field} rows={3} name="barriers" defaultValue={barriers} maxLength={3000} placeholder="Obstacles, habits, resources or concerns…" /></label>
    <label className={label}>How would you like Ella to help?<textarea className={field} rows={4} name="support" defaultValue={support} required maxLength={3000} placeholder="A plan, advice, accountability, program recommendations…" /></label>
    <label className={label}>Preferred consultation format<select className={field} name="format" defaultValue="Flexible">{formats.map(f => <option key={f}>{f}</option>)}</select></label>
  </>;
}
