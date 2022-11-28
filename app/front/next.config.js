const { i18n } = require('./next-i18next.config')
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true'
})

module.exports = withBundleAnalyzer({
  basePath: '/ax/saam',

  // rewrites: () => [
  //   {
  //     source: '/:path((?!_next|\\/ax\\/saam).*)',
  //     destination: 'http://outside/:path',
  //     basePath: false
  //   }
  // ],

  i18n,

  compress: false, // nginx handles compression
  poweredByHeader: false,

  webpack: (config) => {
    config.module.rules = config.module.rules.concat([
      {
        test: /-t\.html$/,
        exclude: /node_modules/,
        use: [
          {
            loader: 'html-loader',
            options: {
              sources: false
            }
          },
          {
            loader: 'nunjucks-html-loader',
            options: {
              jinjaCompat: true,
              searchPaths: ['./src/imports/cc_template']
            }
          }
        ]
      },
      {
        test: /\.svg$/i,
        issuer: /\.[jt]sx?$/,
        loader: 'svg-sprite-loader'
      },
      {
        test: /\.node$/,
        loader: 'node-loader'
      }
    ])

    return config
  }
})
