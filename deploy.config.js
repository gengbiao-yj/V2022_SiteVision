/** @format */

module.exports = {
  projectName: '址见地图', // 项目名称
  // privateKey: '/Users/fuchengwei/.ssh/id_rsa',
  passphrase: '',
  cluster: [], // 集群部署配置，要同时部署多台配置此属性如: ['dev', 'test', 'prod']
  test: {
    // 环境对象
    name: 'SW测试环境址见地图', // 环境名称
    script: 'yarn run build:test', // 打包命令
    host: '114.115.173.152', // 服务器地址
    port: 5000, // 服务器端口号
    username: 'root', // 服务器登录用户名
    password: 'Ptsoft2022', // 服务器登录密码
    distPath: 'dist_test', // 本地打包生成目录
    webDir: '/usr/local/nginx/sitesvision-web', // 服务器部署路径（不可为空或'/'）
    // bakDir: '/usr/local/nginx/semir-render-uat-backup', // 备份路径 (打包前备份之前部署目录 最终备份路径为 /usr/local/nginx/backup/html.zip)
    isRemoveRemoteFile: true, // 是否删除远程文件（默认true）
    isRemoveLocalFile: false // 是否删除本地文件（默认true）
  },
  prod: {
    // 环境对象
    name: '址见正式环境地图', // 环境名称
    script: 'npm run build:prod', // 打包命令
    host: '114.115.137.71', // 服务器地址
    port: 22, // 服务器端口号
    username: 'root', // 服务器登录用户名
    password: 'ptsoft@SW_2022', // 服务器登录密码
    distPath: 'dist_prod', // 本地打包生成目录
    webDir: '/usr/local/nginx/sitesvision-web', // 服务器部署路径（不可为空或'/'）
    // bakDir: '/usr/local/nginx/semir-render-uat-backup', // 备份路径 (打包前备份之前部署目录 最终备份路径为 /usr/local/nginx/backup/html.zip)
    isRemoveRemoteFile: true, // 是否删除远程文件（默认true）
    isRemoveLocalFile: false // 是否删除本地文件（默认true）
  }
};
