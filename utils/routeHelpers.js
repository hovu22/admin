function paginate(req) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function isUniqueConstraintError(error) {
  return error && typeof error.message === 'string' && error.message.includes('UNIQUE');
}

function catchDbError(res, error, options = {}) {
  if (isUniqueConstraintError(error)) {
    return res.status(400).json({
      success: false,
      message: options.uniqueMessage || 'Dữ liệu đã tồn tại.'
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: options.defaultMessage || 'Lỗi máy chủ nội bộ.'
  });
}

function notFound(res, message = 'Không tìm thấy dữ liệu.') {
  return res.status(404).json({ success: false, message });
}

module.exports = {
  paginate,
  catchDbError,
  notFound
};
