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
module.exports = nextConfig
