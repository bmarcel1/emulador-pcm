import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../lib/supabase";
import { Crud } from "../components/Grid";

const ST = "ACTIVE|INACTIVE";
type Mod = { t: string; tab: string; cols: string; campos: string; novo?: any };
const M: Record<string, Mod> = {
  locais: { t: "Locais", tab: "locations", cols: "location:Local,description:Descrição,type:Tipo,status:Status", novo: { type: "OPERATING", status: "OPERATING" },
    campos: "location:Local;description:Descrição;type:Tipo:OPERATING|STOREROOM|REPAIR;status:Status:OPERATING|DECOMMISSIONED;glaccount:Conta contábil;cxpersongroup:Grupo;cxassettype:Tipo de ativo;cxglseg:CX GL Seg;cxposition:Posição" },
  ativos: { t: "Ativos", tab: "asset", cols: "assetnum:Ativo,description:Descrição,location:Local,status:Status", novo: { status: "OPERATING" },
    campos: "assetnum:Ativo;description:Descrição;location:Local:@locations.location;parent:Ativo pai:@asset.assetnum;status:Status;priority:Prioridade:num;serialnum:Nº série;manufacturer:Fabricante;failurecode:Classe de falha:@failurecode.failurecode;isrunning:Em funcionamento:bool;cxpersongroup:Grupo;cxabcd:ABC;cxcomplevel:Complexidade;cxglseg:CX GL Seg;cxposition:Posição;cxrelatedid:Nº ativo relacionado" },
  itens: { t: "Item Mestre", tab: "item", cols: "itemnum:Item,description:Descrição,itemtype:Tipo,status:Status", novo: { itemtype: "ITEM", status: "ACTIVE" },
    campos: "itemnum:Item;description:Descrição;itemtype:Tipo:ITEM|TOOL|SERVICE;issueunit:Unid. saída;orderunit:Unid. compra;rotating:Rotativo:bool;status:Status;cxsapmat:Material SAP;cxitemclass:Classe;cxprodfam:Família" },
  inventario: { t: "Inventário", tab: "inventory", cols: "itemnum:Item,location:Almoxarifado,curbal:Saldo,reorder:Ponto de pedido,deliverytime:Prazo (dias)",
    campos: "itemnum:Item:@item.itemnum;location:Almoxarifado:@locations.location;binnum:Posição;curbal:Saldo:num;reorder:Ponto de pedido:num;deliverytime:Prazo de entrega (dias):num" },
  oficios: { t: "Ofícios", tab: "craft", cols: "craft:Ofício,description:Descrição,rate:Taxa/h", campos: "craft:Ofício:@craft.craft;description:Descrição;rate:Taxa/h:num" },
  falhas: { t: "Códigos de Falha", tab: "failurecode", cols: "failurecode:Código,description:Descrição,type:Tipo", campos: "failurecode:Código;description:Descrição;type:Tipo:CLASS|PROBLEM|CAUSE|REMEDY" },
  planos: { t: "Planos de Trabalho", tab: "jobplan", cols: "jpnum:Plano,description:Descrição,jpduration:Duração,status:Status", novo: { status: "ACTIVE" },
    campos: `jpnum:Plano;description:Descrição;pluscrevnum:Revisão:num;status:Status:${ST};jpduration:Duração (h):num;priority:Prioridade:num;cxworktype:Tipo de serviço;cxpersongroup:CX Grupo;persongroup:Grupo;supervisor:Supervisor` },
  rotas: { t: "Rotas", tab: "routes", cols: "route:Rota,description:Descrição,routestopsbecome:Paradas viram,status:Status", novo: { status: "ACTIVE", routestopsbecome: "TASK" },
    campos: `route:Rota;description:Descrição;status:Status:${ST};routestopsbecome:Paradas viram:TASK|CHILDWO|NONE;cxpersongroup:Grupo` },
  mp: { t: "Manutenção Preventiva", tab: "pm", cols: "pmnum:MP,description:Descrição,nextdate:Próxima data,status:Status", novo: { status: "ACTIVE", worktype: "PM", frequency: 1, frequnit: "MONTHS" },
    campos: `pmnum:MP;description:Descrição;status:Status:${ST};assetnum:Ativo:@asset.assetnum;location:Local:@locations.location;route:Rota:@routes.route;jpnum:Plano de trabalho:@jobplan.jpnum;worktype:Tipo:CM|PM|EM;priority:Prioridade:num;frequency:Frequência:num;frequnit:Unidade:DAYS|WEEKS|MONTHS|YEARS;nextdate:Próxima data:datetime-local;leadtime:Antecedência (dias):num;autogen:Gerar automático:bool;cxpersongroup:Grupo;cxexecdept:Depto. execução;cxcraft:Ofício` },
};

function Paradas({ rota }: { rota: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const load = useCallback(async () => {
    const { data } = await db.from("route_stop").select("*").eq("route", rota).order("stopsequence");
    setRows(data ?? []);
  }, [rota]);
  useEffect(() => { load(); }, [load]);
  return <Crud titulo={`Paradas da rota ${rota}`} table="route_stop" rows={rows} reload={load} novo={{ route: rota, stopsequence: (rows.length + 1) * 10 }}
    cols="stopsequence:Seq.,description:Descrição,assetnum:Ativo,location:Local"
    campos="stopsequence:Sequência:num;description:Descrição;assetnum:Ativo:@asset.assetnum;location:Local:@locations.location;jpnum:Plano:@jobplan.jpnum" />;
}

function ItensPlano({ jp }: { jp: any }) {
  const [d, setD] = useState<any[][]>([[], [], []]);
  const load = useCallback(async () => {
    const res = await Promise.all(["jobtask", "joblabor", "jobmaterial"].map((t) =>
      db.from(t).select("*").eq("jpnum", jp.jpnum).eq("pluscrevnum", jp.pluscrevnum).eq("siteid", jp.siteid)));
    setD(res.map((r) => r.data ?? []));
  }, [jp.jpnum, jp.pluscrevnum, jp.siteid]);
  useEffect(() => { load(); }, [load]);
  const chave = { jpnum: jp.jpnum, pluscrevnum: jp.pluscrevnum };
  return (
    <>
      <Crud titulo="Tarefas do plano" table="jobtask" rows={[...d[0]].sort((a, b) => a.jptask - b.jptask)} reload={load} novo={{ ...chave, jptask: (d[0].length + 1) * 10 }}
        cols="jptask:Tarefa,description:Descrição,taskduration:Duração (h)" campos="jptask:Tarefa:num;description:Descrição;taskduration:Duração (h):num" />
      <Crud titulo="Mão de obra" table="joblabor" rows={d[1]} reload={load} novo={{ ...chave, quantity: 1 }}
        cols="craft:Ofício,quantity:Qtd,laborhrs:Horas,rate:Taxa" campos="craft:Ofício:@craft.craft;skilllevel:Nível;laborcode:Técnico;quantity:Quantidade:num;laborhrs:Horas:num;rate:Taxa:num" />
      <Crud titulo="Materiais, serviços e ferramentas" table="jobmaterial" rows={d[2]} reload={load} novo={{ ...chave, linetype: "ITEM", itemqty: 1 }}
        cols="linetype:Tipo,itemnum:Item,description:Descrição,itemqty:Qtd,unitcost:Custo unit."
        campos="linetype:Tipo:ITEM|MATERIAL|SERVICE|TOOL;itemnum:Item:@item.itemnum;description:Descrição;itemqty:Quantidade:num;unitcost:Custo unitário:num" />
    </>
  );
}

export default function Modulo() {
  const key = useParams<{ modulo: string }>().modulo!;
  const m = M[key];
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    if (!m) return;
    const { data, error } = await db.from(m.tab).select("*");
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
      <h1 className="text-2xl mb-3">{m.t}</h1>
      {msg && <p className="mb-2 text-sm">{msg}</p>}
      <Crud table={m.tab} cols={["asset","locations","jobplan","routes","pm"].includes(m.tab) ? m.cols + ",criado_por:Criado por" : m.cols} campos={m.campos} novo={m.novo} rows={rows} reload={load}
        acao={key === "mp" ? (r) => <button className="ml-3 bg-neutral-800 text-white px-2 py-1" onClick={() => gerar(r)}>Gerar OS</button> : undefined}
        filho={key === "rotas" ? (r) => <Paradas rota={r.route} /> : key === "planos" ? (r) => <ItensPlano key={r.jobplanid} jp={r} /> : undefined} />
    </>
  );
}
