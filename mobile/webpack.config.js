const fs = require('fs');
const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

const brand = require('./src/shared/brand.json');
const env = require('./src/config/env.generated.json');

const address = new URL(env.webOrigin);
/** With a slash at both ends: `/`, or `/tuhfa/` on GitHub's pages. */
const folder = address.pathname.replace(/\/?$/, '/');
const isDemo = env.name === 'demo';

/** Plain pages. The stores link to them, so they must work without the app or JavaScript. */
const LEGAL_PAGES = ['terms', 'privacy', 'delete-account'];
const templateParameters = {
  brand,
  supportEmail: env.supportEmail,
  webOrigin: env.webOrigin,
  host: address.origin,
  folder,
  isPublic: env.name === 'production',
  isHosted: !['demo', 'local'].includes(env.name),
  legalStyle: fs.readFileSync(path.resolve(__dirname, 'web/legal/style.css'), 'utf8'),
};

/**
 * The demo is the same app with the real backend, both in the browser tab. Here the libraries that would talk to a
 * server are replaced by the files in mobile/demo.
 */
const at = (...names) => path.resolve(__dirname, ...names);
const DEMO = {
  ...Object.fromEntries(['app', 'app-check', 'auth', 'firestore', 'functions', 'storage'].map((name) => [`firebase/${name}$`, at('demo/client.js')])),
  ...Object.fromEntries(['app', 'auth', 'firestore', 'storage'].map((name) => [`firebase-admin/${name}$`, at('demo/server.cjs')])),
  ...Object.fromEntries(['logger', 'params', 'v2/firestore', 'v2/https', 'v2/scheduler'].map((name) => [`firebase-functions/${name}$`, at('demo/server.cjs')])),
  [at('../functions/shared')]: at('src/shared/index.ts'),
  [at('src/demo/DemoBar')]: at('demo/DemoBar.tsx'),
  openai: false,
  sharp: at('demo/sharp.cjs'),
};

module.exports = (_, argv = {}) => {
  const isProduction = argv.mode === 'production';

  return {
    mode: isProduction ? 'production' : 'development',
    target: 'web',
    entry: { early: path.resolve(__dirname, 'src/early.web.ts'), app: path.resolve(__dirname, 'index.web.js') },
    output: {
      path: path.resolve(__dirname, 'dist'),
      // The hash lets Hosting cache the file for a year: a new build gets a new name.
      filename: isProduction ? '[name].[contenthash:10].js' : '[name].js',
      chunkFilename: isProduction ? 'js/[name].[contenthash:10].js' : 'js/[name].js',
      clean: true,
      publicPath: folder,
    },
    devtool: isProduction ? 'source-map' : 'eval-cheap-module-source-map',
    stats: isProduction ? 'normal' : 'errors-warnings',
    resolve: {
      alias: {
        'react-native$': 'react-native-web',
        // Firestore needs it only for "pipeline" queries, which this app does not use. A sixth of the download.
        re2js: false,
        ...(isDemo ? DEMO : null),
      },
      extensions: [
        '.web.tsx',
        '.tsx',
        '.web.ts',
        '.ts',
        '.web.jsx',
        '.jsx',
        '.web.js',
        '.js',
        '.json',
      ],
    },
    module: {
      rules: [
        {
          test: /\.m?js$/,
          resolve: {
            fullySpecified: false,
          },
        },
        {
          test: /\.[jt]sx?$/,
          // The backend is in the demo as it is.
          exclude: [/node_modules/, at('../functions')],
          use: {
            loader: 'babel-loader',
            options: {
              cacheDirectory: true,
              configFile: path.resolve(__dirname, 'babel.config.js'),
            },
          },
        },
        {
          test: /\.css$/i,
          use: ['style-loader', 'css-loader'],
        },
        {
          test: /\.(png|jpe?g|gif|webp|svg|ttf|otf|woff2?|eot)$/i,
          type: 'asset/resource',
          generator: { filename: 'assets/[name].[contenthash:10][ext]' },
        },
      ],
    },
    plugins: [
      new webpack.DefinePlugin({
        __DEV__: JSON.stringify(!isProduction),
        'process.env.NODE_ENV': JSON.stringify(isProduction ? 'production' : 'development'),
        ...(isDemo ? { 'process.env.FIREBASE_STORAGE_EMULATOR_HOST': 'undefined' } : null),
      }),
      ...(isDemo ? [new webpack.NormalModuleReplacementPlugin(/^node:crypto$/, at('demo/server.cjs'))] : []),
      // GitHub's pages answer with 404.html when there is no file for an address, and the app finds its way from there.
      ...(isDemo ? ['index.html', '404.html'] : ['index.html']).map(
        (filename) =>
          new HtmlWebpackPlugin({
            template: path.resolve(__dirname, 'web/index.html'),
            filename,
            chunks: ['early', 'app'],
            chunksSortMode: 'manual',
            templateParameters,
          })
      ),
      ...[...LEGAL_PAGES.map((page) => `legal/${page}.html`), 'app.webmanifest', 'robots.txt'].map(
        (file) =>
          new HtmlWebpackPlugin({
            template: `html-webpack-plugin/lib/loader.js!${path.resolve(__dirname, 'web', file)}`,
            filename: file,
            inject: false,
            minify: file.endsWith('.html') ? 'auto' : false,
            templateParameters,
          })
      ),
    ],
    devServer: {
      // Other devices on the Wi-Fi: npm run web -- --host 0.0.0.0
      host: 'localhost',
      port: 3000,
      hot: true,
      historyApiFallback: true,
      static: false,
      client: {
        overlay: {
          errors: true,
          warnings: false,
        },
      },
    },
    performance: {
      hints: false,
    },
  };
};
