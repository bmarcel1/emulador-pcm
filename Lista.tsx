import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../lib/supabase";
import Grid, { Form } from "../components/Grid";

export const CAMPOS_OS = "wonum:Ordem de Serviço;description:Descrição;worktype:Tipo:CM|PM|EM;assetnum:Ativo:@asset.assetnum;location:Local:@locations.location;jpnum:Plano de trabalho:@jobplan.jpnum;route:Rota:@routes.route;pmnum:MP:@pm.pmnum;reportedby:Relatado por;targstartdate:Início alvo:datetime-local;targcompdate:Fim alvo:datetime-local;schedstart:Início programado:datetime-local;schedfinish:Fim programado:datetime-local;actstart:Início real:datetime-local;actfinish:Fim real:datetime-local;estdur:Duração (h):num;failurecode:Classe de falha:@failurecode.failurecode;problemcode:Problema;cxpersongroup:Grupo;cxexecdept:Depto. execução;cxcraft:Ofício:@craft.craft;cxassetcomp:Componente;cxassetsys:Sistema;cxglseg:CX GL Seg;cxworeason:Motivo";

export default function Lista() {
  const nav = useNavigate();
  const [novo, setNovo] = useState<any>(null);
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
      <button className="bg-blue-700 text-white px-4 py-2 text-sm mb-3" onClick={() => setNovo({ wonum: String(Date.now()).slice(-8), worktype: "CM" })}>+ Nova OS</button>
      {novo && <Form table="workorder" campos={CAMPOS_OS} record={novo} onDone={(s) => { setNovo(null); if (s) nav(`/os/${s.workorderid}`); }} />}
      <div className="flex flex-wrap gap-4 mb-3 text-sm">
        <input className="border-b border-neutral-500 bg-white px-3 py-2 w-72" placeholder="Pesquisar OS, descrição, ativo, status" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="py-2"><input type="checkbox" checked={hist} onChange={(e) => setHist(e.target.checked)} /> Incluir histórico</label>
      </div>
      {erro && <p className="text-red-700">{erro}</p>}
      <Grid rows={f} cols="wonum:Ordem de Serviço,description:Descrição,worktype:Tipo,cxexecdept:Depto. Execução,assetnum:Ativo,reportdate:Relatado em,status:Status,criado_por:Criado por"
        link={(r) => <Link className="text-blue-700" to={`/os/${r.workorderid}`}>{r.wonum}</Link>} />
    </>
  );
}
