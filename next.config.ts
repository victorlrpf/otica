import type { NextConfig } from "next";

// O app roda no navegador (dados no localStorage), então Cache Components e
// Partial Prefetching ficam desligados: não há dados de servidor para pré-renderizar.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
