-- 创建数据库
CREATE DATABASE IF NOT EXISTS house_rental DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE house_rental;

-- 房源表
CREATE TABLE IF NOT EXISTS houses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  door_number VARCHAR(100) NOT NULL UNIQUE COMMENT '门牌号（唯一）',
  type ENUM('电梯楼', '步梯楼') NOT NULL COMMENT '类型',
  area VARCHAR(100) NOT NULL COMMENT '区域',
  status ENUM('未租', '整租', '已租', '待出租', '已预定') NOT NULL DEFAULT '未租' COMMENT '状态',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_area (area)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='房源表';

-- 租金记录表
CREATE TABLE IF NOT EXISTS rent_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  house_id INT NOT NULL COMMENT '关联房源ID',
  rent_month VARCHAR(7) NOT NULL COMMENT '月份，如 2026-05',
  amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT '租金金额',
  status ENUM('已收', '未收') NOT NULL DEFAULT '未收' COMMENT '收款状态',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_house_id (house_id),
  INDEX idx_rent_month (rent_month),
  INDEX idx_status (status),
  CONSTRAINT fk_rent_house FOREIGN KEY (house_id) REFERENCES houses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='租金记录表';

-- 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  module VARCHAR(50) NOT NULL COMMENT '模块（房源/租金）',
  action VARCHAR(20) NOT NULL COMMENT '操作（新增/修改/删除）',
  target_id INT DEFAULT NULL COMMENT '目标记录ID',
  detail VARCHAR(500) DEFAULT NULL COMMENT '操作详情',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_module (module),
  INDEX idx_action (action),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作日志表';

-- 修改已有表的 ENUM 定义（如果表已存在）
ALTER TABLE houses MODIFY COLUMN status ENUM('未租', '整租', '已租', '待出租', '已预定') NOT NULL DEFAULT '未租';