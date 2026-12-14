import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../lib/supabase";
import Grid from "../components/Grid";

const ABAS = ["Ordem de Serviço", "Planos", "Reais", "Log", "Relatório de Falhas"];

export default function Detalhe() {
  const { id } = useParams<{ id: string }>();
  const [wo, setWo] = useState<any>(null);
  const [d, setD] = useState<Record<string, any[]>>({});
  const [aba, setAba] = useState(ABAS[0]);
  const [erro, setErro] = useState("");
  const load = useCallback(async () => {
    const { data: w, error } = await db.from("workorder").select("*").eq("workorderid", id).single();
    if (error) return setErro(error.message);
    setWo(w);
    const q = (t: string, col = "wonum") => db.from(t).select("*").eq(col, w.wonum).eq("siteid", w.siteid);
    const res = await Promise.all([q("workorder", "parent"), q("wplabor"), q("wpitem"), q("labtrans", "refwo"), q("matusetrans", "refwo"), q("servrectrans", "refwo"), q("tooltrans", "refwo"), q("worklog", "recordkey"), q("failurereport"), q("wostatus"), q("multiassetlocci", "recordkey"),
      db.from("longdescription").select("*").eq("ldownertable", "WORKORDER").eq("ldkey", w.workorderid)]);
    const keys = "tar,wpl,wpi,lab,mat,srv,tool,log,fail,hist,multi,ld".split(",");
    setD(Object.fromEntries(keys.map((k, i) => [k, res[i].data ?? []])));
  }, [id]);
  useEffect(() => { load(); }, [load]);
  async function status(s: string) {
    const { error } = await db.from("workorder").update({ status: s }).eq("workorderid", id);
    setErro(error?.message ?? ""); load();
  }
  if (!wo) return <p>{erro || "Carregando…"}</p>;
  const T = (titulo: string, k: string, cols: string) => <section className="mb-4"><h2 className="font-semibold mb-1">{titulo}</h2><Grid rows={d[k] ?? []} cols={cols} /></section>;
  const wp = (tipos: string[]) => (d.wpi ?? []).filter((r) => tipos.includes(r.linetype));
  const custos = [["Horas de mão de obra", "labhrs"], ["Mão de obra", "labcost"], ["Materiais", "matcost"], ["Serviços", "servcost"], ["Ferramentas", "toolcost"]]
    .map(([n, k]) => ({ n, p: wo["est" + k], r: wo["act" + k], v: (Number(wo["act" + k]) - Number(wo["est" + k])).toFixed(2) }));
  return (
    <>
      <div className="flex flex-wrap justify-between gap-2 mb-3">
        <h1 className="text-2xl">OS {wo.wonum}: {wo.description}</h1>
        <label className="text-sm">Status <select className="border p-2" value={wo.status} onChange={(e) => status(e.target.value)}>
          {"NEW,WAPPR,APPR,WSCH,INPREP,INPRG,COMP,CLOSE,CAN".split(",").map((s) => <option key={s}>{s}</option>)}
        </select></label>
      </div>
      {erro && <p className="text-red-700">{erro}</p>}
      <div className="flex overflow-x-auto border-b mb-4">
        {ABAS.map((a) => <button key={a} onClick={() => setAba(a)} className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 ${a === aba ? "border-blue-700 font-semibold" : "border-transparent"}`}>{a}</button>)}
      </div>
      {aba === ABAS[0] && <>
        <dl className="grid sm:grid-cols-3 gap-3 bg-white p-4 mb-4 text-sm">
          {"worktype,status,statusdate,assetnum,location,pmnum,jpnum,route,reportdate,reportedby,targstartdate,targcompdate,schedstart,schedfinish,actstart,actfinish,cxpersongroup,cxexecdept,cxcraft,cxassetcomp,cxassetsys,cxglseg,cxworeason,siteid,orgid".split(",").map((k) =>
            <div key={k}><dt className="text-neutral-500">{k}</dt><dd className="border-b min-h-6">{String(wo[k] ?? "")}</dd></div>)}
        </dl>
        {T("Vários ativos e locais", "multi", "sequence:Seq.,assetnum:Ativo,location:Local")}
        {T("Histórico de status", "hist", "status:Status,changedate:Data,changeby:Por")}
      </>}
      {aba === "Planos" && <>
        {T("Tarefas e OS filhas", "tar", "taskid:ID,wonum:OS,description:Descrição,assetnum:Ativo,status:Status")}
        {T("Mão de obra", "wpl", "craft:Ofício,quantity:Qtd,laborhrs:Horas,rate:Taxa")}
        {([["Materiais", ["ITEM", "MATERIAL"]], ["Serviços", ["SERVICE"]], ["Ferramentas", ["TOOL"]]] as [string, string[]][]).map(([n, t]) =>
          <section key={n} className="mb-4"><h2 className="font-semibold mb-1">{n}</h2><Grid rows={wp(t)} cols="itemnum:Item,description:Descrição,itemqty:Qtd,unitcost:Custo unit.,linecost:Total" /></section>)}
      </>}
      {aba === "Reais" && <>
        <h2 className="font-semibold mb-1">Planejado x Real</h2>
        <div className="mb-4"><Grid rows={custos} cols="n:Categoria,p:Planejado,r:Real,v:Variação" /></div>
        {T("Mão de obra", "lab", "laborcode:Técnico,craft:Ofício,regularhrs:Horas,linecost:Total")}
        {T("Materiais", "mat", "itemnum:Item,issuetype:Tipo,quantity:Qtd,linecost:Total")}
        {T("Serviços", "srv", "description:Descrição,quantity:Qtd,linecost:Total")}
        {T("Ferramentas", "tool", "itemnum:Ferramenta,toolhrs:Horas,linecost:Total")}
      </>}
      {aba === "Log" && <>
        {T("Worklog", "log", "createdate:Data,createby:Por,logtype:Tipo,description:Descrição")}
        {T("Descrição longa", "ld", "ldtext:Texto")}
      </>}
      {aba === ABAS[4] && T("Relatório de falhas", "fail", "linenum:Linha,type:Tipo,failurecode:Código,assetnum:Ativo")}
    </>
  );
}
