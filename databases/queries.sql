
-- A. Pending transfers older than one hour,
-- including customer and recipient names.

SELECT
    t.id AS transfer_id,
    c.full_name AS customer_name,
    r.full_name AS recipient_name,
    t.amount,
    t.fee,
    t.total,
    t.created_at
FROM transfers t
JOIN customers c ON c.id = t.customer_id
JOIN recipients r ON r.id = t.recipient_id
WHERE t.status = 'PENDING'
  AND t.created_at < NOW() - INTERVAL '1 hour'
ORDER BY t.created_at ASC;

-- B. Total transfer amounts and fees per customer
-- for the current calendar month, highest amount first.

SELECT
    c.id AS customer_id,
    c.full_name AS customer_name,
    COALESCE(SUM(t.amount), 0) AS total_amount,
    COALESCE(SUM(t.fee), 0) AS total_fees
FROM customers c
LEFT JOIN transfers t
    ON t.customer_id = c.id
    AND t.created_at >= DATE_TRUNC('month', CURRENT_TIMESTAMP)
    AND t.created_at < DATE_TRUNC('month', CURRENT_TIMESTAMP)
                            + INTERVAL '1 month'
GROUP BY c.id, c.full_name
ORDER BY total_amount DESC;

-- C. Customers who have never sent a transfer.

SELECT
    c.id,
    c.full_name,
    c.email
FROM customers c
WHERE NOT EXISTS (
    SELECT 1
    FROM transfers t
    WHERE t.customer_id = c.id
)
ORDER BY c.full_name;