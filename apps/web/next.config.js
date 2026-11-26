/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
      },
    ],
  },
  env: {
    FASTAPI_URL: process.env.FASTAPI_URL || 'http://localhost:8000',
  },
  async rewrites() {
    return [
      {
        source: '/api/recommender/:path*',
        destination: `${process.env.FASTAPI_URL || 'http://localhost:8000'}/:path*`,
      },
    ];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.alias['@playwright/test'] = false;
    }
    return config;
  },
};

module.exports = nextConfig;