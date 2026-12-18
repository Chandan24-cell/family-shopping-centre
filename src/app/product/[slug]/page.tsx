import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductGrid } from "@/components/product-card";
import { AddToCartButton } from "@/components/product-controls";
import {
  getProductBySlug,
  getProducts,
} from "@/lib/supabase/catalog";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = (await getProducts({ categorySlug: product.category }))
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  const hasDiscount =
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;

  return (
    <main className="container-main py-14">
      <div className="mb-8 text-xs text-[#888]">
        <Link href="/">HOME</Link>
        {" / "}
        <Link href="/shop">SHOP</Link>
        {" / "}
        {product.name.toUpperCase()}
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden bg-[#eeece7]">
          <Image
            src={product.image}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="self-center">
          <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#777]">
            {product.category.replaceAll("-", " ")}
          </p>
          <h1 className="font-editorial text-5xl leading-tight">
            {product.name}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <p className="text-xl">{formatPrice(product.price)}</p>
            {hasDiscount && (
              <p className="text-sm text-[#999] line-through">
                {formatPrice(product.compareAtPrice!)}
              </p>
            )}
          </div>

          {product.badge && (
            <span className="mt-4 inline-block bg-black px-3 py-2 text-[9px] tracking-widest text-white">
              {product.badge}
            </span>
          )}

          <p className="mt-8 max-w-md text-sm leading-8 text-[#666]">
            {product.description}
          </p>
          <div className="mt-9">
            <AddToCartButton
              productId={product.id}
              variants={product.variants ?? []}
            />
          </div>

          <div className="mt-8 border-t border-[#e5e3df] pt-6">
            <p className="text-xs leading-7 text-[#777]">
              Browse online and contact Family Shopping Centre to confirm
              product availability and arrange your purchase.
            </p>
            <p className="mt-3 text-xs text-[#777]">
              Jeetpur Simara, Bara, Madhesh Province, Nepal.
            </p>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-24">
          <div className="mb-10 flex items-end justify-between">
            <h2 className="font-editorial text-4xl md:text-5xl">
              You may also like.
            </h2>
            <Link
              href={`/category/${product.category}`}
              className="text-[10px] tracking-widest"
            >
              VIEW COLLECTION →
            </Link>
          </div>
          <ProductGrid items={relatedProducts} />
        </section>
      )}
    </main>
  );
}
