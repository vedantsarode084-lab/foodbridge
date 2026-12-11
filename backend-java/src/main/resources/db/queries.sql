-- Reference SQL used by the reports in StatsDao / InventoryDao (MySQL syntax).
-- You can paste these into MySQL Workbench to explore the data.

-- 1. Items expiring within 5 days, most urgent first (with owner name) -- JOIN + ORDER BY
SELECT i.item_name, i.quantity, i.unit, i.expiry_date,
       DATEDIFF(i.expiry_date, CURDATE()) AS days_left,
       u.org_name AS supermarket
FROM inventory_items i
JOIN users u ON u.id = i.supermarket_id
WHERE i.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 5 DAY)
ORDER BY i.expiry_date;

-- 2. Number of donations per status -- GROUP BY
SELECT status, COUNT(*) AS total
FROM donations
GROUP BY status;

-- 3. Top 5 donor supermarkets by kilograms delivered -- JOIN + SUM + GROUP BY + LIMIT
SELECT u.org_name, SUM(d.total_kg) AS kg_donated, COUNT(*) AS donations
FROM donations d
JOIN users u ON u.id = d.supermarket_id
WHERE d.status = 'delivered'
GROUP BY u.id, u.org_name
ORDER BY kg_donated DESC
LIMIT 5;

-- 4. Is an inventory item already part of an active donation? -- subquery style check
SELECT COUNT(*)
FROM donation_items di
JOIN donations d ON d.id = di.donation_id
WHERE di.inventory_item_id = 1
  AND d.status NOT IN ('cancelled', 'delivered', 'partial_delivery');

-- 5. Full donation view: who gives what to whom
SELECT d.id, s.org_name AS supermarket, n.org_name AS ngo, d.total_kg, d.status, d.scheduled_date
FROM donations d
JOIN users s ON s.id = d.supermarket_id
JOIN users n ON n.id = d.ngo_id
ORDER BY d.created_at DESC;

-- 6. Unread notifications per user
SELECT user_id, COUNT(*) AS unread
FROM notifications
WHERE is_read = FALSE
GROUP BY user_id;
