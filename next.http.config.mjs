const isDev = process.env.NODE_ENV !== 'production'

// Everything the site loads from outside its own origin: Google Analytics
// (script, beacons and pixel) and the OpenStreetMap tiles of the map. Stripe is
// absent on purpose, since the checkout is a plain redirect to its hosted page.
// Pages Router has no per-request nonce without giving up static pages, so
// there is no inline script to allow either: the data blocks (`__NEXT_DATA__`,
// JSON-LD) are not executed, and the dev server alone needs `eval` and its
// websocket for fast refresh.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' https://*.googletagmanager.com${isDev ? " 'unsafe-eval'" : ''}`,
  // React renders `style` attributes into the HTML, which only `unsafe-inline`
  // allows, and Leaflet positions the map with them.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self' data:",
  `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com${isDev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests'
].join('; ')

const securityHeaders = [
  {key: 'Content-Security-Policy', value: contentSecurityPolicy},
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  // Superseded by `frame-ancestors`, kept for the browsers that only read this.
  {key: 'X-Frame-Options', value: 'DENY'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()'
  }
]

const http = {
  headers: [
    {
      source: '/:path*',
      headers: securityHeaders
    },
    {
      source: '/:path*',
      has: [
        {
          type: 'host',
          value: 'kikoruiz.vercel.app'
        }
      ],
      headers: [
        {
          key: 'X-Robots-Tag',
          value: 'noindex'
        }
      ]
    },
    // The images are files in `public`, which Vercel serves telling the browser
    // to check with the server every time. A day is plenty to keep them in the
    // browser, and an old copy can still be shown for a month while the new
    // one is fetched, so a re-edited picture does not stay stale for long.
    ...[
      '/pictures/optimized/:file*',
      '/optimized/:file*',
      '/avatar.jpg',
      '/logo.png',
      // The icons and the manifest are tiny and almost never change, yet they
      // were asked about on every visit and the manifest sits in the chain of
      // requests that Lighthouse measures.
      '/favicon.png',
      '/favicon-32.png',
      '/apple-touch-icon.png',
      '/icon-192.png',
      '/icon-512.png',
      '/site.webmanifest'
    ].map(source => ({
      source,
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=86400, stale-while-revalidate=2592000'
        }
      ]
    })),
    // Opening a picture through a query param still works, for the links that
    // were shared before every picture had a URL of its own, but only that URL
    // belongs in the index.
    {
      source: '/:path*',
      has: [{type: 'query', key: 'foto'}],
      headers: [{key: 'X-Robots-Tag', value: 'noindex, follow'}]
    },
    {
      source: '/:path*',
      has: [{type: 'query', key: 'picture'}],
      headers: [{key: 'X-Robots-Tag', value: 'noindex, follow'}]
    }
  ],
  redirects: [
    // A gallery tag's URL comes from its translated name, so renaming the one
    // for this land to what it is actually called moved its three pages. They
    // were indexed under the old names, and a tag page is the kind of URL
    // people link to, so the old ones keep pointing at the new.
    {
      // `es` is the default locale, so it carries no prefix in the URL, but a
      // `locale: false` rule still has to name it to match, per this version's
      // redirects guide.
      source: '/es/galeria/tags/comunidad-valenciana',
      destination: '/galeria/tags/pais-valencia',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/galeria/tags/comunitat-valenciana',
      destination: '/ca/galeria/tags/pais-valencia',
      locale: false,
      permanent: true
    },
    {
      source: '/en/gallery/tags/comunitat-valenciana',
      destination: '/en/gallery/tags/pais-valencia',
      locale: false,
      permanent: true
    },
    {
      source: '/en/galeria',
      destination: '/en/gallery',
      locale: false,
      permanent: true
    },
    // The redirect above only covered the index: the physical route behind
    // every other English gallery page stayed reachable and crawlable under
    // its own URL, a canonical tag pointing elsewhere notwithstanding, which
    // is how Google kept finding and cataloguing it as a duplicate.
    {
      source: '/en/galeria/tags/:tag',
      destination: '/en/gallery/tags/:tag',
      locale: false,
      permanent: true
    },
    {
      source: '/en/galeria/:slug/:picture',
      destination: '/en/gallery/:slug/:picture',
      locale: false,
      permanent: true
    },
    {
      source: '/en/galeria/:slug',
      destination: '/en/gallery/:slug',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/tienda',
      destination: '/ca/botiga',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/tenda',
      destination: '/ca/botiga',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/tenda/impressions',
      destination: '/ca/botiga/impressions',
      locale: false,
      permanent: true
    },
    {
      source: '/en/tienda',
      destination: '/en/store',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/tienda/impresiones',
      destination: '/ca/botiga/impressions',
      locale: false,
      permanent: true
    },
    {
      source: '/en/tienda/impresiones',
      destination: '/en/store/prints',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/tienda/descargas',
      destination: '/ca/botiga/descarregues',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/tenda/descarregues',
      destination: '/ca/botiga/descarregues',
      locale: false,
      permanent: true
    },
    {
      source: '/en/tienda/descargas',
      destination: '/en/store/downloads',
      locale: false,
      permanent: true
    },
    {
      source: '/en/sobre-mi',
      destination: '/en/about-me',
      locale: false,
      permanent: true
    },
    {
      source: '/en/sobre-mi/curriculum',
      destination: '/en/about-me/resume',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/politica-de-privacidad',
      destination: '/ca/politica-de-privacitat',
      locale: false,
      permanent: true
    },
    {
      source: '/en/politica-de-privacidad',
      destination: '/en/privacy-policy',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/politica-de-cookies',
      destination: '/ca/politica-de-galetes',
      locale: false,
      permanent: true
    },
    {
      source: '/en/politica-de-cookies',
      destination: '/en/cookies-policy',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/derechos-de-autor',
      destination: '/ca/drets-d-autor',
      locale: false,
      permanent: true
    },
    {
      source: '/en/derechos-de-autor',
      destination: '/en/copyright',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/terminos-y-condiciones',
      destination: '/ca/termes-i-condicions',
      locale: false,
      permanent: true
    },
    {
      source: '/en/terminos-y-condiciones',
      destination: '/en/terms-and-conditions',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/aviso-legal',
      destination: '/ca/avis-legal',
      locale: false,
      permanent: true
    },
    {
      source: '/en/aviso-legal',
      destination: '/en/legal-notice',
      locale: false,
      permanent: true
    },
    {
      source: '/ca/licencia-de-descargas',
      destination: '/ca/llicencia-de-descarregues',
      locale: false,
      permanent: true
    },
    {
      source: '/en/licencia-de-descargas',
      destination: '/en/downloads-licence',
      locale: false,
      permanent: true
    }
  ],
  rewrites: [
    {
      source: '/en/gallery',
      destination: '/en/galeria',
      locale: false
    },
    {
      source: '/en/gallery/:slug',
      destination: '/en/galeria/:slug',
      locale: false
    },
    {
      source: '/en/gallery/tags/:tag',
      destination: '/en/galeria/tags/:tag',
      locale: false
    },
    {
      source: '/en/gallery/:slug/:picture',
      destination: '/en/galeria/:slug/:picture',
      locale: false
    },
    {
      source: '/ca/botiga',
      destination: '/ca/tienda',
      locale: false
    },
    {
      source: '/en/store',
      destination: '/en/tienda',
      locale: false
    },
    {
      source: '/ca/botiga/impressions',
      destination: '/ca/tienda/impresiones',
      locale: false
    },
    {
      source: '/en/store/prints',
      destination: '/en/tienda/impresiones',
      locale: false
    },
    {
      source: '/ca/botiga/descarregues',
      destination: '/ca/tienda/descargas',
      locale: false
    },
    {
      source: '/en/store/downloads',
      destination: '/en/tienda/descargas',
      locale: false
    },
    {
      source: '/en/about-me',
      destination: '/en/sobre-mi',
      locale: false
    },
    {
      source: '/en/about-me/resume',
      destination: '/en/sobre-mi/curriculum',
      locale: false
    },
    {
      source: '/ca/politica-de-privacitat',
      destination: '/ca/politica-de-privacidad',
      locale: false
    },
    {
      source: '/en/privacy-policy',
      destination: '/en/politica-de-privacidad',
      locale: false
    },
    {
      source: '/ca/politica-de-galetes',
      destination: '/ca/politica-de-cookies',
      locale: false
    },
    {
      source: '/en/cookies-policy',
      destination: '/en/politica-de-cookies',
      locale: false
    },
    {
      source: '/ca/drets-d-autor',
      destination: '/ca/derechos-de-autor',
      locale: false
    },
    {
      source: '/en/copyright',
      destination: '/en/derechos-de-autor',
      locale: false
    },
    {
      source: '/ca/termes-i-condicions',
      destination: '/ca/terminos-y-condiciones',
      locale: false
    },
    {
      source: '/en/terms-and-conditions',
      destination: '/en/terminos-y-condiciones',
      locale: false
    },
    {
      source: '/ca/avis-legal',
      destination: '/ca/aviso-legal',
      locale: false
    },
    {
      source: '/en/legal-notice',
      destination: '/en/aviso-legal',
      locale: false
    },
    {
      source: '/ca/llicencia-de-descarregues',
      destination: '/ca/licencia-de-descargas',
      locale: false
    },
    {
      source: '/en/downloads-licence',
      destination: '/en/licencia-de-descargas',
      locale: false
    }
  ]
}

export default http
