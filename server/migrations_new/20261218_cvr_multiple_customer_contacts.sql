ALTER TABLE customer_visits
    ADD COLUMN customer_contacts JSON NULL AFTER contact_phone;
