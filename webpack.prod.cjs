/**
 * Production build: minified UMD bundle + extracted CSS in dist/.
 */
const TerserPlugin = require('terser-webpack-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const common = require('./webpack.common.cjs');

module.exports = {
  ...common,
  mode: 'production',
  output: {
    ...common.output,
    clean: true
  },
  // ProseMirror makes up most of the bundle (~110 KB gzipped in total)
  performance: {
    maxAssetSize: 420 * 1024,
    maxEntrypointSize: 460 * 1024
  },
  optimization: {
    minimize: true,
    minimizer: [
      new TerserPlugin({
        terserOptions: {
          compress: {
            // Keep console.warn/error: they report misconfiguration
            pure_funcs: ['console.log', 'console.debug', 'console.info']
          },
          output: {
            comments: false
          }
        },
        extractComments: false
      }),
      new CssMinimizerPlugin()
    ]
  }
};
