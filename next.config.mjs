/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    outputFileTracingIncludes: {
      "/**": ["./prisma/runtime.db", "./node_modules/.prisma/client/**"],
    },
  },
};

export default nextConfig;

