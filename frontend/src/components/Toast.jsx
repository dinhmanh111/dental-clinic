const Toast = ({ message, type = 'success', onClose }) => {
  if (!message) return null

  return (
    <div className="fixed left-4 right-4 top-20 z-[120] animate-fade-in sm:left-auto sm:right-6 sm:top-24 sm:max-w-sm">
      <div
        className={`rounded-xl border px-4 py-3 shadow-lg bg-white flex items-start gap-3 ring-1 ring-black/5 ${
          type === 'error' ? 'border-red-100 text-error' : 'border-green-100 text-success'
        }`}
      >
        <span className="material-symbols-outlined text-[20px]">{type === 'error' ? 'error' : 'check_circle'}</span>
        <p className="text-sm font-bold flex-1">{message}</p>
        <button className="text-text-muted hover:text-text-primary" type="button" onClick={onClose}>
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>
    </div>
  )
}

export default Toast
