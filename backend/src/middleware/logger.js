// 操作日志记录中间件
async function logOperation(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    // 只在操作成功时记录日志
    if (res.statusCode >= 200 && res.statusCode < 300 && req.logInfo) {
      const db = req.app.get('db');
      const { module, action, targetId, detail } = req.logInfo;

      db.execute(
        'INSERT INTO operation_logs (module, action, target_id, detail) VALUES (?, ?, ?, ?)',
        [module, action, targetId, detail]
      ).catch(err => console.error('记录操作日志失败:', err));
    }

    return originalJson(body);
  };

  next();
}

module.exports = logOperation;