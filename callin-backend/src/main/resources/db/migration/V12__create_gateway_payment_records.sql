CREATE TABLE gateway_payment_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    coin_package_id INTEGER NOT NULL REFERENCES coin_packages(id),
    idempotency_key VARCHAR(100) NOT NULL,
    provider_order_id VARCHAR(100),
    provider_payment_id VARCHAR(100),
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    coins_to_credit INTEGER NOT NULL CHECK (coins_to_credit > 0),
    reconciliation_attempts INTEGER NOT NULL DEFAULT 0 CHECK (reconciliation_attempts >= 0),
    next_reconciliation_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(40) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_gateway_payment_user_idempotency UNIQUE (user_id, idempotency_key),
    CONSTRAINT uk_gateway_payment_provider_order UNIQUE (provider_order_id),
    CONSTRAINT uk_gateway_payment_payment UNIQUE (provider_payment_id)
);

CREATE INDEX idx_gateway_payment_status_created
    ON gateway_payment_orders (status, created_at);

CREATE TABLE gateway_payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_event_id VARCHAR(100) NOT NULL UNIQUE,
    event_type VARCHAR(80) NOT NULL,
    provider_order_id VARCHAR(100),
    provider_payment_id VARCHAR(100),
    received_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
