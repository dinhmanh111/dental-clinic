const ResponsiveTable = ({ columns, data, emptyState, getRowKey }) => (
  <div className="overflow-hidden rounded-2xl border border-border-base bg-bg-card shadow-sm">
    <div className="hidden overflow-x-auto print:block lg:block">
      <table className="w-full min-w-[760px] text-left print:min-w-0">
        <thead className="border-b border-border-base bg-bg-main">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className="px-5 py-3 text-xs font-bold uppercase text-text-muted">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-base">
          {data.map((row, index) => (
            <tr key={getRowKey ? getRowKey(row) : row.id || index}>
              {columns.map((column) => (
                <td key={column.key} className="px-5 py-4 text-sm">
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="divide-y divide-border-base print:hidden lg:hidden">
      {data.map((row, index) => (
        <div key={getRowKey ? getRowKey(row) : row.id || index} className="space-y-3 p-4">
          {columns.map((column) => (
            <div key={column.key} className="flex items-start justify-between gap-4">
              <span className="text-xs font-bold uppercase text-text-muted">{column.label}</span>
              <span className="text-right text-sm">{column.render ? column.render(row) : row[column.key]}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
    {data.length === 0 && <div className="p-5">{emptyState}</div>}
  </div>
)

export default ResponsiveTable
