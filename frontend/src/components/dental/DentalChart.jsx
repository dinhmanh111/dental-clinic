const upperTeeth = ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28']
const lowerTeeth = ['48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38']

const getToothClass = (count) => {
  if (count > 2) return 'border-error bg-red-50 text-error'
  if (count > 0) return 'border-warning bg-orange-50 text-warning'
  return 'border-border-base bg-bg-card text-text-secondary'
}

const DentalChart = ({ treatments = [], selectedTooth = '', onSelectTooth }) => {
  const treatmentCountByTooth = treatments.reduce((map, treatment) => {
    if (!treatment.toothNumber) return map

    const teeth = String(treatment.toothNumber)
      .split(/[,\s]+/)
      .map((value) => value.replace(/^R/i, '').trim())
      .filter(Boolean)

    teeth.forEach((tooth) => {
      map[tooth] = (map[tooth] || 0) + 1
    })

    return map
  }, {})

  const renderTooth = (tooth) => {
    const count = treatmentCountByTooth[tooth] || 0
    const isSelected = selectedTooth === tooth

    return (
      <button
        key={tooth}
        className={`aspect-square min-h-10 rounded-xl border text-xs font-bold transition-all hover:border-primary hover:text-primary ${
          isSelected ? 'border-primary bg-primary text-white hover:text-white' : getToothClass(count)
        }`}
        title={count ? `Răng ${tooth}: ${count} hồ sơ điều trị` : `Răng ${tooth}`}
        type="button"
        onClick={() => onSelectTooth?.(isSelected ? '' : tooth)}
      >
        {tooth}
      </button>
    )
  }

  return (
    <div className="rounded-2xl border border-border-base bg-bg-card p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-bold text-text-primary">Sơ đồ răng 32 chiếc</h3>
          <p className="text-sm text-text-secondary">Chọn một răng để lọc lịch sử điều trị.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-text-secondary">
          <span className="rounded-full border border-border-base px-2 py-1">Trắng: chưa điều trị</span>
          <span className="rounded-full border border-warning bg-orange-50 px-2 py-1 text-warning">Cam: có điều trị</span>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase text-text-muted">Hàm trên</p>
          <div className="grid grid-cols-8 gap-2 sm:grid-cols-[repeat(16,minmax(0,1fr))]">{upperTeeth.map(renderTooth)}</div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase text-text-muted">Hàm dưới</p>
          <div className="grid grid-cols-8 gap-2 sm:grid-cols-[repeat(16,minmax(0,1fr))]">{lowerTeeth.map(renderTooth)}</div>
        </div>
      </div>
    </div>
  )
}

export default DentalChart
