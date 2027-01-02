-- Run against wishlist_db as its owner, after making a backup.
-- Additive, transactional; no rows are deleted.
BEGIN;
ALTER TABLE wishlist ADD COLUMN IF NOT EXISTS list_mode varchar(20);
ALTER TABLE wishlist ADD COLUMN IF NOT EXISTS create_request_id varchar(36);
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS category varchar(60);
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS priority varchar(10);
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS product_url varchar(2048);
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS custom_image_url varchar(2048);
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS photo text;
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS catalog_hint varchar(128);
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS created_at timestamp(6) with time zone;
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS favorite boolean;
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS create_request_id varchar(36);

-- Hibernate can generate an enum check for the old PRIVATE/PUBLIC values.
-- Replace only a check whose sole column is access_rights and whose definition
-- includes the two old enum values. Other checks remain intact.
DO $$
DECLARE c record;
BEGIN
    FOR c IN
        SELECT conname FROM pg_constraint
        WHERE conrelid = 'wishlist'::regclass
          AND contype = 'c'
          AND conkey = ARRAY[(SELECT attnum FROM pg_attribute
                              WHERE attrelid = 'wishlist'::regclass AND attname = 'access_rights')]::smallint[]
          AND pg_get_constraintdef(oid) LIKE '%PRIVATE%'
          AND pg_get_constraintdef(oid) LIKE '%PUBLIC%'
    LOOP
        EXECUTE format('ALTER TABLE wishlist DROP CONSTRAINT %I', c.conname);
    END LOOP;
END $$;
ALTER TABLE wishlist ADD CONSTRAINT wishly_access_rights_v2
    CHECK (access_rights IN ('PRIVATE', 'PUBLIC', 'FRIENDS', 'LINK'));
COMMIT;
