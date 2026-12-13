CREATE INDEX IF NOT EXISTS idx_coin_transactions_user_created_id
    ON coin_transactions (user_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_recipient_created_id
    ON chat_messages (sender_id, recipient_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_recipient_sender_created_id
    ON chat_messages (recipient_id, sender_id, created_at DESC, id DESC);
