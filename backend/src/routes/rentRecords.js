const express = require('express');
const router = express.Router();
const logOperation = require('../middleware/logger');

// 获取租金记录列表（支持分页和筛选）
router.get('/', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { house_id, status, page = 1, pageSize = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (house_id) {
      whereClause += ' AND r.house_id = ?';
      params.push(house_id);
    }
    if (status) {
      whereClause += ' AND r.status = ?';
      params.push(status);
    }

    // 查询总数
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM rent_records r ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // 查询列表（关联房源信息，使用 query 避免 LIMIT/OFFSET 参数类型问题）
    const [rows] = await db.query(
      `SELECT r.*, h.door_number, h.area, h.type 
       FROM rent_records r 
       LEFT JOIN houses h ON r.house_id = h.id 
       ${whereClause} 
       ORDER BY r.rent_month DESC, r.created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), offset]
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

// 新增租金记录
router.post('/', logOperation, async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { house_id, rent_month, amount, status = '未收' } = req.body;

    if (!house_id || !rent_month || amount === undefined) {
      return res.status(400).json({ message: '房源、月份和金额为必填项' });
    }

    // 检查房源是否存在
    const [house] = await db.execute('SELECT * FROM houses WHERE id = ?', [house_id]);
    if (house.length === 0) {
      return res.status(404).json({ message: '房源不存在' });
    }

    const [result] = await db.execute(
      'INSERT INTO rent_records (house_id, rent_month, amount, status) VALUES (?, ?, ?, ?)',
      [house_id, rent_month, amount, status]
    );

    req.logInfo = {
      module: '租金',
      action: '新增',
      targetId: result.insertId,
      detail: `新增租金记录: ${house[0].door_number}, ${rent_month}, ¥${amount}`
    };

    res.status(201).json({ id: result.insertId, message: '新增成功' });
  } catch (err) {
    next(err);
  }
});

// 修改租金记录
router.put('/:id', logOperation, async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { amount, status, rent_month } = req.body;

    // 获取原数据
    const [oldData] = await db.execute(
      `SELECT r.*, h.door_number FROM rent_records r 
       LEFT JOIN houses h ON r.house_id = h.id 
       WHERE r.id = ?`,
      [req.params.id]
    );
    if (oldData.length === 0) {
      return res.status(404).json({ message: '租金记录不存在' });
    }

    const updateFields = [];
    const params = [];

    if (amount !== undefined) { updateFields.push('amount = ?'); params.push(amount); }
    if (status !== undefined) { updateFields.push('status = ?'); params.push(status); }
    if (rent_month !== undefined) { updateFields.push('rent_month = ?'); params.push(rent_month); }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: '没有要更新的字段' });
    }

    params.push(req.params.id);

    await db.execute(
      `UPDATE rent_records SET ${updateFields.join(', ')} WHERE id = ?`,
      params
    );

    req.logInfo = {
      module: '租金',
      action: '修改',
      targetId: parseInt(req.params.id),
      detail: `修改租金记录: ${oldData[0].door_number}, ${oldData[0].rent_month}`
    };

    res.json({ message: '修改成功' });
  } catch (err) {
    next(err);
  }
});

// 删除租金记录
router.delete('/:id', logOperation, async (req, res, next) => {
  try {
    const db = req.app.get('db');

    const [oldData] = await db.execute(
      `SELECT r.*, h.door_number FROM rent_records r 
       LEFT JOIN houses h ON r.house_id = h.id 
       WHERE r.id = ?`,
      [req.params.id]
    );
    if (oldData.length === 0) {
      return res.status(404).json({ message: '租金记录不存在' });
    }

    await db.execute('DELETE FROM rent_records WHERE id = ?', [req.params.id]);

    req.logInfo = {
      module: '租金',
      action: '删除',
      targetId: parseInt(req.params.id),
      detail: `删除租金记录: ${oldData[0].door_number}, ${oldData[0].rent_month}`
    };

    res.json({ message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;