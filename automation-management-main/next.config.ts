import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false,
  // swcMinify: true,
  experimental: {
    //  appDir: true, // Ensure App Router is explicitly enabled
    externalDir: true, // Ensure API Routes are explicitly enabled
    serverComponentsExternalPackages: ['jsonpath', '@inngest/workflow-kit']
  },

  // Webpack configuration for Node.js polyfills and Supabase
  webpack: (config: any, { isServer }: { isServer: boolean }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        os: false,
        crypto: false,
        stream: false,
        buffer: false,
        util: false,
        url: false,
        querystring: false,
      };
    }

    // Suppress Supabase realtime warnings
    config.module = config.module || {};
    config.module.unknownContextCritical = false;
    config.module.exprContextCritical = false;

    return config;
  },
  // Add this to help with potential trailing slash issues
  trailingSlash: false,
  // Improve build output for debugging
  output: 'standalone',
};

export default nextConfig;