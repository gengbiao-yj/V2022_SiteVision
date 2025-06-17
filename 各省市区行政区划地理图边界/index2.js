// 拆出每个省、自治区的市、区一级中心点数据
const fs = require('fs');
const path = require('path');

// 定义省份 GeoJSON 文件目录
const provincesDir = './json'; // 替换为实际目录路径
const outputDir = './cityCenterPoint'; // 输出目录

// 确保输出目录存在
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 读取目录下的所有 GeoJSON 文件
const provinceFiles = fs
  .readdirSync(provincesDir)
  .filter(file => file.endsWith('.json'));

// 遍历每个省份文件
const cityCenterPoint = [];
provinceFiles.forEach(provinceFile => {
  const provinceFilePath = path.join(provincesDir, provinceFile);
  const provinceGeoJSON = JSON.parse(fs.readFileSync(provinceFilePath, 'utf8'));

  // 遍历 features 数组
  provinceGeoJSON.features.forEach(feature => {
    const adcode = feature.properties.adcode; // 获取区县的 adcode
    if (!adcode) {
      return;
    }

    // 获取单个市、区的中心点
    cityCenterPoint.push({
      adcode,
      name: feature.properties.name,
      center: feature.properties.center,
      parentAdcode: feature.properties.parent.adcode,
      children: []
    });
  });
});

// 生成文件名并保存
const fileName = `2cityCenter.json`;
const filePath = path.join(outputDir, fileName);
fs.writeFileSync(filePath, JSON.stringify(cityCenterPoint, null, 2));
console.log(`Saved: ${filePath}`);
console.log('所有市-区中心点提取完成！');
