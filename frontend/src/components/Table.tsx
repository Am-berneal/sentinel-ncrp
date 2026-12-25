// Generic, typed data-table used by the multi-row pages (Audit Log, Shift
// Reports, etc.). `columns` describes how to render each cell from a row of
// type T, so the same component works for any shape of data without
// per-page table markup; `mono` switches a column to the monospace/
// tabular-numbers font used for codes, hashes and counts throughout the app.
import { motion } from "framer-motion";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  mono?: boolean;
}

export function Table<T>({
  columns,
  rows,
  onRowClick,
  getRowKey,
}: {
  columns: Column<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
  getRowKey: (row: T, index: number) => string;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-outline-variant">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-surface-container-low border-b border-outline-variant">
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-gutter-md py-gutter-sm text-label-sm font-label uppercase text-on-surface-variant"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <motion.tr
              key={getRowKey(row, i)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15, delay: Math.min(i * 0.02, 0.3) }}
              onClick={() => onRowClick?.(row)}
              whileHover={onRowClick ? { backgroundColor: "var(--color-surface-container-low)" } : undefined}
              className={`border-b border-outline-variant last:border-0 ${onRowClick ? "cursor-pointer" : ""}`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-gutter-md py-gutter-sm text-body-sm ${col.mono ? "font-mono tabular-nums" : "font-body"}`}
                >
                  {col.render(row)}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
