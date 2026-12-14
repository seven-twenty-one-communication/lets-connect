CREATE TABLE IF NOT EXISTS host_payout_requests (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    coins_requested BIGINT NOT NULL,
    amount_inr NUMERIC(10, 2) NOT NULL,
    upi_id VARCHAR(120) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    transaction_reference VARCHAR(120),
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_host_payout_requests_user ON host_payout_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_host_payout_requests_status ON host_payout_requests(status);
