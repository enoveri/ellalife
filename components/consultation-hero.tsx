import type { ReactNode } from "react";
import "./consultation.css";
export function CaseHero({ children }: { children: ReactNode }) {
  return (
    <header className="cs-hero">
      <svg aria-hidden="true" viewBox="0 0 300 210" fill="none">
        <circle cx="209" cy="99" r="83" stroke="#ffdbb5" opacity=".45" />
        <circle
          cx="209"
          cy="99"
          r="71"
          stroke="#ffdbb5"
          strokeDasharray="1 6"
        />
        <circle cx="208" cy="87" r="46" fill="#f5bf93" />
        <path d="M0 186Q60 88 131 139T305 98V214H0" fill="#b96060" />
        <path d="M60 212Q145 106 202 151T304 126V215" fill="#7c383f" />
        <path d="M75 210Q140 161 227 180T303 162V210" fill="#4d2734" />
        <g stroke="#ffe5c6" strokeWidth="1.6" strokeLinecap="round">
          <path d="M121 203Q212 171 254 60M187 162Q166 143 171 108Q194 135 187 162M207 136Q230 104 267 112Q243 137 207 136M222 117Q214 83 230 67Q237 92 222 117M241 89Q253 66 280 66Q266 85 241 89M164 180Q198 149 234 159Q212 177 164 180Z" />
          <path d="M100 34v20m-9-10h18m154-18v12m-6-6h12M143 80v12m-6-6h12" />
        </g>
      </svg>
      <div>{children}</div>
    </header>
  );
}
