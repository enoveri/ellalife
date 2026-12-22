"use client";
import { useState, useEffect } from "react";
import { ImagePlus, Ticket, Check, Wallet, Gift } from "lucide-react";
import { categories, ugx } from "@/lib/course-design";
export function CourseFields({
  category = 6,
  price = 0,
  custom,
}: {
  category?: number;
  price?: number;
  custom?: string;
}) {
  const [cat, pick] = useState(category),
    [paid, charge] = useState(price > 0),
    [amount, set] = useState(price ? String(price) : ""),
    [preview, show] = useState(""),
    [remove, reset] = useState(false),
    [error, warn] = useState("");
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  return (
    <div className="course-fields">
      <fieldset>
        <legend>
          <ImagePlus size={19} /> Course cover
        </legend>
        <img
          alt="Course cover preview"
          src={preview || (!remove && custom) || "/course-art/" + cat + ".webp"}
        />
        <label>
          Category
          <select
            name="category"
            value={cat}
            onChange={(e) => pick(+e.target.value)}
            className="ui-input"
          >
            {categories.map((c, i) => (
              <option key={c} value={i}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Upload your own image (optional)
          <input
            type="file"
            name="cover"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const el = e.target,
                f = el.files?.[0];
              warn("");
              show("");
              if (!f) return;
              if (
                f.size > 3145728 ||
                !["image/jpeg", "image/png", "image/webp"].includes(f.type)
              ) {
                el.value = "";
                warn("Choose JPG, PNG or WebP up to 3 MB.");
                return;
              }
              reset(false);
              show(URL.createObjectURL(f));
            }}
          />
        </label>
        <small>
          {error ||
            "JPG, PNG or WebP · up to 3 MB. A wide, centred photo works best. Leave blank to use the category art."}
        </small>
        {custom && !preview && (
          <label>
            <input
              type="checkbox"
              name="removeCover"
              checked={remove}
              onChange={(e) => reset(e.target.checked)}
            />{" "}
            Use category artwork instead
          </label>
        )}
      </fieldset>
      <fieldset>
        <legend>
          <Ticket size={19} /> Enrolment price
        </legend>
        {[false, true].map((v, i) => (
          <label className="fee-choice" key={i} data-on={paid === v}>
            <input
              type="radio"
              name="fee"
              value={v ? "paid" : "free"}
              checked={paid === v}
              onChange={() => charge(v)}
            />
            {v ? <Wallet size={20} /> : <Gift size={20} />}
            <span>
              {v ? "Paid programme" : "Free programme"}
              <small>
                {v ? "One payment per participant" : "No payment required"}
              </small>
            </span>
            {paid === v && <Check size={18} />}
          </label>
        ))}
        {paid && (
          <label>
            Fee per participant (UGX)
            <input
              className="ui-input"
              name="price"
              type="number"
              min="1"
              step="1"
              max="100000000"
              value={amount}
              onChange={(e) => set(e.target.value)}
              required
              placeholder="e.g. 50000"
            />
          </label>
        )}
        <div className="fee-total">
          Learner price{" "}
          <strong>
            {paid ? (+amount > 0 ? ugx(+amount) : "Enter fee") : "Free"}
          </strong>
        </div>
        <small>
          International learners see a local estimate. Payments are confirmed
          manually in Ugandan shillings.
        </small>
      </fieldset>
    </div>
  );
}
