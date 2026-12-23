import Image from "next/image";

const products = [
  { name: "Dine", href: "https://dine.warmmap.com/", description: "Restaurant ordering", icon: "/warmmap-dine-mark.png" },
  { name: "Sales", href: "https://sales.warmmap.com/", description: "Sales CRM", icon: "/warmmap-sales-mark.png" },
  { name: "Cards", href: "/", description: "Digital business cards", icon: "/warmmap-cards-mark.png" },
  { name: "Todo", href: "https://todo.warmmap.com/", description: "Tasks and planning", icon: "" },
];

export default function WarmMapApps() {
  return (
    <>
      <button type="button" popoverTarget="warmmap-apps" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-stone-200 bg-white px-2.5 text-sm font-medium text-stone-800 hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-violet-700">
        <span aria-hidden="true" className="grid grid-cols-3 gap-0.5">
          {Array.from({ length: 9 }, (_, index) => <span key={index} className="size-[3px] rounded-full bg-current" />)}
        </span>
        <span><span className="sr-only">WarmMap </span>Apps</span>
      </button>
      <nav id="warmmap-apps" popover="auto" aria-labelledby="warmmap-apps-title" className="fixed inset-auto top-16 right-3 m-0 max-h-[calc(100dvh-5rem)] w-[calc(100vw-1.5rem)] max-w-[30rem] overflow-y-auto rounded-[20px] border border-stone-200 bg-white p-4 text-stone-950 shadow-xl sm:right-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 px-1">
          <h2 id="warmmap-apps-title" className="font-bold">WarmMap apps</h2>
          <button type="button" popoverTarget="warmmap-apps" popoverTargetAction="hide" className="rounded-md px-2 py-1 text-sm text-stone-600 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-violet-700">Close</button>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-4">
          {products.map(({ name, href, description, icon }) => (
            <li key={name}>
              <a href={href} className="flex h-full flex-col items-center gap-2 rounded-xl px-1 py-3 text-center hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-violet-700">
                {icon ? <Image src={icon} alt="" width={56} height={56} unoptimized className="size-11 sm:size-14" /> : <span aria-hidden="true" className="relative flex size-11 items-center justify-center rounded-xl bg-blue-700 text-3xl font-black tracking-tight text-white sm:size-14">W<span className="absolute bottom-0.5 right-0.5 flex size-4 items-center justify-center rounded-full border border-white bg-blue-950 text-[10px] sm:size-5">✓</span></span>}
                <span className="text-sm font-semibold">{name}</span>
                <span className="text-xs leading-snug text-stone-600">{description}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
