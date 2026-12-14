import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/supabase";
import Grid from "../components/Grid";

export default function Lista() {
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [hist, setHist] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let s = db.from("workorder").select("*").eq("istask", false).order("reportdate", { ascending: false });
    if (!hist) s = s.eq("historyflag", false);
    s.then(({ data, error }) => { setRows(data ?? []); setErro(error?.message ?? ""); });
  }, [hist]);
  const f = rows.filter((r) => `${r.wonum} ${r.description} ${r.assetnum} ${r.status}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <h1 className="text-2xl mb-3">Rastreamento de Ordem de Serviço</h1>
      <div className="flex flex-wrap gap-4 mb-3 text-sm">
        <input className="border-b border-neutral-500 bg-white px-3 py-2 w-72" placeholder="Pesquisar OS, descrição, ativo, status" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="py-2"><input type="checkbox" checked={hist} onChange={(e) => setHist(e.target.checked)} /> Incluir histórico</label>
      </div>
      {erro && <p className="text-red-700">{erro}</p>}
      <Grid rows={f} cols="wonum:Ordem de Serviço,description:Descrição,worktype:Tipo,cxexecdept:Depto. Execução,assetnum:Ativo,reportdate:Relatado em,status:Status"
        link={(r) => <Link className="text-blue-700" to={`/os/${r.workorderid}`}>{r.wonum}</Link>} />
    </>
  );
}
