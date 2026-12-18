import { createClient } from "./server";
import type { Product, ProductVariant } from "@/config/store";

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
};

type ProductImageRow = {
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
};

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number | string;
  compare_at_price: number | string | null;
  is_featured: boolean;
  badge: Product["badge"] | null;
  categories:
    | { slug: string; is_active: boolean }
    | { slug: string; is_active: boolean }[]
    | null;
  product_images: ProductImageRow[] | null;
};

type PublicVariantRow = {
  variant_id: string;
  size: string | null;
  color: string | null;
  available_quantity: number;
};

export async function getCategories(): Promise<CatalogCategory[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description, image_url, sort_order")
    .eq("is_active", true)
    .order("sort_order");

  if (error) {
    console.error("Category query failed:", error.message);
    throw new Error("Unable to load shopping categories.");
  }

  return (data ?? []) as CatalogCategory[];
}

export async function getCategoryBySlug(slug: string) {
  const categories = await getCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

export async function getProducts(
  options: {
    categorySlug?: string;
    featuredOnly?: boolean;
    slug?: string;
  } = {}
): Promise<Product[]> {
  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select(`
      id,
      slug,
      name,
      description,
      price,
      compare_at_price,
      is_featured,
      badge,
      categories!inner (
        slug,
        is_active
      ),
      product_images (
        storage_path,
        alt_text,
        sort_order,
        is_primary
      )
    `)
    .eq("status", "active")
    .eq("categories.is_active", true);

  if (options.categorySlug) {
    query = query.eq("categories.slug", options.categorySlug);
  }

  if (options.featuredOnly) {
    query = query.eq("is_featured", true);
  }

  if (options.slug) {
    query = query.eq("slug", options.slug);
  }

  const { data, error } = await query.order("created_at", {
    ascending: false,
  });

  if (error) {
    console.error("Product query failed:", {
      code: error.code,
      message: error.message,
    });
    throw new Error("Unable to load the product catalogue.");
  }

  const rows = (data ?? []) as unknown as ProductRow[];

  return rows.map((row) => {
    const category = Array.isArray(row.categories)
      ? row.categories[0]
      : row.categories;

    const images = [...(row.product_images ?? [])].sort(
      (a, b) =>
        Number(b.is_primary) - Number(a.is_primary) ||
        a.sort_order - b.sort_order
    );

    const imageUrls = images.map((image) => {
      const { data: imageData } = supabase.storage
        .from("product-images")
        .getPublicUrl(image.storage_path);

      return imageData.publicUrl;
    });

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: category?.slug ?? "",
      description: row.description ?? "",
      price: Number(row.price),
      image: imageUrls[0] ?? "/images/product-placeholder.svg",
      images: imageUrls,
      featured: row.is_featured,
      compareAtPrice:
        row.compare_at_price === null
          ? undefined
          : Number(row.compare_at_price),
      badge: row.badge ?? undefined,
    };
  });
}

export async function getProductBySlug(slug: string) {
  const products = await getProducts({ slug });
  const product = products[0];

  if (!product) {
    return null;
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_public_product_variants",
    {
      p_product_id: product.id,
    }
  );

  if (error) {
    console.error("Product availability query failed:", {
      code: error.code,
      message: error.message,
    });

    throw new Error("Unable to load product availability.");
  }

  const rows = (data ?? []) as PublicVariantRow[];
  const variants: ProductVariant[] = rows.map((variant) => ({
    id: variant.variant_id,
    size: variant.size,
    color: variant.color,
    availableQuantity: Number(variant.available_quantity),
  }));

  return {
    ...product,
    variants,
  };
}
