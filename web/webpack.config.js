const path = require('node:path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = (_env, argv) => {
  const production = argv.mode === 'production';
  return {
    entry: './src/index.tsx',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: production ? '[name].[contenthash].js' : '[name].js',
      clean: true,
    },
    resolve: { extensions: ['.tsx', '.ts', '.js'] },
    devtool: production ? 'source-map' : 'eval-cheap-module-source-map',
    module: {
      rules: [
        {
          test: /\.[jt]sx?$/,
          exclude: /node_modules/,
          loader: 'babel-loader',
          // Babel otherwise falls back to "development" and emits jsxDEV calls,
          // which React's production runtime does not provide.
          options: { envName: production ? 'production' : 'development' },
        },
        {
          test: /\.css$/,
          use: [production ? MiniCssExtractPlugin.loader : 'style-loader', 'css-loader'],
        },
        { test: /\.(woff2?|ttf|eot|svg|png)$/, type: 'asset/resource' },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({ template: './src/index.html' }),
      ...(production ? [new MiniCssExtractPlugin({ filename: '[name].[contenthash].css' })] : []),
    ],
    performance: { hints: false },
    devServer: {
      port: 5181,
      historyApiFallback: true,
      proxy: [
        { context: ['/api/keys'], target: 'http://localhost:8093', pathRewrite: { '^/api': '' } },
        {
          context: ['/api/markings'],
          target: 'http://localhost:8094',
          pathRewrite: { '^/api': '' },
        },
      ],
    },
  };
};
