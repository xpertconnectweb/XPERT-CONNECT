-- =============================================================
-- 2027-03 — Case files: reports and messages between a clinic and a firm
-- =============================================================
--
-- WHY: a clinic has to hand three reports to the attorney on a referral
-- (Initial, MRI, Final), and the two of them have to be able to write to
-- each other about the case, WITHOUT Xpert Connect being able to read any
-- of it. Xpert only gets told that something was sent.
--
-- WHAT IS READABLE IN THIS DATABASE, and what is not:
--   readable    which referral, which of the three report types, how big,
--               when it was sent, when it was first downloaded
--   ciphertext  the report itself, its file name, and every message
--
-- The encryption happens in the app (src/lib/case-files/crypto.ts) with a
-- key that lives only in the server's CASE_FILES_KEY variable. Opening the
-- table or the storage bucket in the Supabase dashboard shows noise.
--
-- ORDER DOES NOT MATTER. Code deployed before this runs reports the feature
-- as "not available yet" and leaves every other screen alone; this can also
-- run first, because nothing existing is altered.
--
-- COST: three empty tables, one empty bucket. Runs in under a second.
-- Idempotent: every statement can run twice.
-- Run in the Supabase SQL Editor (it runs as `postgres`).
-- =============================================================

BEGIN;

-- -------------------------------------------------------------
-- 1. Reports. One row per file; the bytes are in Storage.
--
--    `uploading` rows are files whose parts are still arriving. They are
--    never shown to anyone, and the daily cron removes the ones that were
--    abandoned (src/lib/case-files/store.ts, sweepAbandonedUploads).
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_documents (
  id                  TEXT PRIMARY KEY,
  referral_id         TEXT NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  doc_type            TEXT NOT NULL
                      CONSTRAINT case_documents_type_check
                      CHECK (doc_type IN ('initial_report', 'mri_report', 'final_report')),
  status              TEXT NOT NULL DEFAULT 'uploading'
                      CONSTRAINT case_documents_status_check
                      CHECK (status IN ('uploading', 'ready')),
  file_name_enc       TEXT NOT NULL,
  content_type        TEXT NOT NULL,
  -- 25 MB. Keep in step with MAX_FILE_BYTES in src/lib/case-documents.ts.
  size_bytes          BIGINT NOT NULL
                      CONSTRAINT case_documents_size_check
                      CHECK (size_bytes > 0 AND size_bytes <= 26214400),
  chunk_count         INTEGER NOT NULL
                      CONSTRAINT case_documents_chunks_check
                      CHECK (chunk_count > 0),
  key_version         SMALLINT NOT NULL DEFAULT 1,
  uploaded_by_user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at             TIMESTAMPTZ,
  first_downloaded_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS case_documents_referral_idx
  ON public.case_documents (referral_id, created_at);


-- -------------------------------------------------------------
-- 2. Messages between the two sides of one referral.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_messages (
  id             TEXT PRIMARY KEY,
  referral_id    TEXT NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  sender_side    TEXT NOT NULL
                 CONSTRAINT case_messages_side_check
                 CHECK (sender_side IN ('clinic', 'lawyer')),
  sender_user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  sender_name    TEXT NOT NULL,
  body_enc       TEXT NOT NULL,
  key_version    SMALLINT NOT NULL DEFAULT 1,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS case_messages_referral_idx
  ON public.case_messages (referral_id, created_at);


-- -------------------------------------------------------------
-- 3. When each side last opened the case. Drives the "New" badge, which
--    is the only notice most clinics get: few have an email on file.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_reads (
  referral_id TEXT NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  side        TEXT NOT NULL
              CONSTRAINT case_reads_side_check
              CHECK (side IN ('clinic', 'lawyer')),
  read_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (referral_id, side)
);


-- -------------------------------------------------------------
-- 4. Total bytes stored, for the capacity guard.
--    PostgREST aggregates are off by default, so SUM needs a function.
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.case_documents_bytes()
RETURNS BIGINT
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(SUM(size_bytes), 0)::BIGINT FROM public.case_documents;
$$;


-- -------------------------------------------------------------
-- 5. Same lock-down as every other table (2027-02-security-hardening.sql):
--    RLS on with no policies, and nothing granted to the Data API roles.
--    The app reaches these only through the service role.
-- -------------------------------------------------------------
ALTER TABLE public.case_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_messages  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_reads     ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.case_documents, public.case_messages, public.case_reads
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.case_documents, public.case_messages, public.case_reads
  TO service_role;

REVOKE ALL ON FUNCTION public.case_documents_bytes() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.case_documents_bytes() TO service_role;


-- -------------------------------------------------------------
-- 6. The private bucket. No storage policies on purpose: without one,
--    only the service role can touch it.
--    4 MiB per object: a file is stored in encrypted parts of 3 MiB.
-- -------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('case-files', 'case-files', FALSE, 4194304)
ON CONFLICT (id) DO UPDATE
  SET public = FALSE, file_size_limit = EXCLUDED.file_size_limit;

COMMIT;

-- PostgREST caches the schema; make it notice the new tables now.
NOTIFY pgrst, 'reload schema';


-- -------------------------------------------------------------
-- Verify (optional). Expected: three rows with rls = true, then one row
-- `case-files | false`.
-- -------------------------------------------------------------
-- SELECT relname, relrowsecurity AS rls FROM pg_class
--   WHERE relname IN ('case_documents', 'case_messages', 'case_reads');
-- SELECT id, public FROM storage.buckets WHERE id = 'case-files';
