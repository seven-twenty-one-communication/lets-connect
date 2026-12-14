-- ============================================================================
-- Flyway Migration V9: Add preferred_time_slots to listener_profiles
-- ============================================================================

ALTER TABLE listener_profiles
    ADD COLUMN IF NOT EXISTS preferred_time_slots VARCHAR(255);
