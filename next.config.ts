import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "jb-assets.sgp1.cdn.digitaloceanspaces.com",
      },
      {
        protocol: "https",
        hostname: "cf.shopee.co.id",
      },
    ],
  },
};

export default nextConfig;
