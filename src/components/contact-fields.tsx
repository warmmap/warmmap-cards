import type { ContactDetails } from "@/lib/network";
import { CustomFields } from "./card-customization";

const fields = [
  ["name", "Name", "text", 80], ["title", "Job title", "text", 100], ["company", "Company", "text", 100],
  ["email", "Email", "email", 254], ["phone", "Phone", "tel", 30], ["location", "Location", "text", 100],
  ["website", "Website", "url", 300], ["linkedin", "LinkedIn", "url", 300], ["instagram", "Instagram", "url", 300],
] as const;

export function ContactFields({ details, onChange }: { details: ContactDetails; onChange: (details: ContactDetails) => void }) {
  return (
    <div className="form-fields">
      {fields.map(([key, label, type, maxLength]) => (
        <label key={key}>{label}
          <input type={type === "url" ? "text" : type} inputMode={type === "url" ? "url" : undefined}
            maxLength={maxLength} required={key === "name"} value={details[key]}
            onChange={event => onChange({ ...details, [key]: event.target.value })} />
        </label>
      ))}
      <label className="wide">Bio
        <textarea rows={3} maxLength={400} value={details.bio} onChange={event => onChange({ ...details, bio: event.target.value })} />
      </label>
      <div className="wide"><CustomFields fields={details.customFields} onChange={customFields => onChange({ ...details, customFields })} /></div>
    </div>
  );
}
