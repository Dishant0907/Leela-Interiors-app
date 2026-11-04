-- Per-document Place of Supply (GST state code of the delivery state).
-- NULL = fall back to the previous behaviour (client GSTIN prefix for inter-state, else business state code).
ALTER TABLE costings ADD COLUMN place_of_supply_code text;
ALTER TABLE invoices ADD COLUMN place_of_supply_code text;
