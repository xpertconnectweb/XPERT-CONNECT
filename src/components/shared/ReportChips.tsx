import { Check } from 'lucide-react'
import { CASE_DOCUMENT_LIST, type CaseReportDates } from '@/lib/case-documents'
import { cn } from '@/lib/utils'

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Which of the three reports are in: green once sent, dashed while missing.
 *
 * The same chips for the clinic, the attorney and the admin panel. They carry
 * no link, which is what lets the admin see them at all.
 */
export function ReportChips({ reports, className }: { reports: CaseReportDates; className?: string }) {
  return (
    <span className={cn('inline-flex flex-wrap gap-1', className)}>
      {CASE_DOCUMENT_LIST.map((m) => {
        const sentAt = reports[m.value]
        const state = sentAt ? `sent ${shortDate(sentAt)}` : 'not sent yet'
        return (
          <span
            key={m.value}
            title={`${m.label}: ${state}`}
            data-report={m.value}
            data-sent={sentAt ? 'true' : 'false'}
            className={cn(
              // relative: keeps the sr-only text inside the table's scroll box.
              'relative inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-semibold',
              sentAt
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-dashed border-gray-300 bg-white text-gray-500'
            )}
          >
            {sentAt && <Check className="h-3 w-3" aria-hidden="true" />}
            {m.shortLabel}
            <span className="sr-only">: {state}</span>
          </span>
        )
      })}
    </span>
  )
}
