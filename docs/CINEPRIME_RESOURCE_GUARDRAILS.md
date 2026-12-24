# CinePrime — controles de consumo e manutenção

## Controles implantados
- Cache em memória por 45 segundos para consultas repetidas do carrossel e da playlist musical no mesmo contexto da página.
- Atualização forçada do cache após inserir ou excluir imagem/música, preservando a consistência dos dados.
- Cache de seis horas, por instância aquecida da Edge Function, para os dicionários de gêneros do TMDB; chamadas simultâneas compartilham a mesma consulta.
- Índices para as chaves estrangeiras do módulo de inteligência e qualidade.
- Snapshot diário de recursos às 06:00 (America/Sao_Paulo), via pg_cron (09:00 UTC).

## Monitoramento
A tabela `public.cineprime_resource_health_snapshots` registra:
- Quantidade e bytes dos objetos nos três buckets CinePrime.
- Tamanho total das tabelas públicas.
- Contagem de filmes, imagens do carrossel e músicas.
- Achados de qualidade abertos.
- Alertas de crescimento: mais de 50 MB de Storage ou 25 MB de tabelas desde a medição anterior; aviso ao ultrapassar 500 objetos.

## Regras de segurança
- Não apagar arquivos originais nem índices apenas porque aparecem como “unused” em uma janela curta.
- Não alterar permissões da função de backup sem confirmar que o fluxo de backup não depende dela.
- Não agendar chamadas de IA/TMDB recorrentes sem chave, orçamento e limite de execução definidos.
- Conferir a evolução do egress no painel de Usage; logs de requisição não equivalem ao faturamento.

## Referências operacionais
- Projeto Supabase: `ajfqoixqewykognhzgls`
- Aplicação web: `madmaxkpax-svg/cineprime-novo`
- Aplicação TV: `madmaxkpax-svg/cineprime-tv` (WebView da aplicação web; não mantém uma segunda conexão Supabase própria).
