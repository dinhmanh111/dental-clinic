const LoadingSkeleton = ({ rows = 4 }) => (
  <div className="rounded-2xl border border-border-base bg-bg-card p-6 shadow-sm">
    <div className="mb-5 h-5 w-48 rounded-lg bg-surface-container animate-pulse" />
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="grid grid-cols-12 gap-3">
          <div className="col-span-4 h-4 rounded-lg bg-surface-container animate-pulse" />
          <div className="col-span-3 h-4 rounded-lg bg-surface-container animate-pulse" />
          <div className="col-span-2 h-4 rounded-lg bg-surface-container animate-pulse" />
          <div className="col-span-3 h-4 rounded-lg bg-surface-container animate-pulse" />
        </div>
      ))}
    </div>
  </div>
)

export default LoadingSkeleton
