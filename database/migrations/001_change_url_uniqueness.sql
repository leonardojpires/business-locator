ALTER TABLE records
ADD CONSTRAINT uq_records_url UNIQUE (url);

