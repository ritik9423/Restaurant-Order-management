-- Ensure order_type supports BULK (and future order types) even on databases
-- originally created with Hibernate 6's MySQL ENUM column type.
ALTER TABLE orders MODIFY COLUMN order_type VARCHAR(20) NOT NULL;
