-- +goose Up
-- Add a new field on urls
ALTER TABLE urls
ADD COLUMN hostname TEXT;

-- Add another new field on urls
ALTER TABLE urls
ADD COLUMN domain TEXT;

-- Add a new field on credentials
ALTER TABLE credentials
ADD COLUMN hostname TEXT;

-- Add another new field on credentials
ALTER TABLE credentials
ADD COLUMN domain TEXT;

-- [Urls] Search by hostname and sort by updated_at as latest and id as tie breaker.
CREATE INDEX urls_idx_hostname_updatedat_id ON urls (hostname ASC, updated_at DESC, id ASC);

-- [Urls] Search by domain and sort by updated_at as latest and id as tie breaker.
CREATE INDEX urls_idx_domain_updatedat_id ON urls (domain ASC, updated_at DESC, id ASC);

-- [Credentials] Search by hostname and sort by updated_at as latest and id as tie breaker.
CREATE INDEX credentials_idx_hostname_updatedat_id ON credentials (hostname ASC, updated_at DESC, id ASC);

-- [Credentials] Search by domain and sort by updated_at as latest and id as tie breaker.
CREATE INDEX credentials_idx_domain_updatedat_id ON credentials (domain ASC, updated_at DESC, id ASC);

-- +goose Down
DROP INDEX IF EXISTS credentials_idx_domain_updatedat_id;
DROP INDEX IF EXISTS credentials_idx_hostname_updatedat_id;
DROP INDEX IF EXISTS urls_idx_domain_updatedat_id;
DROP INDEX IF EXISTS urls_idx_hostname_updatedat_id;
ALTER TABLE credentials DROP COLUMN domain;
ALTER TABLE credentials DROP COLUMN hostname;
ALTER TABLE urls DROP COLUMN domain;
ALTER TABLE urls DROP COLUMN hostname;
