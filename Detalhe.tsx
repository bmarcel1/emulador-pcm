import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../lib/supabase";
import Grid, { Crud, Form } from "../components/Grid";
import { CAMPOS_OS } from "./Lista";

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
  const C = (titulo: string, table: string, rows: any[], cols: string, campos: string, novo: any = {}, col = "wonum") =>
    <Crud key={titulo + aba} titulo={titulo} table={table} rows={rows} cols={cols} campos={campos} reload={load} novo={{ [col]: wo.wonum, ...novo }} />;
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
        <Form key={wo.statusdate} table="workorder" campos={CAMPOS_OS} record={wo} onDone={(x) => { if (x) { setWo(x); load(); } else window.location.hash = "/os"; }} />
        {C("Vários ativos e locais", "multiassetlocci", d.multi ?? [], "sequence:Seq.,assetnum:Ativo,location:Local", "sequence:Seq.:num;assetnum:Ativo:@asset.assetnum;location:Local:@locations.location", {}, "recordkey")}
        {T("Histórico de status", "hist", "status:Status,changedate:Data,changeby:Por")}
      </>}
      {aba === "Planos" && <>
        <Crud titulo="Tarefas" table="workorder" rows={d.tar ?? []} reload={load} cols="taskid:ID,description:Descrição,assetnum:Ativo,status:Status"
          campos="wonum:Nº da tarefa;taskid:ID:num;description:Descrição;assetnum:Ativo:@asset.assetnum;estdur:Duração (h):num;status:Status:WAPPR|APPR|INPRG|COMP|CLOSE|CAN"
          novo={{ parent: wo.wonum, istask: true, status: "WAPPR", taskid: ((d.tar?.length ?? 0) + 1) * 10, wonum: `${wo.wonum}-${(d.tar?.length ?? 0) + 1}` }} />
        {C("Mão de obra", "wplabor", d.wpl ?? [], "craft:Ofício,quantity:Qtd,laborhrs:Horas,rate:Taxa", "craft:Ofício:@craft.craft;skilllevel:Nível;laborcode:Técnico;quantity:Quantidade:num;laborhrs:Horas:num;rate:Taxa:num", { quantity: 1 })}
        {([["Materiais", ["ITEM", "MATERIAL"]], ["Serviços", ["SERVICE"]], ["Ferramentas", ["TOOL"]]] as [string, string[]][]).map(([n, t]) =>
          C(n, "wpitem", wp(t), "description:Descrição,itemnum:Item,itemqty:Qtd,unitcost:Custo unit.,linecost:Total", `linetype:Tipo:${t.join("|")};itemnum:Item:@item.itemnum;description:Descrição;itemqty:Quantidade:num;unitcost:Custo unitário:num;location:Local:@locations.location;directreq:Compra direta:bool`, { linetype: t[0], itemqty: 1 }))}
      </>}
      {aba === "Reais" && <>
        <h2 className="font-semibold mb-1">Planejado x Real</h2>
        <div className="mb-4"><Grid rows={custos} cols="n:Categoria,p:Planejado,r:Real,v:Variação" /></div>
        {C("Mão de obra", "labtrans", d.lab ?? [], "laborcode:Técnico,craft:Ofício,regularhrs:Horas,linecost:Total", "laborcode:Técnico;craft:Ofício:@craft.craft;startdateentered:Data início:date;finishdateentered:Data fim:date;regularhrs:Horas:num;payrate:Taxa:num", {}, "refwo")}
        {C("Materiais", "matusetrans", d.mat ?? [], "itemnum:Item,issuetype:Tipo,quantity:Qtd,linecost:Total", "itemnum:Item:@item.itemnum;issuetype:Tipo:ISSUE|RETURN;quantity:Quantidade:num;unitcost:Custo unitário:num;storeloc:Almoxarifado:@locations.location", { issuetype: "ISSUE" }, "refwo")}
        {C("Serviços", "servrectrans", d.srv ?? [], "description:Descrição,quantity:Qtd,linecost:Total", "itemnum:Serviço:@item.itemnum;description:Descrição;quantity:Quantidade:num;unitcost:Custo unitário:num", {}, "refwo")}
        {C("Ferramentas", "tooltrans", d.tool ?? [], "itemnum:Ferramenta,toolhrs:Horas,linecost:Total", "itemnum:Ferramenta:@item.itemnum;toolqty:Quantidade:num;toolhrs:Horas:num;toolrate:Taxa:num", { toolqty: 1 }, "refwo")}
      </>}
      {aba === "Log" && <>
        {C("Worklog", "worklog", d.log ?? [], "description:Descrição,logtype:Tipo,createby:Por,createdate:Data", "logtype:Tipo:CLIENTNOTE|WORK|UPDATE;createby:Por;description:Descrição:area", {}, "recordkey")}
        <Crud titulo="Descrição longa" table="longdescription" rows={d.ld ?? []} reload={load} cols="ldtext:Texto" campos="ldtext:Texto:area" novo={{ ldownertable: "WORKORDER", ldownercol: "DESCRIPTION", ldkey: wo.workorderid }} />
      </>}
      {aba === ABAS[4] && C("Relatório de falhas", "failurereport", d.fail ?? [], "type:Tipo,linenum:Linha,failurecode:Código", "type:Tipo:PROBLEM|CAUSE|REMEDY;linenum:Linha:num;failurecode:Código:@failurecode.failurecode;assetnum:Ativo:@asset.assetnum", { assetnum: wo.assetnum })}
    </>
  );
}
