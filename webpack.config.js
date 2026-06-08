const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = (env = {}) => {
  const isDev = !!env.development;
  const standalone = !!env.standalone;

  const plugins = [
    new HtmlWebpackPlugin({ template: './public/index.html' })
  ];

  if (!standalone) {
    plugins.push(new ModuleFederationPlugin({
      name: 'remoteApp',
      filename: 'remoteEntry.js',
      exposes: {
        './TableFormatView': './src/Editor',
      },
      shared: {
        react: { singleton: true, eager: false, requiredVersion: '^18.1.0' },
        'react-dom': { singleton: true, eager: false, requiredVersion: '^18.1.0' }
      }
    }));
  }

  return {
    mode: isDev ? 'development' : 'production',
    entry: path.resolve(__dirname, './src/index'),
    devServer: {
      port: 3001,
      static: path.resolve(__dirname, 'dist'),
      hot: true,
      headers: { 'Access-Control-Allow-Origin': '*' },
      allowedHosts: 'all',
      host: '0.0.0.0',
      historyApiFallback: true,
    },
    output: {
      publicPath: 'auto',
      clean: true,
      library: standalone ? { name: 'RemoteApp', type: 'window' } : undefined,
    },
    module: {
      rules: [
        { test: /\.(js|jsx)$/, exclude: /node_modules/, use: 'babel-loader' },
        { test: /\.css$/, use: ['style-loader', 'css-loader'] },
        {
          test: /\.(png|jpg|jpeg|gif|svg)$/i,
          type: 'asset/resource',
        },
      ]
    },
    resolve: { extensions: ['.js', '.jsx'] },
    plugins,
    performance: { hints: false },
    optimization: standalone ? {} : { splitChunks: { chunks: 'all' } }
  }
}
