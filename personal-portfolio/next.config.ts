import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_PERSONAL_PORTFOLIO_BASE_PATH ?? "",
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
