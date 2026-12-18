START TRANSACTION;

-- Main Customer Visits / Interactions table
CREATE TABLE IF NOT EXISTS customer_visits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_code VARCHAR(30) UNIQUE NULL,
    customer_id VARCHAR(50) NOT NULL,
    contact_id VARCHAR(50) NULL,
    contact_name VARCHAR(200) NULL,
    contact_email VARCHAR(255) NULL,
    contact_phone VARCHAR(30) NULL,
    title VARCHAR(255) NOT NULL,
    meeting_type VARCHAR(100) NOT NULL DEFAULT 'Account Review',
    meeting_mode ENUM('CUSTOMER_LOCATION', 'ONLINE', 'OCS_OFFICE') NOT NULL DEFAULT 'CUSTOMER_LOCATION',
    location_details VARCHAR(500) NULL,
    purpose TEXT NULL,
    visit_date DATE NOT NULL,
    start_time TIME NULL,
    end_time TIME NULL,
    status ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'RESCHEDULED') NOT NULL DEFAULT 'SCHEDULED',
    -- Meeting Preparation
    agenda TEXT NULL,
    expected_discussion_points JSON NULL,
    -- Meeting Documentation
    discussion_summary TEXT NULL,
    key_decisions TEXT NULL,
    customer_feedback TEXT NULL,
    outcome ENUM('POSITIVE', 'NEUTRAL', 'NEEDS_ATTENTION', 'ESCALATED', 'DEAL_PROGRESSED', 'FOLLOW_UP_REQUIRED') NULL,
    documented_by VARCHAR(32) NULL,
    documented_at DATETIME NULL,
    completed_at DATETIME NULL,
    -- Audit
    created_by VARCHAR(32) NOT NULL,
    updated_by VARCHAR(32) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cvr_customer (customer_id),
    INDEX idx_cvr_contact (contact_id),
    INDEX idx_cvr_visit_date (visit_date),
    INDEX idx_cvr_status (status),
    INDEX idx_cvr_mode (meeting_mode),
    INDEX idx_cvr_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Internal Participants for each visit
CREATE TABLE IF NOT EXISTS cvr_participants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_id INT NOT NULL,
    username VARCHAR(32) NOT NULL,
    role ENUM('HOST', 'PARTICIPANT', 'OBSERVER') NOT NULL DEFAULT 'PARTICIPANT',
    attendance_status ENUM('INVITED', 'ATTENDED', 'ABSENT') NOT NULL DEFAULT 'INVITED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_cvr_participant (visit_id, username),
    INDEX idx_cvr_part_user (username),
    CONSTRAINT fk_cvr_participants_visit FOREIGN KEY (visit_id) REFERENCES customer_visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Opportunities, Upsells, Concerns & Support Issues identified during a visit
CREATE TABLE IF NOT EXISTS cvr_findings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_id INT NOT NULL,
    finding_type ENUM('OPPORTUNITY', 'UPSELL', 'CONCERN', 'SUPPORT_ISSUE') NOT NULL DEFAULT 'OPPORTUNITY',
    title VARCHAR(255) NOT NULL,
    description TEXT NULL,
    severity ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    estimated_value DECIMAL(15, 2) NULL,
    status ENUM('OPEN', 'IN_PROGRESS', 'CONVERTED', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    linked_opportunity_id VARCHAR(50) NULL,
    linked_ticket_ref VARCHAR(100) NULL,
    created_by VARCHAR(32) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cvr_findings_visit (visit_id),
    INDEX idx_cvr_findings_type (finding_type),
    INDEX idx_cvr_findings_status (status),
    CONSTRAINT fk_cvr_findings_visit FOREIGN KEY (visit_id) REFERENCES customer_visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Follow-up Actions arising from a visit (optionally synced to tasks table)
CREATE TABLE IF NOT EXISTS cvr_follow_up_actions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NULL,
    assigned_to VARCHAR(32) NOT NULL,
    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    due_date DATE NULL,
    status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    progress_notes TEXT NULL,
    task_id INT NULL,
    created_by VARCHAR(32) NOT NULL,
    completed_by VARCHAR(32) NULL,
    completed_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cvr_actions_visit (visit_id),
    INDEX idx_cvr_actions_assigned (assigned_to),
    INDEX idx_cvr_actions_status (status),
    INDEX idx_cvr_actions_due (due_date),
    INDEX idx_cvr_actions_task (task_id),
    CONSTRAINT fk_cvr_actions_visit FOREIGN KEY (visit_id) REFERENCES customer_visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Audit / Activity log for CVR
CREATE TABLE IF NOT EXISTS cvr_activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visit_id INT NOT NULL,
    actor_id VARCHAR(32) NOT NULL,
    action VARCHAR(80) NOT NULL,
    details JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cvr_act_visit (visit_id),
    CONSTRAINT fk_cvr_activities_visit FOREIGN KEY (visit_id) REFERENCES customer_visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

COMMIT;
