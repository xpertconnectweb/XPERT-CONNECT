'use client'

import { useSearchParams } from 'next/navigation'
import { parseDirectoryUrlState } from '@/lib/search/directory-url-state'
import { ProDirectory, type ProDirectoryProps } from './ProDirectory'

/**
 * Reads the query string for /directory/<category>, and nothing else: it
 * keeps `useSearchParams` out of the page so the masthead, the sample and
 * the structured data still prerender (see DirectoryClient).
 */
export function ProDirectoryClient(props: Omit<ProDirectoryProps, 'initialState'>) {
  const params = useSearchParams()
  return <ProDirectory {...props} initialState={parseDirectoryUrlState(params)} />
}
