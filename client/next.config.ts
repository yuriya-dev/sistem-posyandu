import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  experimental: {
    optimizePackageImports: ["lucide-react", "@phosphor-icons/react", "recharts"],
  },
};

export default nextConfig;
