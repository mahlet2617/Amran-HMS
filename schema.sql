-- AMRAN Hospital Clinic Management System Schema for MySQL / MariaDB (XAMPP)
-- Database: amran_hospital

CREATE DATABASE IF NOT EXISTS `amran_hospital`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `amran_hospital`;

-- 1. Users table (Admin, Receptionist, Doctor, Patient)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(36) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'receptionist', 'doctor', 'patient') NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(35) NOT NULL,
  `updated_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Patients demographic profile
CREATE TABLE IF NOT EXISTS `patients` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `age` INT DEFAULT NULL,
  `date_of_birth` VARCHAR(15) DEFAULT NULL,
  `address` VARCHAR(500) DEFAULT NULL,
  `emergency_contact` VARCHAR(500) DEFAULT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  `updated_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_patients_user_id` (`user_id`),
  CONSTRAINT `fk_patients_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Departments
CREATE TABLE IF NOT EXISTS `departments` (
  `id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_departments_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Services
CREATE TABLE IF NOT EXISTS `services` (
  `id` VARCHAR(36) NOT NULL,
  `department_id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `duration_minutes` INT NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_dept_name` (`department_id`, `name`),
  CONSTRAINT `fk_services_dept` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Doctor working schedules
CREATE TABLE IF NOT EXISTS `doctor_schedules` (
  `id` VARCHAR(36) NOT NULL,
  `doctor_id` VARCHAR(36) NOT NULL,
  `weekday` TINYINT NOT NULL COMMENT '0=Sun, 6=Sat',
  `start_time` VARCHAR(10) NOT NULL COMMENT 'HH:MM',
  `end_time` VARCHAR(10) NOT NULL COMMENT 'HH:MM',
  `effective_from` VARCHAR(15) DEFAULT NULL,
  `effective_to` VARCHAR(15) DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_schedules_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Appointments
CREATE TABLE IF NOT EXISTS `appointments` (
  `id` VARCHAR(36) NOT NULL,
  `patient_id` VARCHAR(36) NOT NULL,
  `doctor_id` VARCHAR(36) NOT NULL,
  `service_id` VARCHAR(36) NOT NULL,
  `starts_at` VARCHAR(35) NOT NULL,
  `ends_at` VARCHAR(35) NOT NULL,
  `status` ENUM('requested', 'confirmed', 'checked_in', 'completed', 'cancelled') NOT NULL,
  `reason` TEXT DEFAULT NULL,
  `created_by` VARCHAR(36) DEFAULT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  `updated_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_appointments_doctor_time` (`doctor_id`, `starts_at`, `ends_at`),
  INDEX `idx_appointments_patient_time` (`patient_id`, `starts_at`),
  INDEX `idx_appointments_status_time` (`status`, `starts_at`),
  CONSTRAINT `fk_appointments_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_appointments_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_appointments_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_appointments_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Completed or in-progress Visits
CREATE TABLE IF NOT EXISTS `visits` (
  `id` VARCHAR(36) NOT NULL,
  `appointment_id` VARCHAR(36) NOT NULL,
  `doctor_id` VARCHAR(36) NOT NULL,
  `summary` TEXT DEFAULT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  `updated_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_visits_appointment_id` (`appointment_id`),
  CONSTRAINT `fk_visits_appointment` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_visits_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Clinical Notes & Diagnoses
CREATE TABLE IF NOT EXISTS `clinical_notes` (
  `id` VARCHAR(36) NOT NULL,
  `visit_id` VARCHAR(36) NOT NULL,
  `doctor_id` VARCHAR(36) NOT NULL,
  `diagnosis` TEXT NOT NULL,
  `body` MEDIUMTEXT NOT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  `updated_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_notes_visit` FOREIGN KEY (`visit_id`) REFERENCES `visits` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notes_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Prescriptions
CREATE TABLE IF NOT EXISTS `prescriptions` (
  `id` VARCHAR(36) NOT NULL,
  `visit_id` VARCHAR(36) NOT NULL,
  `doctor_id` VARCHAR(36) NOT NULL,
  `medication` TEXT NOT NULL,
  `instructions` TEXT NOT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_prescriptions_visit` FOREIGN KEY (`visit_id`) REFERENCES `visits` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_prescriptions_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. User Sessions
CREATE TABLE IF NOT EXISTS `sessions` (
  `token_hash` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `expires_at` VARCHAR(35) NOT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`token_hash`),
  INDEX `idx_sessions_expiry` (`expires_at`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Password Resets
CREATE TABLE IF NOT EXISTS `password_resets` (
  `token_hash` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `expires_at` VARCHAR(35) NOT NULL,
  `used_at` VARCHAR(35) DEFAULT NULL,
  PRIMARY KEY (`token_hash`),
  CONSTRAINT `fk_resets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Clinic Settings
CREATE TABLE IF NOT EXISTS `clinic_settings` (
  `setting_key` VARCHAR(64) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `updated_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Audit Events (No passwords or tokens recorded)
CREATE TABLE IF NOT EXISTS `audit_events` (
  `id` VARCHAR(36) NOT NULL,
  `actor_id` VARCHAR(36) DEFAULT NULL,
  `event_type` VARCHAR(100) NOT NULL,
  `target_type` VARCHAR(50) DEFAULT NULL,
  `target_id` VARCHAR(36) DEFAULT NULL,
  `metadata` TEXT NOT NULL,
  `created_at` VARCHAR(35) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_audit_events_created` (`created_at`),
  INDEX `idx_audit_events_actor` (`actor_id`, `created_at`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
