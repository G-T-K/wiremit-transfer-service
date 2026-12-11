
INSERT INTO customers (full_name, email) VALUES
('Tendai Moyo', 'tendai@example.com'),
('Rudo Dube', 'rudo@example.com'),
('Brian Ncube', 'brian@example.com');

INSERT INTO recipients
(customer_id, full_name, account_reference) VALUES
(1, 'Mary Moyo', 'ACC-1001'),
(1, 'Peter Moyo', 'ACC-1002'),
(2, 'Grace Dube', 'ACC-2001'),
(2, 'John Dube', 'ACC-2002');

INSERT INTO transfers
(customer_id, recipient_id, amount, fee, total, status, created_at)
VALUES
(1, 1, 100.00, 3.00, 103.00, 'PENDING', NOW() - INTERVAL '2 hours'),
(1, 2, 50.00, 2.00, 52.00, 'PAID', NOW() - INTERVAL '3 days'),
(1, 1, 250.00, 7.50, 257.50, 'FAILED', NOW() - INTERVAL '5 days'),
(1, 2, 10.00, 2.00, 12.00, 'CANCELLED', NOW() - INTERVAL '8 days'),
(1, 1, 500.00, 15.00, 515.00, 'PAID', NOW() - INTERVAL '12 days'),
(2, 3, 66.67, 2.00, 68.67, 'PENDING', NOW() - INTERVAL '30 minutes'),
(2, 4, 200.00, 6.00, 206.00, 'PAID', NOW() - INTERVAL '2 days'),
(2, 3, 1000.00, 30.00, 1030.00, 'FAILED', NOW() - INTERVAL '15 days'),
(2, 4, 75.00, 2.25, 77.25, 'CANCELLED', NOW() - INTERVAL '20 days'),
(2, 3, 150.00, 4.50, 154.50, 'PAID', NOW() - INTERVAL '25 days');