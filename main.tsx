import { FormEvent, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { db } from "./lib/supabase";
import Lista from "./pages/Lista";
import Detalhe from "./pages/Detalhe";
import Modulo from "./pages/Modulo";
import "./index.css";

const menu = [["/os", "Ordens de Serviço"], ["/locais", "Locais"], ["/ativos", "Ativos"], ["/itens", "Item Mestre"], ["/inventario", "Inventário"], ["/oficios", "Ofícios"], ["/falhas", "Códigos de Falha"], ["/planos", "Planos de Trabalho"], ["/rotas", "Rotas"], ["/mp", "Manutenção Preventiva"]];

function App() {
  const { pathname } = useLocation();
  return (
    <>
      <header className="bg-neutral-900 text-white px-4 py-3 text-sm"><b>Maximo Simulator</b> | Manage, site SBC <button className="float-right underline" onClick={() => db.auth.signOut()}>Sair</button></header>
      <div className="md:flex min-h-screen">
        <nav className="bg-white md:w-56 border-r p-2 flex md:block overflow-x-auto">
          {menu.map(([h, l]) => <Link key={h} to={h} className="block whitespace-nowrap px-3 py-2 text-sm text-blue-700 hover:bg-neutral-100">{l}</Link>)}
        </nav>
        <main className="flex-1 min-w-0 p-4">
          <Routes>
            <Route path="/" element={<Navigate to="/os" replace />} />
            <Route path="/os" element={<Lista />} />
            <Route path="/os/:id" element={<Detalhe key={pathname} />} />
            <Route path="/:modulo" element={<Modulo key={pathname} />} />
          </Routes>
        </main>
      </div>
    </>
  );
}

function Login() {
  const [criar, setCriar] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState("");
  const volta = window.location.origin + window.location.pathname;
  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMsg("Aguarde…");
    const { error } = criar
      ? await db.auth.signUp({ email, password: senha, options: { emailRedirectTo: volta } })
      : await db.auth.signInWithPassword({ email, password: senha });
    setMsg(error ? error.message : criar ? "Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre." : "");
  }
  async function reenviar() {
    const { error } = await db.auth.resend({ type: "signup", email, options: { emailRedirectTo: volta } });
    setMsg(error ? error.message : "E-mail de confirmação reenviado.");
  }
  const cls = "w-full bg-neutral-100 border-b border-neutral-500 p-3 mb-3";
  return (
    <form onSubmit={enviar} className="max-w-sm mx-auto mt-16 bg-white p-6 border-t-4 border-blue-700">
      <h1 className="text-xl mb-4">{criar ? "Criar conta" : "Entrar"} no Simulador</h1>
      <input className={cls} type="email" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={cls} type="password" required minLength={6} placeholder="Senha (mín. 6 caracteres)" value={senha} onChange={(e) => setSenha(e.target.value)} />
      <button className="w-full bg-blue-700 text-white p-3">{criar ? "Cadastrar" : "Entrar"}</button>
      {msg && <p className="text-sm mt-3">{msg}</p>}
      <button type="button" className="block text-blue-700 text-sm mt-4" onClick={() => { setCriar(!criar); setMsg(""); }}>{criar ? "Já tenho conta" : "Criar conta"}</button>
      <button type="button" className="block text-blue-700 text-sm mt-2" onClick={reenviar}>Reenviar confirmação</button>
    </form>
  );
}

function Portao() {
  const [sessao, setSessao] = useState<unknown>(undefined);
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = db.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (sessao === undefined) return <p className="p-4">Carregando…</p>;
  return sessao ? <HashRouter><App /></HashRouter> : <Login />;
}

createRoot(document.getElementById("root")!).render(<Portao />);
