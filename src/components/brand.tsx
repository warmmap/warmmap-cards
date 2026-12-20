import Link from "next/link";
import Image from "next/image";

export function BrandMark({ small = false }: { small?: boolean }) {
  const size = small ? 28 : 44;
  return <Image src="/warmmap-cards-mark.png" alt="" width={size} height={size} unoptimized
    className={`brand-mark shrink-0 object-contain ${small ? "size-7" : "size-11"}`} />;
}

export function WarmmapBrand({ workspace = false }: { workspace?: boolean }) {
  return <Link href="/" aria-label="WarmMap Cards home" className="warmmap-brand inline-flex shrink-0 items-center gap-3 text-stone-900">
    <BrandMark />
    {workspace ? <span className="flex flex-col gap-0.5"><span className="text-lg font-bold tracking-tight">WarmMap</span><span className="text-xs font-normal tracking-normal text-stone-500">Cards workspace</span></span> : <span className="text-xl font-semibold tracking-[-0.04em]">WarmMap Cards</span>}
  </Link>;
}
