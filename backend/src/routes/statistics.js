const express = require('express');
const router = express.Router();
const dayjs = require('dayjs');

// 获取统计数据
router.get('/', async (req, res, next) => {
  try {
    const db = req.app.get('db');
    const now = dayjs();
    const currentMonth = now.format('YYYY-MM');

    // 当月已收租金总额
    const [paidResult] = await db.execute(
      `SELECT COALESCE(SUM(amount), 0) as total FROM rent_records 
       WHERE rent_month = ? AND status = '已收'`,
      [currentMonth]
    );
    const paidTotal = paidResult[0].total;

    // 当月未收租金总额
    const [unpaidResult] = await db.execute(
      `SELECT COALESCE(SUM(amount), 0) as total FROM rent_records 
       WHERE rent_month = ? AND status = '未收'`,
      [currentMonth]
    );
    const unpaidTotal = unpaidResult[0].total;

    // 5日内待收租金（当前月份未收的租金）
    const fiveDaysLater = now.add(5, 'day').format('YYYY-MM-DD');
    const today = now.format('YYYY-MM-DD');

    //  查询所有当前月份的未收租金记录
    const [upcomingResult] = await db.execute(
      `SELECT r.*, h.door_number, h.area, h.type 
       FROM rent_records r 
       LEFT JOIN houses h ON r.house_id = h.id 
       WHERE r.rent_month = ? AND r.status = '未收'
       ORDER BY h.door_number`,
      [currentMonth]
    );

    // 由于我们按月记录租金，所以当前月未收的都是"待收"的
    const upcomingList = upcomingResult.map(item => ({
      ...item,
      due_date: `${item.rent_month}-${now.daysInMonth()}`,
      days_left: 0
    }));

    res.json({
      paidTotal: parseFloat(paidTotal),
      unpaidTotal: parseFloat(unpaidTotal),
      upcomingList,
      currentMonth
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;