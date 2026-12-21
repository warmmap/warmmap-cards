import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles, getArticle } from "@/lib/blog";
import { publicPageMetadata, siteSettings } from "@/lib/seo";
import { WarmmapBrand } from "@/components/brand";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return articles.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticle((await params).slug);
  return article ? publicPageMetadata(`${article.title} | WarmMap Cards`, article.description, `/blog/${article.slug}`) : { title: "Guide not found", robots: { index: false } };
}
export default async function ArticlePage({ params }: Props) {
  const article = getArticle((await params).slug);
  if (!article) notFound();
  const related = articles.filter(item => item.category === article.category && item.slug !== article.slug).slice(0, 3);
  const url = new URL(`/blog/${article.slug}`, siteSettings().origin).href;
  const schema = { "@context": "https://schema.org", "@type": "Article", headline: article.title, description: article.description, mainEntityOfPage: url, publisher: { "@type": "Organization", name: "WarmMap Cards" } };
  return <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} /><header className="mb-10 flex flex-wrap items-center justify-between gap-4 pr-20"><WarmmapBrand /><nav className="flex gap-4 text-sm"><Link href="/blog">All guides</Link><Link href="/demo">Demo</Link></nav></header><article><p className="eyebrow">{article.category.toUpperCase()}</p><h1 className="mt-3 text-4xl font-semibold leading-tight">{article.title}</h1><p className="mt-5 text-lg leading-8 text-stone-600">{article.description}</p><div className="mt-10 space-y-9">{article.steps.map((step, index) => <section key={step}><h2 className="text-xl font-semibold">{index + 1}. {step}</h2><p className="mt-3 text-base leading-8 text-stone-600">{index === 0 ? `Start here because this choice shapes what happens when someone opens your card or saved contact. Think about the person you just met, the information they need, and the next action you hope they can take. ${step}. Keep the result clear and accurate.` : index === 1 ? `This is the part to check in the real situation, not only in an editor. ${step}. Ask yourself whether a new contact could understand it quickly on a phone and whether it reflects your current work and preferences.` : `Before sharing widely, do a final review. ${step}. If something changes later, revisit the card, link, or event record and make sure the version people open still gives them a useful next step.`}</p></section>)}<aside className="rounded-2xl border border-violet-200 bg-violet-50 p-6"><h2 className="font-semibold">Keep in mind</h2><p className="mt-2 leading-7 text-stone-700">{article.takeaway}.</p></aside><p className="text-base leading-8 text-stone-600">WarmMap Cards lets you create a card, share it with a QR code, and save people with event context and private notes. Try the <Link className="font-semibold text-violet-700 underline" href="/demo">interactive demo</Link> to see how these steps fit together before setting up your own card.</p></div></article><section className="mt-14 border-t border-stone-200 pt-8"><h2 className="text-xl font-semibold">Related guides</h2><ul className="mt-4 space-y-3">{related.map(item => <li key={item.slug}><Link className="text-violet-700 underline" href={`/blog/${item.slug}`}>{item.title}</Link></li>)}</ul></section></main>;
}
