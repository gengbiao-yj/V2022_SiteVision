// 合成省-市中心点级联
const fs = require('fs');
const path = require('path');

// 定义省份 GeoJSON 文件目录
const inputDir = './'; // 替换为实际目录路径
const outputDir = './'; // 输出目录

// 确保输出目录存在
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 读取目录下的所有 GeoJSON 文件
const files = fs.readdirSync(inputDir).filter(file => file.endsWith('.json'));

console.log(files);
const provincesPath = path.join(inputDir, files[0]);
const citiesPath = path.join(inputDir, files[1]);
const districtsPath = path.join(inputDir, files[2]);
const provinces = JSON.parse(fs.readFileSync(provincesPath, 'utf8'));
const cities = JSON.parse(fs.readFileSync(citiesPath, 'utf8'));
const districts = JSON.parse(fs.readFileSync(districtsPath, 'utf8'));
cities.forEach(city => {
  city.children = districts.filter(
    district => district.parentAdcode === city.adcode
  );
});
provinces.forEach(province => {
  province.children = cities.filter(
    city => city.parentAdcode === province.adcode
  );
});

// 生成文件名并保存
const fileName = `Province_City_district.json`;
const filePath = path.join(outputDir, fileName);
fs.writeFileSync(filePath, JSON.stringify(provinces, null, 2));
console.log(`Saved: ${filePath}`);
console.log('所有市-区中心点提取完成！');
