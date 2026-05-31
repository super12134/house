const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const housesRouter = require('./routes/houses');
const rentRecordsRouter = require('./routes/rentRecords');
const statisticsRouter = require('./routes/statistics');
const logsRouter = require('./routes/logs');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// 数据库配置
const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root123',
  database: process.env.DB_NAME || 'house_rental',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// 创建全局数据库连接池
const pool = mysql.createPool(DB_CONFIG);

// 将数据库连接池挂载到app上，供路由使用
app.set('db', pool);

// 初始化：设置字符集
(async () => {
  try {
    await pool.query("SET NAMES utf8mb4");
    console.log('数据库字符集已设置为 utf8mb4');
  } catch (err) {
    console.error('设置字符集失败:', err.message);
  }
})();

app.use(cors());
app.use(express.json());

// 路由
app.use('/api/houses', housesRouter);
app.use('/api/rent-records', rentRecordsRouter);
app.use('/api/statistics', statisticsRouter);
app.use('/api/logs', logsRouter);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 错误处理
app.use(errorHandler);

// ---------- 定时任务：已预定到期自动变更为已租 ----------
function startAutoStatusUpdate() {
  // 立即执行一次
  const runUpdate = async () => {
    try {
      const [result] = await pool.execute(
        `UPDATE houses SET status = '已租' WHERE status = '已预定' AND checkin_date IS NOT NULL AND checkin_date <= CURDATE()`
      );
      if (result.affectedRows > 0) {
        console.log(`[自动更新] ${result.affectedRows} 间房源已从"已预定"更新为"已租"`);
      }
    } catch (err) {
      console.error('[自动更新] 状态更新失败:', err.message);
    }
  };

  // 立即执行一次
  runUpdate();

  // 每小时检查一次
  setInterval(runUpdate, 60 * 60 * 1000);
}

// 启动服务
app.listen(PORT, () => {
  console.log(`服务器已启动，端口: ${PORT}`);
  startAutoStatusUpdate();
  console.log('定时任务已启动：每小时检查已预定到期房源');
});
