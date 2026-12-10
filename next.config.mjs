import withBundleAnalyzer from '@next/bundle-analyzer'
import nextTranslate from 'next-translate-plugin'
import withPlaiceholder from '@plaiceholder/next'
import http from './next.http.config.mjs'

/** @type {import('next').NextConfig} */
const nextConfig = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true'
})(
  withPlaiceholder(
    nextTranslate({
      reactStrictMode: true,
      poweredByHeader: false,
      serverExternalPackages: ['sharp', 'fast-average-color-node'],
      // Without this the client bundle has no `ORIGIN`, so anything built with
      // `getAbsoluteUrl` resolves to a different host than the server did and
      // React reports a hydration mismatch.
      env: {ORIGIN: process.env.ORIGIN ?? ''},
      images: {
        deviceSizes: [640, 1080, 1920],
        imageSizes: [],
        loader: 'custom',
        loaderFile: './lib/image-loader.js'
      },
      i18n: {
        locales: ['es', 'ca', 'en'],
        defaultLocale: 'es'
      },
      async redirects() {
        return http.redirects
      },
      async rewrites() {
        return http.rewrites
      },
      async headers() {
        return http.headers
      },
      turbopack: {
        rules: {
          '*.svg': {
            loaders: ['@svgr/webpack'],
            as: '*.js'
          }
        }
      },
      webpack: config => {
        // `use-shopping-cart` imports Stripe.js for its side effect, which
        // injects the script and sets Stripe's cookies on every page that loads
        // it. The checkout redirects to a Stripe-hosted URL, so the script is
        // never needed here, and the pure build only loads it when asked to.
        config.resolve.alias['@stripe/stripe-js$'] = '@stripe/stripe-js/pure'

        config.module.rules.push({
          test: /\.svg$/,
          use: ['@svgr/webpack']
        })

        return config
      }
    })
  )
)

export default nextConfig
