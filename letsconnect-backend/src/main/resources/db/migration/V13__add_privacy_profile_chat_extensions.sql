CREATE TABLE user_privacy_settings (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    photo_visibility VARCHAR(20) NOT NULL DEFAULT 'NOBODY',
    show_online_status BOOLEAN NOT NULL DEFAULT FALSE,
    profile_visibility VARCHAR(30) NOT NULL DEFAULT 'PUBLIC',
    message_permission VARCHAR(20) NOT NULL DEFAULT 'CONTACTS',
    push_new_messages_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    push_incoming_calls_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    push_payout_updates_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS bio VARCHAR(300),
    ADD COLUMN IF NOT EXISTS city VARCHAR(50),
    ADD COLUMN IF NOT EXISTS avatar_mode VARCHAR(20) NOT NULL DEFAULT 'GENERATED',
    ADD COLUMN IF NOT EXISTS avatar_storage_provider VARCHAR(40),
    ADD COLUMN IF NOT EXISTS avatar_storage_key VARCHAR(300),
    ADD COLUMN IF NOT EXISTS generated_avatar_seed VARCHAR(100),
    ADD COLUMN IF NOT EXISTS generated_avatar_color VARCHAR(32);

CREATE TABLE IF NOT EXISTS user_topics (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    PRIMARY KEY (user_id, category_id)
);

ALTER TABLE chat_messages
    ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

UPDATE chat_messages
SET delivered_at = COALESCE(delivered_at, created_at);
