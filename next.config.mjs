/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Phase 6.5A — every route must survive a direct visit AND a hard refresh.
  // All app routes are real Next routes (no client-only router), so the only
  // gap was legacy slugs that people still have bookmarked or that other
  // copies of the site link to. Those get a permanent 301, handled by the
  // framework so it works on /calculator/ and /calculator?x=1 alike.
  redirects: async () => {
    return [
      { source: '/calculator', destination: '/hisse', permanent: true },
      { source: '/calculator/:path*', destination: '/hisse', permanent: true },
      { source: '/hisse-calculator', destination: '/hisse', permanent: true },
      { source: '/hisse-calculator/:path*', destination: '/hisse', permanent: true },
      // The Phase-5 rename: /flow is the old guided flow, now the calculator.
      { source: '/flow', destination: '/hisse', permanent: true },
      { source: '/flow/:path*', destination: '/hisse', permanent: true }
    ];
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' }
      ]
    }
  ]
};

export default nextConfig;
