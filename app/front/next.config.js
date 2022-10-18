const { i18n } = require('./next-i18next.config')

module.exports = {
  basePath: '/ax/saam',

  rewrites: () => [
    {
      source: '/:path((?!_next|\\/ax\\/saam).*)',
      destination: 'http://outside/:path',
      basePath: false
    }
  ],

  i18n,

  compress: false, // nginx handles compression
  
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
        use: ['svg-sprite-loader']
      },
      {
        test: /\.node$/,
        loader: "node-loader",
      },
    ])

    return config
  }
}
