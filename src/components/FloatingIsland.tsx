import type { ReactNode } from 'react'
import './FloatingIsland.css'

interface FloatingIslandProps {
  children: ReactNode
  label?: string
}

export default function FloatingIsland({
  children,
  label,
}: FloatingIslandProps) {
  return (
    <aside className="floating-island" aria-label={label}>
      {children}
    </aside>
  )
}
