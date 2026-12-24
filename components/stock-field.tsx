"use client";
import {useState} from "react";

/** Whether Ella counts a product, and how many she has. */
export function StockField({stock}: {stock: number | null}) {
  const [on, setOn] = useState(stock !== null);
  return (
    <div className="ui-card space-y-3 p-4">
      <input type="hidden" name="stock_before" value={stock ?? ""} />
      <label className="flex cursor-pointer items-start gap-3"><span className="flex-1"><strong className="block text-[15px] font-semibold">Count how many I have</strong><small className="block text-[13px] text-[#785c58]">Each order takes from the number, cancelled orders give back, and it shows as sold out at 0.</small></span><input type="checkbox" name="counted" value="yes" checked={on} onChange={e => setOn(e.target.checked)} className="ui-switch mt-1" /></label>
      {on && <label className="block text-[13px] font-semibold text-[#785c58]">How many do you have now?<input name="stock" inputMode="numeric" required defaultValue={stock ?? ""} className="ui-input mt-1.5" /></label>}
    </div>
  );
}
