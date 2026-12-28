import type { SupabaseClient } from '@supabase/supabase-js'

const BUCKET = 'case-files'

/**
 * Removes the stored parts of these referrals' reports. Has to run BEFORE the
 * referral rows go: they take `case_documents` with them (ON DELETE CASCADE),
 * and with it the only record of which objects belong to whom.
 *
 * Quiet when the table is missing, so the suite also runs on a database where
 * 2027-03-case-files.sql has not been applied yet.
 */
export async function removeCaseFileObjects(supabase: SupabaseClient, referralIds: string[]): Promise<number> {
  if (referralIds.length === 0) return 0
  const { data } = await supabase.from('case_documents').select('id, chunk_count').in('referral_id', referralIds)
  const paths = (data ?? []).flatMap((d) =>
    Array.from({ length: d.chunk_count as number }, (_, i) => `${d.id}/${i}`)
  )
  if (paths.length > 0) await supabase.storage.from(BUCKET).remove(paths)
  return paths.length
}

/** Same, for every referral whose patient carries the run's prefix. */
export async function removeCaseFileObjectsByPrefix(supabase: SupabaseClient, prefix: string): Promise<number> {
  const { data } = await supabase.from('referrals').select('id').like('patient_name', `${prefix}%`)
  return removeCaseFileObjects(supabase, (data ?? []).map((r) => r.id as string))
}
