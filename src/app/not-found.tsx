import Link from "next/link";
export default function NotFound() { return <main className="empty-page"><span className="eyebrow">CARD NOT FOUND</span><h1>This card isn’t available.</h1><p>It may be unpublished, or the link may have changed.</p><Link className="primary button" href="/">Go to Warmmap</Link></main>; }
