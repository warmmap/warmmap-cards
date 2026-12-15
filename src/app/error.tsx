"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="empty-page"><h1>We couldn’t load this page.</h1><p>We couldn’t load this page. Please try again in a moment.</p><button className="primary" onClick={reset}>Try again</button></main>; }
