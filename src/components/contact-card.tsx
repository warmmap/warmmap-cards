"use client";
import { UserPlus, ArrowUpRight, BriefcaseBusiness, Globe2, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { type StoredProfile } from "@/lib/contact";
import { BrandMark } from "./brand";
export function ContactCard({ profile, publicView = false }: { profile: StoredProfile; publicView?: boolean }) {
  const initials = profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map(n => n[0]).join("") || "YOU";
  return <article className={`contact-card theme-${profile.theme} ${profile.layout === "compact" ? "card-compact" : ""}`}>
    <div className="card-cover"><span className="cover-word">Contact card</span><div className="cover-orbit orbit-one" /><div className="cover-orbit orbit-two" /><span className="cover-brand">{profile.logo ? <img className="size-7 rounded object-contain" src={profile.logo} alt="Company logo" /> : <BrandMark small />}<span>WarmMap Cards</span></span></div>
    <div className="card-body"><div className="profile-avatar overflow-hidden">{profile.photo ? <img className="size-full object-cover" src={profile.photo} alt="" /> : initials}</div><span className="card-tag">CONTACT DETAILS</span>
      <h2>{profile.name || "Your name"}</h2><p className="card-role">{profile.title || profile.company || "Contact details"}{profile.title && profile.company && <><span> at </span>{profile.company}</>}</p>
      {profile.location && <p className="card-location"><MapPin size={13} />{profile.location}</p>}
      {profile.bio && <p className="card-bio">{profile.bio}</p>}
      <div className="card-contact-list">
        {profile.email && <a href={`mailto:${profile.email}`}><span><Mail size={16} /></span><div><small>EMAIL</small>{profile.email}</div><ArrowUpRight size={15} /></a>}
        {profile.phone && <a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`}><span><Phone size={16} /></span><div><small>PHONE</small>{profile.phone}</div><ArrowUpRight size={15} /></a>}
        {profile.website && <a href={profile.website} target="_blank" rel="noopener noreferrer"><span><Globe2 size={16} /></span><div><small>WEBSITE</small>{new URL(profile.website).hostname}</div><ArrowUpRight size={15} /></a>}
      </div>
      {Boolean(profile.customFields?.length) && <dl className="my-3 grid gap-1 text-xs">{profile.customFields?.map((field, index) => <div key={index} className="break-words"><dt className="inline font-semibold">{field.label} </dt><dd className="inline">{field.value}</dd></div>)}</dl>}
      <div className="card-socials">{profile.linkedin && <a aria-label="LinkedIn" href={profile.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin size={17} /></a>}{profile.instagram && <a aria-label="Instagram" href={profile.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={17} /></a>}{profile.company && <span><BriefcaseBusiness size={15} /> Professional profile</span>}</div>
      {publicView ? <button className="save-contact" onClick={() => document.getElementById("save-in-cards")?.scrollIntoView({ behavior: "smooth", block: "start" })}><UserPlus size={17} />Save in WarmMap Cards</button> : <p className="save-contact flex items-center justify-center gap-2"><UserPlus size={17} />Connect on WarmMap Cards</p>}
      <p className="card-footer">Contact card by WarmMap</p>
    </div>
  </article>;
}
