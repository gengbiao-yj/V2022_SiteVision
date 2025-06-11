const { defineConfig } = require('@vue/cli-service');
const path = require('path');
const AutoImport = require('unplugin-auto-import/webpack');
const Components = require('unplugin-vue-components/webpack');
const { ElementPlusResolver } = require('unplugin-vue-components/resolvers');
const CompressionWebpackPlugin = require('compression-webpack-plugin');
const port = process.env.VUE_APP_PORT; // 设置端口
function resolve(dir) {
  return path.join(__dirname, dir);
}

const config = defineConfig({
  transpileDependencies: true,
  publicPath: process.env.VUE_APP_ROUTER_BASE_PATH,
  outputDir: `dist_${process.env.NODE_ENV}`, // 设置不同环境的打包输出地址
  chainWebpack: config => {
    config.plugin('AutoImport').use(
      AutoImport({
        /*  element plus 按需引入
        ------------------------------------------------ */
        resolvers: [ElementPlusResolver()],
        /*  vue Api 全局引入
        ------------------------------------------------ */
        imports: ['vue', 'vue-router'],
        // 关闭 eslint 检查
        eslintrc: {
          enabled: true
        }
      })
    );
    config
      .plugin('Components')
      .use(Components({ resolvers: [ElementPlusResolver()] }));

    // 开启 gzip
    if (process.env.NODE_ENV === 'product') {
      config.plugin('compression').use(CompressionWebpackPlugin, [
        {
          filename: '[path][base].gz[query]',
          algorithm: 'gzip',
          test: /\.(js|css|html|svg)$/,
          threshold: 8192,
          minRatio: 0.8
        }
      ]);
    }
    // 图片压缩（npm包安装失败，停用）
    // if (process.env.NODE_ENV === 'product') {
    //   // 图片压缩规则
    //   config.module
    //     .rule('images')
    //     .test(/\.(png|jpe?g|gif|svg|webp)(\?.*)?$/)
    //     .use('image-webpack-loader')
    //     .loader('image-webpack-loader')
    //     .options({
    //       mozjpeg: { progressive: true, quality: 65 }, // JPEG压缩
    //       optipng: { enabled: false }, // 禁用PNG压缩（可启用）
    //       pngquant: { quality: [0.65, 0.9], speed: 4 }, // PNG压缩
    //       gifsicle: { interlaced: false }, // GIF压缩
    //       webp: { quality: 75 } // WEBP压缩
    //     })
    //     .end();
    // }
    /*  标题
    ------------------------------------------------ */
    // config.plugin('html').tap(args => {
    //   args[0].title = '主页';
    //   return args;
    // });
  },
  devServer: {
    client: {
      progress: true
    },
    port,
    open: {
      target: `http://localhost:${port}/`
    }, // 热编译完成自动打开浏览器
    proxy: {
      '/uatProxy': {
        target: 'http://222.71.8.115:58089/api',
        pathRewrite: { '^/uatProxy': '' }
        // ws: true, //用于支持websocket
        // changeOrigin: true //用于控制请求头中的host值
      },
      '/prodProxy': {
        target: 'http://pt.rls.com.cn:28089/api',
        pathRewrite: { '^/prodProxy': '' }
      }
    }
  },
  configureWebpack: {
    resolve: {
      /*  路径别名设置
      ------------------------------------------------ */
      alias: {
        '@comps': '@/components',
        '#': resolve('public')
      }
    },
    // 开启分离 js
    optimization: {
      runtimeChunk: 'single',
      splitChunks: {
        chunks: 'all',
        maxInitialRequests: Infinity,
        minSize: 20000,
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name(module) {
              // get the name. E.g. node_modules/packageName/not/this/part.js
              // or node_modules/packageName
              const packageName = module.context.match(
                /[\\/]node_modules[\\/](.*?)([\\/]|$)/
              )[1];
              // npm package names are URL-safe, but some servers don't like @ symbols
              return `npm.${packageName.replace('@', '')}`;
            }
          }
        }
      }
    }
  },
  pluginOptions: {
    /*  复制 ./src/assets/scss/global.scss文件，到每个vue组件文件中
    ------------------------------------------------ */
    'style-resources-loader': {
      preProcessor: 'scss',
      patterns: [
        // 绝对路径,不能使用 alias 中配置的别名路径，如@表示的src
        path.resolve(__dirname, './src/scss/global.scss')
      ]
    }
  }
});
module.exports = config;
