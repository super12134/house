const express = require('express');
const router = express.Router();
const logOperation = require('../middleware/logger');

// 获取房源列表（支持筛选和分页）
router.get('/', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { area, status, page = 1, pageSize = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (area) {
      whereClause += ' AND area = ?';
      params.push(area);
    }
    if (status) {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    // 查询总数
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM houses ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // 查询列表（使用 query 避免 LIMIT/OFFSET 参数类型问题）
    const [rows] = await db.query(
      `SELECT * FROM houses ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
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

// ---------- 获取5天内即将到来事件 ----------
// 注意：这条路由必须放在 /:id 之前，避免 "actions" 被当成 :id 匹配
router.get('/actions/upcoming-events', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const today = new Date();
    const fiveDaysLater = new Date(today);
    fiveDaysLater.setDate(fiveDaysLater.getDate() + 5);

    const todayStr = today.toISOString().split('T')[0];
    const endStr = fiveDaysLater.toISOString().split('T')[0];

    // 查询即将入住（checkin_date 在 [今天, 今天+5]）
    const [checkinList] = await db.query(
      `SELECT id, door_number, type, area, status, checkin_date, checkout_date
       FROM houses
       WHERE checkin_date IS NOT NULL
         AND checkin_date BETWEEN ? AND ?
       ORDER BY checkin_date ASC`,
      [todayStr, endStr]
    );

    // 查询即将退租（checkout_date 在 [今天, 今天+5]）
    const [checkoutList] = await db.query(
      `SELECT id, door_number, type, area, status, checkin_date, checkout_date
       FROM houses
       WHERE checkout_date IS NOT NULL
         AND checkout_date BETWEEN ? AND ?
       ORDER BY checkout_date ASC`,
      [todayStr, endStr]
    );

    res.json({
      checkin: checkinList,
      checkout: checkoutList
    });
  } catch (err) {
    next(err);
  }
});

// 获取单个房源
router.get('/:id', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const [rows] = await db.execute('SELECT * FROM houses WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: '房源不存在' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// 新增房源
router.post('/', logOperation, async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { door_number, type, area, status = '待出租', checkin_date, checkout_date } = req.body;

    if (!door_number || !type || !area) {
      return res.status(400).json({ message: '门牌号、类型和区域为必填项' });
    }

    const toDateOnly = (val) => {
      if (!val) return null;
      if (typeof val === 'string' && val.includes('T')) {
        return val.split('T')[0];
      }
      return val;
    };

    const [result] = await db.execute(
      'INSERT INTO houses (door_number, type, area, status, checkin_date, checkout_date) VALUES (?, ?, ?, ?, ?, ?)',
      [door_number, type, area, status, toDateOnly(checkin_date), toDateOnly(checkout_date)]
    );

    req.logInfo = {
      module: '房源',
      action: '新增',
      targetId: result.insertId,
      detail: `新增房源: ${door_number}, 类型: ${type}, 区域: ${area}`
    };

    res.status(201).json({ id: result.insertId, message: '新增成功' });
  } catch (err) {
    next(err);
  }
});

// 修改房源
router.put('/:id', logOperation, async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const { door_number, type, area, status, checkin_date, checkout_date } = req.body;

    // 获取原数据用于日志
    const [oldData] = await db.execute('SELECT * FROM houses WHERE id = ?', [req.params.id]);
    if (oldData.length === 0) {
      return res.status(404).json({ message: '房源不存在' });
    }

    // 校验：未租/待出租状态不能设置入住/退租日期
    const noDateStatuses = ['未租', '待出租'];
    const effectiveStatus = status !== undefined ? status : oldData[0].status;
    if (noDateStatuses.includes(effectiveStatus)) {
      if (checkin_date !== undefined && checkin_date) {
        return res.status(400).json({ message: '未租/待出租状态的房源不能设置入住日期' });
      }
      if (checkout_date !== undefined && checkout_date) {
        return res.status(400).json({ message: '未租/待出租状态的房源不能设置退租日期' });
      }
    }

    // 将 ISO 日期字符串转为 YYYY-MM-DD 格式
    const toDateOnly = (val) => {
      if (!val) return null;
      if (typeof val === 'string' && val.includes('T')) {
        return val.split('T')[0];
      }
      return val;
    };

    const updateFields = [];
    const params = [];

    if (door_number !== undefined) { updateFields.push('door_number = ?'); params.push(door_number); }
    if (type !== undefined) { updateFields.push('type = ?'); params.push(type); }
    if (area !== undefined) { updateFields.push('area = ?'); params.push(area); }
    if (status !== undefined) { updateFields.push('status = ?'); params.push(status); }
    if (checkin_date !== undefined) { updateFields.push('checkin_date = ?'); params.push(toDateOnly(checkin_date)); }
    if (checkout_date !== undefined) { updateFields.push('checkout_date = ?'); params.push(toDateOnly(checkout_date)); }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: '没有要更新的字段' });
    }

    params.push(req.params.id);

    await db.execute(
      `UPDATE houses SET ${updateFields.join(', ')} WHERE id = ?`,
      params
    );

    req.logInfo = {
      module: '房源',
      action: '修改',
      targetId: parseInt(req.params.id),
      detail: `修改房源: ${oldData[0].door_number}`
    };

    res.json({ message: '修改成功' });
  } catch (err) {
    next(err);
  }
});

// 删除房源
router.delete('/:id', logOperation, async (req, res, next) => {
  try {
    const db = req.app.get('db');

    // 获取原数据用于日志
    const [oldData] = await db.execute('SELECT * FROM houses WHERE id = ?', [req.params.id]);
    if (oldData.length === 0) {
      return res.status(404).json({ message: '房源不存在' });
    }

    // 同时删除关联的租金记录
    await db.execute('DELETE FROM rent_records WHERE house_id = ?', [req.params.id]);
    await db.execute('DELETE FROM houses WHERE id = ?', [req.params.id]);

    req.logInfo = {
      module: '房源',
      action: '删除',
      targetId: parseInt(req.params.id),
      detail: `删除房源: ${oldData[0].door_number}`
    };

    res.json({ message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;