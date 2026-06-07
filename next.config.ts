import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    // sql.js needs its WASM file available at runtime
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
    };
    return config;
  },
  experimental: {
    serverComponentsExternalPackages: ["sql.js"],
  },
};

export default nextConfig;
