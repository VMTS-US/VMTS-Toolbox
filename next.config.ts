import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        // Allow any https image host — safe for an internal tool
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
