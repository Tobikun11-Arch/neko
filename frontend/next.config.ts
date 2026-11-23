import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Mockup photos (Unsplash License). Remove once the shelter's own photos are in cloud storage.
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
