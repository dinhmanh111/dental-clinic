const EmptyState = ({ icon = 'inbox', title = 'Chưa có dữ liệu', description = 'Dữ liệu sẽ hiển thị tại đây khi được tạo.' }) => (
  <div className="rounded-2xl border border-dashed border-border-base bg-surface-container-low/40 p-8 text-center">
    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-bg-card text-text-muted">
      <span className="material-symbols-outlined">{icon}</span>
    </div>
    <p className="font-bold text-text-primary">{title}</p>
    <p className="mt-1 text-sm text-text-secondary">{description}</p>
  </div>
)

export default EmptyState
