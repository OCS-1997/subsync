-- Migration: Create payments and subscription billing cycles tables
-- Date: 2026-11-27

-- 1. Create subscription_billing_cycles table
CREATE TABLE IF NOT EXISTS subscription_billing_cycles (
  cycle_id VARCHAR(50) NOT NULL PRIMARY KEY,
  sub_id VARCHAR(50) NOT NULL,
  cycle_number INT NOT NULL DEFAULT 1,
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  due_date DATETIME NOT NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status ENUM('pending', 'paid', 'failed', 'waived', 'overdue') NOT NULL DEFAULT 'pending',
  paid_at DATETIME NULL,
  payment_id VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_cycle_sub (sub_id),
  INDEX idx_cycle_status (status),
  INDEX idx_cycle_due_date (due_date),
  CONSTRAINT fk_cycle_subscription FOREIGN KEY (sub_id) REFERENCES subscriptions(sub_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Create payments table
CREATE TABLE IF NOT EXISTS payments (
  payment_id VARCHAR(50) NOT NULL PRIMARY KEY,
  sub_id VARCHAR(50) NOT NULL,
  cycle_id VARCHAR(50) NULL,
  customer_id VARCHAR(50) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  gateway ENUM('razorpay', 'offline', 'bank_transfer') NOT NULL DEFAULT 'razorpay',
  gateway_order_id VARCHAR(100) NULL,
  gateway_payment_id VARCHAR(100) NULL,
  gateway_signature VARCHAR(255) NULL,
  payment_method VARCHAR(50) NULL,
  status ENUM('created', 'authorized', 'captured', 'failed', 'refunded') NOT NULL DEFAULT 'created',
  error_code VARCHAR(100) NULL,
  error_description TEXT NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_payments_sub (sub_id),
  INDEX idx_payments_cycle (cycle_id),
  INDEX idx_payments_customer (customer_id),
  INDEX idx_payments_order (gateway_order_id),
  INDEX idx_payments_rzp_id (gateway_payment_id),
  INDEX idx_payments_status (status),
  CONSTRAINT fk_payments_subscription FOREIGN KEY (sub_id) REFERENCES subscriptions(sub_id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_cycle FOREIGN KEY (cycle_id) REFERENCES subscription_billing_cycles(cycle_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
