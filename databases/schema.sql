
CREATE TABLE customers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE recipients (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    account_reference VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_recipient_customer
        FOREIGN KEY (customer_id)
        REFERENCES customers(id)
        ON DELETE RESTRICT,

    -- Required for the composite foreign key below.
    CONSTRAINT uq_recipient_customer
        UNIQUE (id, customer_id)
);

CREATE TABLE transfers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    recipient_id BIGINT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    fee NUMERIC(12, 2) NOT NULL,
    total NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_transfer_customer
        FOREIGN KEY (customer_id)
        REFERENCES customers(id)
        ON DELETE RESTRICT,

    -- Ensures the recipient belongs to the same customer.
    CONSTRAINT fk_transfer_recipient
        FOREIGN KEY (recipient_id, customer_id)
        REFERENCES recipients(id, customer_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_transfer_amount
        CHECK (amount >= 10.00 AND amount <= 1000.00),

    CONSTRAINT chk_transfer_fee
        CHECK (
            fee = GREATEST(ROUND(amount * 0.03, 2), 2.00)
        ),

    CONSTRAINT chk_transfer_total
        CHECK (total = amount + fee),

    CONSTRAINT chk_transfer_status
        CHECK (
            status IN ('PENDING', 'PAID', 'FAILED', 'CANCELLED')
        )
);

CREATE INDEX idx_transfers_customer
    ON transfers(customer_id);

CREATE INDEX idx_transfers_status_created
    ON transfers(status, created_at DESC);

CREATE INDEX idx_transfers_recipient
    ON transfers(recipient_id);
