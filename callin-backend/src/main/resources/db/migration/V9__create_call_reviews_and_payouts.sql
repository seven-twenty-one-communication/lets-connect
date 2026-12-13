-- ============================================================================
-- Flyway Migration V9: Ensure call_reviews and payout_requests tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS call_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_session_id UUID NOT NULL UNIQUE REFERENCES call_sessions(id) ON DELETE CASCADE,
    caller_id UUID NOT NULL REFERENCES users(id),
    listener_id UUID NOT NULL REFERENCES users(id),
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    feedback_tags TEXT,
    review_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reviews_listener ON call_reviews(listener_id);

CREATE TABLE IF NOT EXISTS payout_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listener_id UUID NOT NULL REFERENCES users(id),
    coins_redeemed BIGINT NOT NULL,
    gross_amount_inr NUMERIC(10,2) NOT NULL,
    tds_percentage NUMERIC(5,2) NOT NULL DEFAULT 1.00,
    tds_amount_inr NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    net_amount_inr NUMERIC(10,2) NOT NULL,
    payout_method VARCHAR(30) NOT NULL DEFAULT 'UPI',
    upi_id VARCHAR(100) NOT NULL,
    pan_number VARCHAR(20),
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    payout_reference VARCHAR(100),
    rejection_reason TEXT,
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payout_requests_listener ON payout_requests(listener_id);
CREATE INDEX IF NOT EXISTS idx_payout_requests_status ON payout_requests(status);
