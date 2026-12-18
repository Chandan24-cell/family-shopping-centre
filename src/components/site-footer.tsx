import Link from "next/link";
import { storeConfig } from "@/config/store";

export function SiteFooter() { return <footer className="mt-20 bg-black py-12 text-white"><div className="container-main flex flex-col justify-between gap-8 md:flex-row"><div><Link href="/" className="font-editorial text-3xl">{storeConfig.name}</Link><p className="mt-3 text-xs tracking-widest text-white/50">{storeConfig.tagline}</p></div><div className="max-w-xl text-sm leading-8 text-white/60"><p>{storeConfig.location.streetAddress}</p>{storeConfig.phones.map((phone) => <p key={phone}>{phone}</p>)}</div></div><div className="container-main mt-10 border-t border-white/15 pt-6 text-xs text-white/40">© {new Date().getFullYear()} Family Shopping Centre. All rights reserved.</div></footer>; }
