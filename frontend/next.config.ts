import type { NextConfig } from 'next';

const backendOrigin = (
  process.env.BACKEND_API_URL || 'https://smarttaskmanager-production-8b34a20f.up.railway.app'
).replace(/\/+$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;