import { ChevronRight, Lock } from 'lucide-react'
import { ReportChips } from '@/components/shared/ReportChips'
import { emptyReportDates, type CaseSide, type CaseStatus } from '@/lib/case-documents'
import { cn } from '@/lib/utils'

interface CaseFileButtonProps {
  side: CaseSide
  patientName: string
  status?: CaseStatus
  onOpen: () => void
  className?: string
}

/** The row's way into a case: the three reports at a glance, and what to do. */
export function CaseFileButton({ side, patientName, status, onOpen, className }: CaseFileButtonProps) {
  const action = side === 'clinic' ? 'Send or write' : 'View or write'
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Reports and messages for ${patientName}${status?.unread ? ' (new)' : ''}`}
      className={cn(
        'group/case rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-left transition-all hover:border-gold hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
        className
      )}
    >
      <ReportChips reports={status?.reports ?? emptyReportDates()} className="flex-nowrap" />
      <span className="mt-1.5 flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-navy">
        <Lock className="h-3 w-3 text-gold-dark" aria-hidden="true" />
        {action}
        {status?.unread ? (
          <span className="ml-auto rounded-full bg-red-500 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-white">
            New
          </span>
        ) : (
          <ChevronRight className="ml-auto h-3 w-3 text-gray-300 transition-transform group-hover/case:translate-x-0.5" aria-hidden="true" />
        )}
      </span>
    </button>
  )
}
