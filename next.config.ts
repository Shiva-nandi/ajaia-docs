import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@libsql/client", "mammoth", "sanitize-html"],
};

export default nextConfig;
