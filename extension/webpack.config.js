const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const webpack = require('webpack');

const URLS = {
  local: 'http://localhost:3000',
  production: 'https://www.tokentint.xyz'
};

module.exports = (env = {}, argv = {}) => {
  const target = env.target || (argv.mode === 'development' ? 'local' : 'production');
  const appBaseUrl = env.baseUrl || URLS[target];

  if (!appBaseUrl) {
    throw new Error(`Unknown TokenTint target: ${target}. Use local or production.`);
  }

  return {
    entry: {
      popup: './src/popup/popup.ts',
      options: './src/settings/settings.ts',
      background: './src/background/background.ts'
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].js',
      clean: true
    },
    // Chrome MV3 extension pages and service workers disallow eval-based
    // source-map wrappers in every build mode.
    devtool: 'cheap-module-source-map',
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader']
        }
      ]
    },
    resolve: {
      extensions: ['.ts', '.js']
    },
    plugins: [
      new webpack.DefinePlugin({
        __TOKENTINT_APP_BASE_URL__: JSON.stringify(appBaseUrl)
      }),
      new webpack.BannerPlugin({
        banner: `TokenTint build target: ${target} | ${appBaseUrl} | ${new Date().toISOString()}`
      }),
      new CopyPlugin({
        patterns: [
          {
            from: 'public/manifest.json',
            to: 'manifest.json',
            transform(content) {
              const manifest = JSON.parse(content.toString());
              if (target === 'local') {
                manifest.host_permissions = [
                  ...(manifest.host_permissions || []),
                  'http://localhost:3000/*'
                ];
              }
              return JSON.stringify(manifest, null, 2);
            }
          },
          { from: 'public/popup.html', to: 'popup.html' },
          { from: 'public/options.html', to: 'options.html' },
          { from: '../website/public/images/icons', to: 'icons' },
          { from: '_locales', to: '_locales' }
        ]
      })
    ]
  };
};
