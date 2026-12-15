import Link from "next/link";

export function BrandMark({ small = false }: { small?: boolean }) {
  return <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-xl bg-orange-600 font-bold tracking-[-0.06em] text-white ${small ? "size-7 text-sm" : "size-10 text-xl"}`}>W</span>;
}

export function WarmmapBrand({ workspace = false }: { workspace?: boolean }) {
  return <Link href="/" aria-label="WarmMap Cards home" className="warmmap-brand inline-flex shrink-0 items-center gap-3 text-stone-900">
    <BrandMark />
    {workspace ? <span className="flex flex-col gap-0.5"><span className="text-lg font-bold tracking-tight">WarmMap</span><span className="text-xs font-normal tracking-normal text-stone-500">Cards workspace</span></span> : <span className="text-xl font-semibold tracking-[-0.04em]">WarmMap Cards</span>}
  </Link>;
}
