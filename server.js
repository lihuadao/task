const express = require('express');
const path = require('path');

const app = express();

// 提供当前文件夹里的网页
app.use(express.static(__dirname));

// 打开根目录时返回 index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 云端端口
const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`服务启动：http://localhost:${PORT}`);
});
