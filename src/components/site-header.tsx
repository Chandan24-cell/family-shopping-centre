
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Menu,
  X,
  ShoppingBag,
  ArrowUpRight,
} from "lucide-react";
import { useCartStore } from "@/stores/cart-store";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  const count = useCartStore((state) =>
    state.items.reduce(
      (sum, item) => sum + item.quantity,
      0
    )
  );

  return (
    <>
      <div className="bg-black px-4 py-2 text-center text-[9px] tracking-[0.24em] text-white sm:text-[10px]">
        DISCOVER YOUR STYLE · FAMILY SHOPPING CENTRE
      </div>

      <header className="sticky top-0 z-50 border-b border-[#e7e5e0] bg-[#f8f8f6]/95 backdrop-blur-xl">

        <div className="container-main flex min-h-[76px] items-center justify-between">

          {/* Brand */}
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            aria-label="Family Shopping Centre home"
            className="relative block h-[54px] w-[145px]"
          >
            <Image
              src="/logo/logo-black.svg"
              alt="Family Shopping Centre"
              fill
              priority
              sizes="145px"
              className="object-contain object-left"
            />
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-9 md:flex">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[10px] uppercase tracking-[0.18em] text-[#555] transition-colors hover:text-black"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Shopping actions */}
          <div className="flex items-center gap-4 sm:gap-6">

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="transition-transform hover:scale-110"
            >
              <Heart size={19} strokeWidth={1.4} />
            </Link>

            <Link
              href="/cart"
              className="flex items-center gap-2 text-[10px] tracking-widest"
              aria-label={`Shopping bag with ${count} items`}
            >
              <ShoppingBag size={19} strokeWidth={1.4} />
              <span className="hidden sm:inline">
                BAG ({count})
              </span>
              <span className="sm:hidden">{count}</span>
            </Link>

            {/* Mobile menu button */}
            <button
              type="button"
              className="flex items-center justify-center md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <X size={22} strokeWidth={1.4} />
              ) : (
                <Menu size={22} strokeWidth={1.4} />
              )}
            </button>

          </div>

        </div>

        {/* Mobile navigation */}
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-t border-[#e7e5e0] bg-[#f8f8f6] md:hidden"
            >
              <div className="container-main py-5">

                {navigation.map((item, index) => (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between border-b border-[#e7e5e0] py-4 font-editorial text-2xl"
                    >
                      {item.label}
                      <ArrowUpRight size={17} />
                    </Link>
                  </motion.div>
                ))}

                <div className="mt-5 text-[9px] tracking-[0.25em] text-[#999]">
                  FASHION · LIFESTYLE · ACCESSORIES
                </div>

              </div>
            </motion.nav>
          )}
        </AnimatePresence>

      </header>
    </>
  );
}
