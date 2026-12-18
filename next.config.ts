import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output keeps the production Docker image to a copied
  // node_modules subset instead of the full dev tree.
  output: "standalone",
};

export default nextConfig;
