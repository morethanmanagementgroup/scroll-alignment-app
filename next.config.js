/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: true },
  images: {
    // Uploaded media is served from Supabase Storage's public "media" bucket.
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' }],
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    // The place dataset is read from disk at runtime; make sure Vercel ships it
    // with the routes that need it.
    outputFileTracingIncludes: {
      '/api/places/search': ['./data/cities.json'],
      '/api/birth/confirm': ['./data/cities.json', './data/tz-transitions.json'],
    },
  },
}
nextConfig.headers = async () => [
  {
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    ],
  },
]
// Short links for social bios and posts. Query strings (UTM tags) carry through.
nextConfig.redirects = async () => [
  { source: '/beyond-the-brainz', destination: '/brainz', permanent: false },
  { source: '/beyondthebrainz', destination: '/brainz', permanent: false },
  { source: '/b365', destination: '/brainz365', permanent: false },
  // My Sky replaced these member pages (Dec 2026).
  { source: '/streak', destination: '/sky', permanent: false },
  { source: '/calendar', destination: '/sky', permanent: false },
  { source: '/library', destination: '/sky', permanent: false },
]
module.exports = nextConfig
