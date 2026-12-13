ALTER TABLE wallets
    ADD COLUMN IF NOT EXISTS reserved_earned_coins_balance BIGINT NOT NULL DEFAULT 0;

ALTER TABLE payout_requests
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100),
    ADD COLUMN IF NOT EXISTS failed_reason TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uk_payout_request_listener_idempotency
    ON payout_requests (listener_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payout_requests_listener_status
    ON payout_requests (listener_id, status, created_at DESC);

CREATE TABLE random_match_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    topic_id INTEGER REFERENCES categories(id),
    preferred_gender VARCHAR(20),
    preferred_age_group VARCHAR(20),
    status VARCHAR(20) NOT NULL,
    matched_session_id UUID,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_random_match_requests_status_created
    ON random_match_requests (status, created_at);

CREATE UNIQUE INDEX uk_random_match_user_active_request
    ON random_match_requests (user_id)
    WHERE status IN ('WAITING', 'MATCHED');

CREATE TABLE random_match_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_a_id UUID NOT NULL REFERENCES users(id),
    user_b_id UUID NOT NULL REFERENCES users(id),
    topic_id INTEGER REFERENCES categories(id),
    status VARCHAR(30) NOT NULL,
    accepted_a BOOLEAN NOT NULL DEFAULT FALSE,
    accepted_b BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    accepted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_random_match_sessions_user_a ON random_match_sessions(user_a_id, created_at DESC);
CREATE INDEX idx_random_match_sessions_user_b ON random_match_sessions(user_b_id, created_at DESC);
CREATE INDEX idx_random_match_sessions_status ON random_match_sessions(status, created_at DESC);
