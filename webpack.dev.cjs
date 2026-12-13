/**
 * Development server: serves the example pages with live reload.
 *
 *   npm run dev  ->  http://localhost:8080/examples/ (next free port if 8080 is busy;
 *                   the actual URL is printed on startup)
 *
 * The bundle is built in memory and served at /dist/, so example pages
 * reference ../dist/maxi-editor.min.js exactly as they would in production.
 */
const path = require('path');
const common = require('./webpack.common.cjs');

module.exports = {
  ...common,
  mode: 'development',
  devtool: 'eval-source-map',
  devServer: {
    static: {
      directory: path.resolve(__dirname),
      watch: {
        paths: [path.resolve(__dirname, 'examples')]
      }
    },
    devMiddleware: {
      publicPath: '/dist/'
    },
    port: 'auto', // 8080, or the next free port if it is taken
    open: '/examples/',
    hot: false,
    liveReload: true
  }
};
