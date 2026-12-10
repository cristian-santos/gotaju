# Gotaju

Mural de pedidos de doação de sangue em Sergipe. Quem precisa de sangue publica um pedido; quem pode doar encontra o pedido, confirma que vai doar e vai ao local de coleta indicado (Hemose ou IHHS).

> Projeto de estudo, desenvolvido com o Claude Code. Sem vínculo com hemocentros.

## O que dá para fazer
- **Mural** de pedidos ativos, com filtros por local, tipo sanguíneo e "compatíveis comigo".
- **Pedir doação**: o paciente e o tipo sanguíneo, com prazo de até 30 dias.
- **"Vou doar"**: o nome do paciente só aparece para quem confirmou, para informar na recepção do hemocentro.
- **Moderação pela comunidade**: pedidos com 5 denúncias saem do mural automaticamente.
- **Lembrete por e-mail** de quando você pode doar de novo.
- **Página de impacto** com números anônimos.
- Login sem senha (link mágico por e-mail), com captcha.
- Privacidade pela LGPD: consentimento separado para dados de saúde, exclusão da conta e anonimização automática.

## Tecnologias
- [Next.js 16](https://nextjs.org) (App Router, Server Actions, Cache Components) e Tailwind CSS 4
- [Supabase](https://supabase.com): Postgres, login, regras de acesso por linha (RLS) e tarefas agendadas (pg_cron)
- [Resend](https://resend.com) para e-mails e [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) como captcha
- Vitest (regras de negócio) e pgTAP (regras do banco)
- Hospedagem na [Vercel](https://vercel.com)

## Rodando localmente

### Requisitos
- Node.js 20.9 ou superior
- Docker Desktop (para o Supabase local)

### Passos
```bash
npm install
npx supabase start          # sobe o Supabase local (o Docker precisa estar aberto)
cp .env.example .env.local  # preencha com os valores de `npx supabase status`
npm run dev                 # http://localhost:3000
```

Painéis locais do Supabase:
- Studio (banco de dados): http://127.0.0.1:44323
- E-mails de teste (links de login): http://127.0.0.1:44324

## Scripts
| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run lint` | Verificação de código (ESLint) |
| `npm test` | Testes das regras de negócio (Vitest) |
| `npm run test:db` | Testes do banco: privacidade e regras (pgTAP) |
| `npm run db:reset` | Recria o banco local aplicando as migrations |
| `npm run db:types` | Gera os tipos TypeScript a partir do banco |
| `npx supabase stop` | Desliga o Supabase local |
