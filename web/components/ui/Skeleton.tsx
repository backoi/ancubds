export function O({ className = '' }: { className?: string }) {
  return <span className={`skeleton block ${className}`} />
}

export function KhungTheTin() {
  return (
    <div className="card flex gap-3.5 overflow-hidden p-3">
      <O className="h-[8.5rem] w-[13rem] shrink-0 rounded-[var(--radius-sm)]" />
      <div className="min-w-0 flex-1 space-y-2.5 py-1">
        <O className="h-5 w-4/5" />
        <O className="h-5 w-2/5" />
        <O className="h-4 w-3/5" />
        <div className="flex gap-2 pt-1.5">
          <O className="h-6 w-24 rounded-full" />
          <O className="h-6 w-20 rounded-full" />
        </div>
      </div>
    </div>
  )
}

export function KhungTheLuoi() {
  return (
    <div className="card overflow-hidden">
      <O className="h-44 w-full rounded-none" />
      <div className="space-y-2.5 p-3.5">
        <O className="h-5 w-full" />
        <O className="h-5 w-3/5" />
        <O className="h-4 w-2/5" />
      </div>
    </div>
  )
}

export function KhungDauTrang() {
  return (
    <div className="space-y-3">
      <O className="h-4 w-56" />
      <O className="h-9 w-[22rem] max-w-full" />
      <O className="h-4 w-full max-w-3xl" />
      <O className="h-4 w-2/3 max-w-2xl" />
    </div>
  )
}

export function KhungBoLoc() {
  return (
    <div className="card hidden space-y-5 p-4 lg:block">
      <O className="h-6 w-40" />
      {[4, 6, 5].map((n, i) => (
        <div key={i} className="space-y-2">
          <O className="h-3.5 w-24" />
          {Array.from({ length: n }).map((_, j) => <O key={j} className="h-4 w-full" />)}
        </div>
      ))}
    </div>
  )
}
