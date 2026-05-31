const express = require('express');
const router = express.Router();

// 获取操作日志列表（分页）
router.get('/', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    // 查询总数
    const [countResult] = await db.execute('SELECT COUNT(*) as total FROM operation_logs');
    const total = countResult[0].total;

    // 查询列表
    const [rows] = await db.query(
      'SELECT * FROM operation_logs ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [parseInt(pageSize), offset]
    );

    res.json({
      list: rows,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;