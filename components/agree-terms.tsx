"use client";

/** The one tick needed to create an account. It says plainly that welcome emails come with it. */
export function AgreeTerms({checked, onChange}: {checked: boolean; onChange: (v: boolean) => void}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E8BAB9] bg-white p-4 text-[14px] leading-relaxed">
      <input type="checkbox" name="terms" className="mt-0.5 size-5 flex-none accent-[#9D4455]" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>
        I agree to the <a href="/terms" target="_blank" rel="noopener" className="font-semibold text-[#9D4455] underline">Terms of Service</a> and{" "}
        <a href="/privacy" target="_blank" rel="noopener" className="font-semibold text-[#9D4455] underline">Privacy Policy</a>.
        <span className="mt-1 block text-[13px] text-[#785c58]">Ella will email you her welcome series and updates. You can unsubscribe at any time.</span>
      </span>
    </label>
  );
}
