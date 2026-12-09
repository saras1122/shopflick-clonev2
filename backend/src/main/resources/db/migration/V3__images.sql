-- Uploaded and seeded images; the bytes live in ImageStorage (DATABASE_DESIGN V3, ADR-0005).
CREATE TABLE images (
  id           UUID         NOT NULL,
  storage_key  VARCHAR(255) NOT NULL,
  content_type VARCHAR(50)  NOT NULL,
  size_bytes   BIGINT       NOT NULL,
  uploaded_by  BIGINT,
  created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
  CONSTRAINT pk_images PRIMARY KEY (id),
  CONSTRAINT uk_images_storage_key UNIQUE (storage_key),
  CONSTRAINT fk_images_user FOREIGN KEY (uploaded_by) REFERENCES users (id),
  CONSTRAINT ck_images_type CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  CONSTRAINT ck_images_size CHECK (size_bytes > 0 AND size_bytes <= 5242880)
);
