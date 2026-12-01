import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false, // Prevents double-mount of Phaser canvas in dev
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
