
"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { storeConfig } from "@/config/store";

type CategoryCardItem = {
  slug: string;
  name: string;
  description: string;
  number: string;
};

const FSC3DObject = dynamic(
  () =>
    import("./fsc-3d-object").then(
      (module) => module.FSC3DObject
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[205px] items-center justify-center">
        <span className="font-editorial text-5xl italic text-[#c7b99b]">
          FSC
        </span>
      </div>
    ),
  }
);

const categoryImages: Record<string, string> = {
  "mens-fashion":
    "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=85",
  "womens-fashion":
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=85",
  accessories:
    "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=85",
  "ladies-items":
    "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=85",
  kids:
    "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1000&q=85",
  watches:
    "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=85",
  "fancy-items":
    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=85",
};

const heroImages = {
  main: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=90",
  secondary: "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=700&q=85",
};

export function HomeHero() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-[#101010] text-white">
      <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#c7b99b]/10 blur-[120px]" />

      <div className="container-main relative grid min-h-[680px] items-center gap-12 py-16 md:grid-cols-[0.95fr_1.05fr] md:py-20">

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative z-10"
        >
          <p className="mb-7 flex items-center gap-3 text-[10px] tracking-[0.36em] text-[#c7b99b] sm:text-xs">
            <span className="h-px w-8 bg-[#c7b99b]" />
            FASHION · LIFESTYLE · ACCESSORIES
          </p>

          <h1 className="font-editorial text-[clamp(3.5rem,8vw,7.5rem)] leading-[0.91] tracking-[-0.055em]">
            STYLE THAT
            <br />
            DEFINES
            <br />
            <span className="font-light italic text-[#c7b99b]">
              YOU.
            </span>
          </h1>

          <p className="mt-8 max-w-md text-sm leading-8 text-white/60">
            Discover a world of fashion, everyday essentials
            and accessories for every member of your family.
            Find something that feels uniquely yours.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-5">
            <Link
              href="/shop"
              className="hero-cta group inline-flex items-center gap-4 px-7 py-4 text-[10px] font-semibold tracking-[0.22em] transition-all duration-300"
            >
              <span className="hero-cta__label">EXPLORE COLLECTION</span>
              <ArrowUpRight
                size={15}
                className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </Link>

            <Link
              href="#categories"
              className="text-[10px] tracking-[0.2em] text-white/60 transition-colors hover:text-white"
            >
              DISCOVER MORE ↓
            </Link>
          </div>

          <div className="mt-16 hidden items-center gap-4 text-[9px] tracking-[0.3em] text-white/40 md:flex">
            <span>01</span>
            <span className="h-px w-12 bg-white/30" />
            <span>YOUR FAMILY&apos;S FASHION DESTINATION</span>
          </div>
        </motion.div>

        {/* Editorial fashion image composition */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.96, x: 25 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 1, delay: 0.15 }}
          className="relative mx-auto w-full max-w-[620px] py-5"
        >
          <div className="relative ml-auto aspect-[4/5] w-[82%] overflow-hidden bg-[#242424]">
            <Image
              src={heroImages.main}
              alt="Contemporary fashion editorial"
              fill
              priority
              sizes="(max-width: 768px) 75vw, 45vw"
              className="object-cover object-center transition-transform duration-[1800ms] hover:scale-105"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10" />
          </div>

          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -12, 0] }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute -bottom-2 left-0 w-[43%] border-[7px] border-[#101010] bg-[#292929] p-1 sm:-left-5 sm:bottom-8"
          >
            <div className="relative aspect-[3/4] overflow-hidden">
              <Image
                src={heroImages.secondary}
                alt="Modern men's fashion"
                fill
                sizes="(max-width: 768px) 35vw, 20vw"
                className="object-cover"
              />
            </div>

            <p className="py-3 text-center text-[8px] tracking-[0.25em] text-white/70">
              EVERYDAY STYLE
            </p>
          </motion.div>

          {/* Interactive 3D brand object */}
          <div className="absolute -right-5 -top-12 z-20 w-[175px] sm:-right-8 sm:-top-14 sm:w-[220px]">
            <FSC3DObject />
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-3 text-[8px] tracking-[0.3em] text-white/40 md:flex">
        <ArrowDown size={12} />
        SCROLL TO EXPLORE
      </div>
    </section>
  );
}

export function CategoryShowcase({
  categories,
}: {
  categories: CategoryCardItem[];
}) {
  const reduceMotion = useReducedMotion();

  return (
    <section id="categories" className="container-main section-spacing scroll-mt-24">

      <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-4 text-[10px] tracking-[0.35em] text-[#999]">
            THE COLLECTIONS
          </p>

          <h2 className="font-editorial text-5xl leading-tight md:text-6xl">
            Find your style.
          </h2>

          <p className="mt-4 max-w-lg text-sm leading-7 text-[#777]">
            Thoughtfully selected styles and everyday essentials
            for everyone in the family.
          </p>
        </div>

        <Link
          href="/shop"
          className="group mb-2 flex items-center gap-3 border-b border-black pb-2 text-[10px] tracking-[0.2em]"
        >
          VIEW ALL COLLECTIONS
          <ArrowRight
            size={14}
            className="transition-transform group-hover:translate-x-1"
          />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {categories.map((category, index) => (
          <motion.div
            key={category.slug}
            initial={reduceMotion ? false : { opacity: 0, y: 35 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.65,
              delay: reduceMotion ? 0 : (index % 3) * 0.1,
            }}
            whileHover={reduceMotion ? undefined : { y: -7 }}
            className={`group ${
              index === 0 ? "md:col-span-2" : ""
            }`}
          >
            <Link
              href={`/category/${category.slug}`}
              className="relative block aspect-[4/5] overflow-hidden bg-[#e9e7e2] md:aspect-[4/4.6]"
            >
              <Image
                src={
                  categoryImages[category.slug] ??
                  categoryImages["fancy-items"]
                }
                alt={category.name}
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/5" />

              <span className="absolute left-5 top-5 text-xs tracking-[0.2em] text-white/75">
                {category.number}
              </span>

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                <h3 className="font-editorial text-2xl text-white sm:text-3xl lg:text-4xl">
                  {category.name}
                </h3>

                <p className="mt-2 text-[10px] leading-5 text-white/75 sm:text-xs">
                  {category.description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-[9px] tracking-[0.2em] text-white">
                  DISCOVER
                  <ArrowUpRight
                    size={13}
                    className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                  />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function StoreVisit() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="relative overflow-hidden bg-[#eae8e2] py-24 text-center"
    >
      <div className="container-main relative z-10">
        <p className="mb-5 text-[10px] tracking-[0.35em] text-[#777]">
          ONLINE AND IN PERSON
        </p>

        <h2 className="font-editorial text-4xl leading-tight sm:text-5xl md:text-7xl">
          More than just shopping.
        </h2>

        <p className="mx-auto mt-7 max-w-xl text-sm leading-8 text-[#777]">
          Explore our collections online, find your favourite
          pieces and visit us at {storeConfig.location.streetAddress}.
        </p>

        <Link
          href="/contact"
          className="mt-9 inline-flex items-center gap-4 bg-black px-8 py-4 text-[10px] tracking-[0.2em] text-white transition-colors hover:bg-[#333]"
        >
          VISIT OUR STORE
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </motion.section>
  );
}
