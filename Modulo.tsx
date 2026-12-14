import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../lib/supabase";
import Grid from "../components/Grid";

const M: Record<string, [string, string, string]> = {
  locais: ["Locais", "locations", "location:Local,description:Descrição,type:Tipo,status:Status"],
  ativos: ["Ativos", "asset", "assetnum:Ativo,description:Descrição,location:Local,cxabcd:ABC,status:Status"],
  planos: ["Planos de Trabalho", "jobplan", "jpnum:Plano,description:Descrição,jpduration:Duração,status:Status"],
  rotas: ["Rotas", "routes", "route:Rota,description:Descrição,routestopsbecome:Paradas viram,status:Status"],
  mp: ["Manutenção Preventiva", "pm", "pmnum:MP,description:Descrição,route:Rota,nextdate:Próxima data,status:Status"],
};

export default function Modulo() {
  const key = useParams<{ modulo: string }>().modulo;
  const m = M[key!];
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    if (!m) return;
    const { data, error } = await db.from(m[1]).select("*");
    setRows(data ?? []); if (error) setMsg(error.message);
  }, [m]);
  useEffect(() => { load(); }, [load]);
  if (!m) return <p>Módulo não encontrado.</p>;
  async function gerar(r: any) {
    const { data, error } = await db.rpc("generate_wo_from_pm", { p_pmnum: r.pmnum, p_siteid: r.siteid });
    setMsg(error ? error.message : `OS ${data} gerada.`); load();
  }
  return (
    <>
      <h1 className="text-2xl mb-3">{m[0]}</h1>
      {msg && <p className="mb-2 text-sm">{msg}</p>}
      <Grid rows={rows} cols={m[2]} link={key === "mp" ? (r) => <>{r.pmnum} <button className="ml-2 bg-blue-700 text-white px-2 py-1" onClick={() => gerar(r)}>Gerar OS</button></> : undefined} />
    </>
  );
}
