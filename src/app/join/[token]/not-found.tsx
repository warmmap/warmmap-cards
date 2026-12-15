import Link from "next/link";
export default function InvitationNotFound() {
  return <main className="empty-page"><span className="eyebrow">EVENT INVITATION NOT FOUND</span><h1>This invitation isn’t available.</h1><p>Check the link or ask the organizer to share it again.</p><Link href="/" className="primary button">Open WarmMap Cards</Link></main>;
}
