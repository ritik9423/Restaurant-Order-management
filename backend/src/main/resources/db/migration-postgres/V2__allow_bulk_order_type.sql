-- Ensure order_type column width supports BULK (and future order types).
ALTER TABLE orders ALTER COLUMN order_type TYPE VARCHAR(20);
