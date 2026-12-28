"use client";
import { useState } from "react";
import { AVAILABILITY_OPTIONS, availabilitySelectValue } from "@/lib/form-options";

/** Best time to contact: dropdown presets + optional custom text.
 *  Stored value stays a plain availability string. */
export default function AvailabilitySelect({ value, onChange, onBlur }: {
  value: string; onChange: (v: string) => void; onBlur?: () => void;
}) {
  const [custom, setCustom] = useState(() => availabilitySelectValue(value) === "Custom");
  const selectValue = custom ? "Custom" : availabilitySelectValue(value);
  return (<div>
    <label className="label" htmlFor="availability">Best time to contact</label>
    <select id="availability" className="input" value={selectValue}
      onChange={(e) => {
        if (e.target.value === "Custom") { setCustom(true); if (availabilitySelectValue(value) !== "Custom") onChange(""); }
        else { setCustom(false); onChange(e.target.value); }
      }} onBlur={onBlur}>
      <option value="">Select…</option>
      {AVAILABILITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
      <option value="Custom">Custom…</option>
    </select>
    {custom && <input className="input mt-2" aria-label="Custom best time to contact"
      placeholder="e.g. Tue–Thu after 4pm Toronto time" value={value}
      onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />}
  </div>);
}
