import { ReactNode } from "react";
export default function Grid({ rows, cols, link }: { rows: any[]; cols: string; link?: (r: any) => ReactNode }) {
  const c = cols.split(",").map((x) => x.split(":"));
  return (
    <div className="overflow-x-auto bg-white">
      <table className="w-full text-sm text-left">
        <thead className="bg-neutral-200"><tr>{c.map(([k, l]) => <th key={k} className="px-3 py-2 font-semibold">{l || k}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b hover:bg-neutral-100">
              {c.map(([k], j) => <td key={k} className="px-3 py-2">{j === 0 && link ? link(r) : String(r[k] ?? "")}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td className="px-3 py-4 text-neutral-500" colSpan={c.length}>Nenhum registro.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
