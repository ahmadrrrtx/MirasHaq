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
      // Phase-5 renamed the calculator to /hisse. `permanent: true` in Next maps
      // to 308; the Phase-6.5A acceptance criterion is a literal 301, so set the
      // status code explicitly on every legacy slug.
      { source: '/calculator', destination: '/hisse', statusCode: 301 },
      { source: '/calculator/:path*', destination: '/hisse', statusCode: 301 },
      { source: '/hisse-calculator', destination: '/hisse', statusCode: 301 },
      { source: '/hisse-calculator/:path*', destination: '/hisse', statusCode: 301 },
      { source: '/flow', destination: '/hisse', statusCode: 301 },
      { source: '/flow/:path*', destination: '/hisse', statusCode: 301 }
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
