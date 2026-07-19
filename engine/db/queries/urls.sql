-- name: AddURL :one
INSERT INTO urls (id, url, hostname, domain)
VALUES (@id, @url, @hostname, @domain)
ON CONFLICT(url) DO UPDATE SET
    updated_at = CURRENT_TIMESTAMP
RETURNING *;

-- name: ListURLs :many
SELECT * FROM urls
ORDER BY updated_at DESC;

-- name: ListURLsWOHostnameDomain :many
SELECT id, url FROM urls
WHERE hostname IS NULL AND domain IS NULL;

-- name: UpdateURLWithHostnameDomainById :exec
UPDATE urls
SET
    hostname = @hostname,
    domain = @domain
WHERE id = @id;

-- name: DeleteURL :exec
DELETE FROM urls
WHERE url = @url;

-- name: GetURL :one
SELECT * FROM urls
WHERE url = @url;
