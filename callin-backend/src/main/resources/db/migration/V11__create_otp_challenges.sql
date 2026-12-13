CREATE TABLE otp_challenges (
    phone_number VARCHAR(20) PRIMARY KEY,
    otp_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    resend_available_at TIMESTAMP WITH TIME ZONE NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    locked_until TIMESTAMP WITH TIME ZONE,
    request_window_started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    requests_in_window INTEGER NOT NULL DEFAULT 0 CHECK (requests_in_window >= 0)
);
