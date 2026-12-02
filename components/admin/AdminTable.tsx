import type { ReactNode } from "react";

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export function AdminTable<T>({
  columns,
  rows,
  empty = "Nada por aqui.",
  keyOf,
}: {
  columns: Column<T>[];
  rows: T[];
  empty?: string;
  keyOf: (row: T, index: number) => string;
}) {
  if (rows.length === 0) {
    return <p className="px-3 py-8 text-center text-sm text-ink/55">{empty}</p>;
  }

  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-sand-200/70 font-display text-[10px] uppercase tracking-widest text-ink/55">
          <tr>
            {columns.map((column, index) => (
              <th key={`${column.header}-${index}`} className="px-3 py-2">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={keyOf(row, rowIndex)} className="border-t-2 border-ink/10 align-top">
              {columns.map((column, index) => (
                <td key={`${column.header}-${index}`} className={`px-3 py-2 ${column.className ?? ""}`}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
