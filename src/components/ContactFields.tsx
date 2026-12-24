"use client";

import { normalizePhone } from "@/lib/format";

export interface ContactValue {
  phone: string;
  onWhatsapp: "same" | "other" | "none";
  whatsapp: string;
}
export const emptyContact: ContactValue = { phone: "", onWhatsapp: "same", whatsapp: "" };

/** Checks both numbers. Throws a message the seller can act on. */
export function readContact(v: ContactValue): { phone: string; whatsapp: string | null } {
  const phone = normalizePhone(v.phone);
  if (!phone) throw new Error("Enter a valid phone number, like 024 412 3456.");
  if (v.onWhatsapp === "none") return { phone, whatsapp: null };
  if (v.onWhatsapp === "same") return { phone, whatsapp: phone };
  const whatsapp = normalizePhone(v.whatsapp);
  if (!whatsapp) throw new Error("Enter a valid WhatsApp number. For a number outside Ghana, start with + and the country code.");
  return { phone, whatsapp };
}

export function ContactFields({ value, onChange }: { value: ContactValue; onChange: (v: ContactValue) => void }) {
  return (
    <>
      <label className="block"><span className="label">Phone number</span>
        <input className="field" type="tel" autoComplete="tel" placeholder="024 412 3456" required value={value.phone} onChange={(e) => onChange({ ...value, phone: e.target.value })} />
        <span className="hint block">Shown only to signed-in members who open your listing and tap Contact.</span>
      </label>
      <label className="block"><span className="label">WhatsApp</span>
        <select className="field" value={value.onWhatsapp} onChange={(e) => onChange({ ...value, onWhatsapp: e.target.value as ContactValue["onWhatsapp"] })}>
          <option value="same">Same number</option>
          <option value="other">A different number</option>
          <option value="none">I don&apos;t use WhatsApp</option>
        </select>
      </label>
      {value.onWhatsapp === "other" && (
        <label className="block"><span className="label">WhatsApp number</span>
          <input className="field" type="tel" required value={value.whatsapp} onChange={(e) => onChange({ ...value, whatsapp: e.target.value })} />
        </label>
      )}
    </>
  );
}
