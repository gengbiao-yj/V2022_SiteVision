module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: {
          browsers: ['> 1%', 'last 2 versions', 'not dead'] // 浏览器兼容范围
        },
        useBuiltIns: 'entry', // 按需引入 polyfill
        corejs: 3 // 使用 core-js 3
      }
    ]
  ]
};
