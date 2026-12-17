import type {ReactNode} from "react";
/** Renders blog text safely: blank lines split paragraphs, "## " makes a heading, "- " a list, "> " a quote, **bold**. No HTML is ever interpreted. */
function inline(t:string):ReactNode[]{return t.split(/(\*\*[^*]+\*\*)/g).map((p,i)=>p.startsWith("**")&&p.endsWith("**")&&p.length>4?<strong key={i}>{p.slice(2,-2)}</strong>:p)}
export function RichText({text}:{text:string}){
  // A heading line always stands alone, even without a blank line after it.
  const blocks=text.replace(/\r\n/g,"\n").replace(/^(#{2,3} .*)$/gm,"\n$1\n").split(/\n{2,}/).map(b=>b.trim()).filter(Boolean);
  return <div className="rich-text">{blocks.map((b,i)=>{const lines=b.split("\n");
    if(b.startsWith("## "))return <h2 key={i}>{inline(b.slice(3))}</h2>;
    if(b.startsWith("### "))return <h3 key={i}>{inline(b.slice(4))}</h3>;
    if(lines.every(l=>/^[-*] /.test(l)))return <ul key={i}>{lines.map((l,j)=><li key={j}>{inline(l.slice(2))}</li>)}</ul>;
    if(lines.every(l=>/^\d+[.)] /.test(l)))return <ol key={i}>{lines.map((l,j)=><li key={j}>{inline(l.replace(/^\d+[.)] /,""))}</li>)}</ol>;
    if(lines.every(l=>l.startsWith(">")))return <blockquote key={i}>{inline(lines.map(l=>l.replace(/^>\s?/,"")).join(" "))}</blockquote>;
    return <p key={i}>{lines.map((l,j)=><span key={j}>{j>0&&<br/>}{inline(l)}</span>)}</p>})}</div>}
