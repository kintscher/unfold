import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  transpilePackages: ['@unfold-ui/core', '@unfold-ui/react'],
};

export default config;
