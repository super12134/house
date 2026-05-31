// 全局错误处理中间件
function errorHandler(err, req, res, next) {
  console.error('发生错误:', err);

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(400).json({ message: '门牌号已存在，请勿重复添加' });
  }

  res.status(err.status || 500).json({
    message: err.message || '服务器内部错误'
  });
}

module.exports = errorHandler;