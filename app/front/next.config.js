// @ts-check

const i18nConfig = require('./next-i18next.config.js')
const bundleAnalyzer = require('@next/bundle-analyzer')

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true'
})

/** @type {import('next').NextConfig} */
const config = withBundleAnalyzer({
  basePath: '/ax/saam',

  // rewrites: () => [
  //   {
  //     source: '/:path((?!_next|\\/ax\\/saam).*)',
  //     destination: 'http://outside/:path',
  //     basePath: false
  //   }
  // ],

  i18n: i18nConfig.i18n,

  compress: false, // nginx handles compression
  poweredByHeader: false,

  transpilePackages: [
    '@ant-design/icons',
    '@ant-design/icons-svg',
    'rc-util',
    'rc-pagination',
    'rc-picker'
  ],

  webpack: (config) => {
    config.module.rules = config.module.rules.concat([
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

module.exports = config