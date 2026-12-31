# Pendências Externas — MOTION STUDIO (Ciclo 300)

Todas as pendências abaixo **não podem ser concluídas apenas localmente** porque exigem credenciais, infraestrutura, binários externos, dispositivos físicos ou autorização explícita.

| Prioridade | Pendência | Impacto | Ação necessária |
|---|---|---|---|
| **P0** | Staging real no Supabase (`supabase/schema.sql`, RLS, Storage, RPC `incrementar_cota_diaria`) | Persistência multiusuário e cotas em banco real | Criar/usar projeto Supabase de staging, aplicar schema e rodar E2E autenticado. |
| **P0** | Provedor de TTS PT-BR (`piper` + modelo PT-BR ou `edge-tts`) | Narração e dublagem real automática | Instalar `piper` ou `edge-tts` na imagem Docker/servidor (ambos ausentes na VM). |
| **P0** | Workers com `>= 2.048 MB RAM` | Renderização 3D 1080p estável | Provisionar no mínimo `2` workers com `2 GB RAM` cada para a meta de `60` curtos + `7` longos/dia. |
| **P1** | Redis / Valkey (`REDIS_URL`) | Rate limiting compartilhado entre múltiplos workers | Conectar instância Redis/Valkey ao adaptador `server/middleware/distributedRateLimit.js`. |
| **P1** | Teste real de carga contínua (24h) | Comprovar capacidade comercial real | Executar benchmark de 24h em staging com fila mista 2D + 3D. |
| **P1** | Ollama / modelos locais de IA | Inferência offline sem custo | Instalar `ollama` na infraestrutura ou configurar chaves gratuitas (`Gemini`/`Groq`/`OpenRouter`). |
| **P2** | Tradução automática multilíngue e assets GLB/glTF externos | Dublagem multilíngue e mundos 3D avançados | Integrar provedor autorizado e catálogo de modelos licenciados. |
| **P2** | Homologação em Android e iPhone físicos | Validação real de toque, áudio e player mobile | Executar checklist manual em aparelhos reais. |
| **P2** | Cobrança / planos comerciais (`cobrancaAtiva: false`) | Monetização SaaS | Somente ativar após autorização expressa e gateway contratado. |
| **P2** | Push / Merge / Deploy | Publicação no GitHub e ambiente remoto | Executar manualmente com o bundle Git verificado quando aprovado. |
