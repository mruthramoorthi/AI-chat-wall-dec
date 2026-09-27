-- Database Schema for Local ChatGPT Application (ollama-chatgpt)
-- Database: `ollama_chat_db`
-- Compatible with MySQL 5.7+, MySQL 8.0+, MariaDB 10.3+

CREATE DATABASE IF NOT EXISTS `ollama_chat_db`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `ollama_chat_db`;

-- --------------------------------------------------------
-- Table: conversations
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `conversations` (
    `id` VARCHAR(36) NOT NULL,
    `title` VARCHAR(255) NOT NULL DEFAULT 'New Chat',
    `model` VARCHAR(100) NOT NULL,
    `system_prompt` TEXT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_updated_at` (`updated_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table: messages
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `messages` (
    `id` VARCHAR(36) NOT NULL,
    `conversation_id` VARCHAR(36) NOT NULL,
    `role` VARCHAR(20) NOT NULL,
    `content` MEDIUMTEXT NOT NULL,
    `tokens` INT NOT NULL DEFAULT 0,
    `attachments` LONGTEXT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_conv_time` (`conversation_id`, `created_at` ASC),
    CONSTRAINT `fk_messages_conversation`
        FOREIGN KEY (`conversation_id`)
        REFERENCES `conversations` (`id`)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
