import { FormEvent, ReactNode, useEffect, useState } from "react";
import { db } from "../lib/supabase";

export default function Grid({ rows, cols, link }: { rows: any[]; cols: string; link?: (r: any) => ReactNode }) {
  const c = cols.split(",").map((x) => x.split(":"));
  const [f, setF] = useState<Record<string, string>>({});
  const vis = rows.filter((r) => c.every(([k]) => String(r[k] ?? "").toLowerCase().includes((f[k] ?? "").toLowerCase())));
  return (
    <div className="overflow-x-auto bg-white">
      <table className="w-full text-sm text-left">
        <thead className="bg-neutral-200"><tr>{c.map(([k, l]) => <th key={k} className="px-3 py-2">{l || k}<input aria-label={`Filtrar ${l || k}`} className="block w-full min-w-20 font-normal border-b border-neutral-500 px-1" value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></th>)}</tr></thead>
        <tbody>
          {vis.map((r, i) => <tr key={i} className="border-b">{c.map(([k], j) => <td key={k} className="px-3 py-2">{j === 0 && link ? link(r) : String(r[k] ?? "")}</td>)}</tr>)}
          {!vis.length && <tr><td className="px-3 py-4 text-neutral-500" colSpan={c.length}>Nenhum registro.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

const PK: Record<string, string> = { locations: "locationsid", asset: "assetuid", pm: "pmuid", routes: "routesid", inventory: "inventoryid", multiassetlocci: "multiid" };
const pk = (t: string) => PK[t] ?? t + "id";
const BTN = "px-4 py-2 text-sm ";

// campos: "coluna:Rótulo:tipo" separados por ";" (num, date, datetime-local, bool, area, A|B, @tabela.coluna)
export function Form({ table, campos, record, onDone }: { table: string; campos: string; record: any; onDone: (saved?: any) => void }) {
  const F = campos.split(";").map((x) => x.split(":"));
  const id = record[pk(table)];
  const [v, setV] = useState<any>(record);
  const [opts, setOpts] = useState<Record<string, string[][]>>({});
  const [erro, setErro] = useState("");
  useEffect(() => {
    F.filter(([, , t]) => t?.startsWith("@")).forEach(async ([k, , t]) => {
      const [tab, col] = t.slice(1).split(".");
      const { data } = await db.from(tab).select(`${col},description`).order(col);
      const m = new Map((data ?? []).map((r: any) => [r[col], `${r[col]} - ${r.description ?? ""}`]));
      setOpts((o) => ({ ...o, [k]: [...m] as string[][] }));
    });
  }, [campos]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const body: any = {};
    if (!id) Object.assign(body, record);
    F.forEach(([k]) => { const x = v[k]; if (x !== undefined && x !== "") body[k] = x; else if (id) body[k] = null; });
    if (!id && table !== "item" && table !== "longdescription") { body.siteid = "SBC"; body.orgid = "DEMO"; }
    const q = id ? db.from(table).update(body).eq(pk(table), id) : db.from(table).insert(body);
    const { data, error } = await q.select().single();
    if (error) setErro(error.message); else onDone(data);
  }
  async function excluir() {
    if (!window.confirm("Excluir este registro?")) return;
    const { error } = await db.from(table).delete().eq(pk(table), id);
    if (error) setErro(error.message); else onDone();
  }
  return (
    <form onSubmit={salvar} className="bg-white border-t-2 border-blue-700 p-4 mb-4">
      <div className="grid sm:grid-cols-3 gap-3 text-sm">
        {F.map(([k, label, t]) => {
          const val = v[k] ?? "";
          const set = (x: any) => setV({ ...v, [k]: x });
          const cls = "w-full bg-neutral-100 border-b border-neutral-500 p-2";
          const list = t?.startsWith("@") ? [...(opts[k] ?? []), ...(val && !opts[k]?.some(([a]) => a === val) ? [[val, val]] : [])] : t?.includes("|") ? t.split("|").map((o) => [o, o]) : null;
          return (
            <label key={k} className={t === "area" ? "sm:col-span-3" : ""}>
              <span className="text-neutral-600">{label}</span>
              {list ? <select className={cls} value={val} onChange={(e) => set(e.target.value)}><option value="">—</option>{list.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
                : t === "area" ? <textarea className={cls} rows={3} value={val} onChange={(e) => set(e.target.value)} />
                : t === "bool" ? <input type="checkbox" className="block m-2" checked={!!val} onChange={(e) => set(e.target.checked)} />
                : <input className={cls} type={t === "num" ? "number" : t || "text"} step="any" value={t === "date" ? val.slice(0, 10) : t === "datetime-local" ? val.slice(0, 16) : val} onChange={(e) => set(e.target.value)} />}
            </label>
          );
        })}
      </div>
      {erro && <p className="text-red-700 text-sm mt-2">{erro}</p>}
      <div className="flex gap-2 mt-4">
        <button className={BTN + "bg-blue-700 text-white"}>Salvar</button>
        <button type="button" className={BTN + "bg-neutral-200"} onClick={() => onDone()}>Cancelar</button>
        {id && <button type="button" className={BTN + "text-red-700 ml-auto"} onClick={excluir}>Excluir</button>}
      </div>
    </form>
  );
}

export function Crud({ titulo, table, cols, campos, rows, novo = {}, reload, acao, filho }: {
  titulo?: string; table: string; cols: string; campos: string; rows: any[]; novo?: any; reload: () => void;
  acao?: (r: any) => ReactNode; filho?: (r: any) => ReactNode;
}) {
  const [rec, setRec] = useState<any>(null);
  return (
    <section className="mb-5">
      <div className="flex justify-between items-center mb-1">
        <h2 className="font-semibold">{titulo}</h2>
        <button className={BTN + "bg-blue-700 text-white"} onClick={() => setRec({ ...novo })}>+ Novo</button>
      </div>
      {rec && <>
        <Form key={rec[pk(table)] ?? "novo"} table={table} campos={campos} record={rec} onDone={(s) => { setRec(s && filho ? s : null); reload(); }} />
        {rec[pk(table)] && filho?.(rec)}
      </>}
      <Grid rows={rows} cols={cols} link={(r) => <span className="whitespace-nowrap"><button className="text-blue-700 underline" onClick={() => setRec(r)}>✎ {String(r[cols.split(":")[0]] ?? "")}</button>{acao?.(r)}</span>} />
    </section>
  );
}
