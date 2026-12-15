import { createRoot } from "react-dom/client";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Lista from "./pages/Lista";
import Detalhe from "./pages/Detalhe";
import Modulo from "./pages/Modulo";
import "./index.css";

const menu = [["/os", "Ordens de Serviço"], ["/locais", "Locais"], ["/ativos", "Ativos"], ["/itens", "Item Mestre"], ["/planos", "Planos de Trabalho"], ["/rotas", "Rotas"], ["/mp", "Manutenção Preventiva"]];

function App() {
  const { pathname } = useLocation();
  return (
    <>
      <header className="bg-neutral-900 text-white px-4 py-3 text-sm"><b>Maximo Simulator</b> | Manage, site SBC</header>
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

createRoot(document.getElementById("root")!).render(<HashRouter><App /></HashRouter>);
