import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "zaroypxbqbexmlgjgtdc.supabase.co",
        pathname:
          "/storage/v1/object/public/product-images/**",
      },
    ],
  },
};

export default nextConfig;
