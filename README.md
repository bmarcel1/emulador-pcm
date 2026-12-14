# Simulador Maximo

## Banco
No SQL Editor do Supabase, execute `supabase/schema.sql` e depois `supabase/seed.sql`.

## Publicar no GitHub Pages
1. Envie o conteúdo desta pasta para a raiz do repositório (branch `main`), incluindo `.github`.
2. Settings > Secrets and variables > Actions: crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Settings > Pages > Source: **GitHub Actions**.
4. Em Actions, execute "Deploy GitHub Pages" (ou faça um novo push).

## Rodar localmente
Copie `.env.example` para `.env.local`, preencha e rode `npm install && npm run dev`.

**Atenção:** a chave anon fica visível no site publicado e a RLS é aberta. Use apenas dados fictícios.
