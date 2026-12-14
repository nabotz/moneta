import { useEffect, useState } from 'react'

export function scheduleDebouncedSearch(query: string, onDebounced: (query: string) => void, delay = 150): () => void {
  const timer = setTimeout(() => onDebounced(query), delay)
  return () => clearTimeout(timer)
}

export function useDebouncedSearch(query: string, delay = 150): string {
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  useEffect(() => scheduleDebouncedSearch(query, setDebouncedQuery, delay), [delay, query])
  return debouncedQuery
}
