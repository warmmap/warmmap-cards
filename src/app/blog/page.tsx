import Link from "next/link";
import { articles } from "@/lib/blog";
import { publicPageMetadata } from "@/lib/seo";
import { WarmmapBrand } from "@/components/brand";

export const metadata = publicPageMetadata("Blog | WarmMap Cards", "Guides to digital business cards, QR sharing, event networking, contact notes, and thoughtful follow-up.", "/blog");

export default function BlogPage() {
  return <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8"><header className="mb-10 flex flex-wrap items-center justify-between gap-4 pr-20"><WarmmapBrand /><nav className="flex gap-4 text-sm"><Link href="/">Home</Link><Link href="/demo">Demo</Link></nav></header><p className="eyebrow">WARMMAP CARDS JOURNAL</p><h1 className="mt-3 text-4xl font-semibold">Make every connection count.</h1><p className="mt-4 max-w-2xl text-base text-stone-600">Practical guides for sharing your card, organizing people you meet, and following up with context.</p><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{articles.map(article => <article key={article.slug} className="panel p-6"><p className="eyebrow">{article.category}</p><h2 className="mt-3 text-xl font-semibold"><Link href={`/blog/${article.slug}`}>{article.title}</Link></h2><p className="mt-3 text-sm leading-6 text-stone-600">{article.description}</p><Link className="mt-5 inline-block text-sm font-semibold text-violet-700" href={`/blog/${article.slug}`}>Read guide →</Link></article>)}</div></main>;
}
