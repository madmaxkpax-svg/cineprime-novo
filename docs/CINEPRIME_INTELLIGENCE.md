# CinePrime Intelligence — arquitetura inicial

## Estado da primeira etapa

- Schema criado no Supabase `cineprime-catalogo`.
- Tabelas protegidas por RLS; leitura liberada apenas para membros ativos de `cineprime_intelligence_admins`.
- Escritas reservadas ao `service_role`, usadas pelas Edge Functions.
- Fontes iniciais cadastradas: TMDB API, Deadline Film RSS, Variety newsroom e The Hollywood Reporter newsroom.
- Definições de recorrência registradas em `cineprime_intelligence_jobs`; os jobs ainda não estão agendados em `pg_cron`.
- Edge Function inicial versionada em `supabase/functions/cineprime-intelligence/index.ts`; ainda não implantada.

## Componentes

1. `cineprime_intelligence_sources`: fontes, tipo e nível de confiança.
2. `cineprime_intelligence_items`: rascunhos do Radar, aniversários, In Memoriam e achados de qualidade.
3. `cineprime_intelligence_evidence`: URLs e trechos de evidência que sustentam cada rascunho.
4. `cineprime_intelligence_runs`: histórico de execuções e métricas.
5. `cineprime_quality_findings`: problemas e recomendações técnicas.
6. `cineprime_intelligence_jobs`: cadências e configurações do scheduler.
7. `cineprime_intelligence_admins`: lista explícita de revisores autorizados.

## Fluxo editorial

`cron/operador -> coleta de fontes -> normalização/deduplicação -> Responses API -> rascunho + evidências -> pending_review / needs_verification -> revisão humana -> approved/rejected -> publicação manual`

A Edge Function não publica conteúdo. A aprovação muda somente o status para `approved`. A integração com o feed/tela pública será uma etapa posterior, separada.

### Regra In Memoriam

A Edge Function exige duas origens independentes e pelo menos uma evidência marcada como confirmação oficial para permitir aprovação. Sem isso, o estado é `needs_verification`, a data de falecimento é anulada e o item não pode ser aprovado. Mesmo com confirmação, a revisão humana continua obrigatória.

## Copiloto de Qualidade

A auditoria combina:
- Edge Function: consistência de catálogo, URLs, Storage, permissões, sincronização e logs.
- GitHub Actions + Playwright: navegação real nas telas, login, carregamento de imagens JPG/PNG/WEBP/AVIF, console errors, tempos de resposta e regressões entre navegadores.
- Resultados entram em `cineprime_quality_findings` e aguardam triagem.

Uma Edge Function isolada não substitui um navegador real para testes visuais/UX; por isso o Playwright deve executar no GitHub Actions.

## Secrets necessários antes do deploy

Configurar no Supabase Edge Functions Secrets:
- `OPENAI_API_KEY` — chave da API OpenAI (não é a assinatura ChatGPT).
- `OPENAI_MODEL` — modelo habilitado no projeto OpenAI; opcional, padrão definido no código.
- `TMDB_API_READ_ACCESS_TOKEN` — o projeto já possui esse secret usado pela integração TMDB existente.

Nunca colocar essas chaves no JavaScript do navegador ou no GitHub.

## Exemplo de chamada após deploy

```js
const { data, error } = await db.functions.invoke("cineprime-intelligence", {
  body: {
    action: "draft",
    module: "radar",
    item_type: "news",
    subject: { title: "Título do filme", year: 2026 },
    sources: [{
      source_name: "Fonte editorial",
      source_url: "https://example.com/noticia",
      source_type: "newsroom",
      source_tier: 2,
      source_published_at: new Date().toISOString(),
      excerpt: "Trecho factual da matéria original.",
      is_official_confirmation: false
    }]
  }
});
if (error) throw error;
console.log(data.item_id, data.status);
```

### Revisão

```js
const { data, error } = await db.functions.invoke("cineprime-intelligence", {
  body: { action: "review", item_id: "UUID_DO_RASCUNHO", decision: "approve" }
});
if (error) throw error;
```

## Agendamento proposto (America/Sao_Paulo)

- Radar de notícias: a cada 4 horas.
- Aniversários: diariamente às 06:00.
- Auditoria técnica: diariamente às 03:00.
- Rechecagem de In Memoriam: a cada 2 horas.

Os registros de cadência estão no banco, mas a criação dos cron jobs depende do deploy da função, da configuração dos secrets e do token interno de chamada guardado no Supabase Vault.
