
export const storeConfig = {
  name: "Family Shopping Centre",
  tagline: "Your Style. Your Choice. Your Family Store.",

  currency: "NPR",
  locale: "en-NP",

  phones: [
    "+977 9708145292",
    "+977 9804265316",
  ],

  whatsapp: {
    primary: "9779708145292",
    secondary: "9779804265316",
  },

  location: {
    town: "Jeetpur Simara Sub-Metropolitan City",
    district: "Bara",
    province: "Madhesh Province",
    country: "Nepal",
    ward: "15",
    postalCode: "2070315",
    streetAddress:
      "Family Shopping Centre, Ward No. 15, Jeetpur Simara Sub-Metropolitan City, Bara, Madhesh Province, Nepal - 2070315",
    postalAreas: ["2070315"],
  },

  paymentMethods: [
    "esewa",
    "bank_transfer",
    "pay_at_shop",
  ] as const,
};

export const categories = [
  {
    slug: "mens-fashion",
    name: "Men's Clothing",
    number: "01",
    description: "Everyday essentials and considered style.",
    image:
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85",
  },
  {
    slug: "womens-fashion",
    name: "Women's Clothing",
    number: "02",
    description: "Discover pieces for every moment and mood.",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
  },
  {
    slug: "accessories",
    name: "Belts & Accessories",
    number: "03",
    description: "The finishing touches that complete your look.",
    image:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=85",
  },
  {
    slug: "ladies-items",
    name: "Ladies' Items",
    number: "04",
    description: "Beautiful accessories and everyday favourites.",
    image:
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85",
  },
  {
    slug: "kids",
    name: "Kids' Clothing",
    number: "05",
    description: "Comfortable favourites for little ones.",
    image:
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=85",
  },
  {
    slug: "watches",
    name: "Watches & Sunglasses",
    number: "06",
    description: "Timeless details for every day.",
    image:
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=85",
  },
  {
    slug: "fancy-items",
    name: "Other Fancy Items",
    number: "07",
    description: "Explore something special.",
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85",
  },
] as const;

export type ProductVariant = {
  id: string;
  size: string | null;
  color: string | null;
  availableQuantity: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image: string;
  variants?: ProductVariant[];

  featured?: boolean;

  // Optional additional product photography
  images?: string[];

  // Original price, when a genuine discount exists
  compareAtPrice?: number;

  // Optional product labels
  badge?: "NEW ARRIVAL" | "BESTSELLER" | "LIMITED";

  // Product variants for future inventory integration
  sizes?: string[];
  colors?: string[];
};

export const products: Product[] = [
  {
    id: "shirt-classic",
    slug: "classic-cotton-shirt",
    name: "Classic Cotton Shirt",
    category: "mens-fashion",
    price: 2490,
    description:
      "A versatile cotton shirt made for everyday comfort and effortless style.",
    image:
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85",
    featured: true,
  },
  {
    id: "dress-floral",
    slug: "floral-day-dress",
    name: "Floral Day Dress",
    category: "womens-fashion",
    price: 3290,
    description:
      "A light, easy dress with a graceful floral print.",
    image:
      "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85",
    featured: true,
  },
  {
    id: "sneakers",
    slug: "everyday-sneakers",
    name: "Everyday Sneakers",
    category: "mens-fashion",
    price: 3890,
    description:
      "Comfortable everyday sneakers with a clean, timeless profile.",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    featured: true,
  },
  {
    id: "watch",
    slug: "classic-wristwatch",
    name: "Classic Wristwatch",
    category: "watches",
    price: 4590,
    description:
      "A refined watch that pairs easily with workday and weekend looks.",
    image:
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=85",
    featured: true,
  },
  {
    id: "kids-set",
    slug: "kids-cotton-set",
    name: "Kids Cotton Set",
    category: "kids",
    price: 1890,
    description:
      "A soft cotton set designed for busy days and easy movement.",
    image:
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "tote",
    slug: "everyday-canvas-tote",
    name: "Canvas Tote",
    category: "accessories",
    price: 990,
    description:
      "A sturdy, reusable canvas tote for everyday essentials.",
    image:
      "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=85",
  },
];
