# Deploy do Backend Node/FFmpeg (Equipe IA)

O frontend (Vercel) é estático e não executa Node, Chromium ou FFmpeg. Quando a variável `VITE_VOICE_API_URL` não está configurada na Vercel, as chamadas `/api/...` caem no rewrite `/(.*) -> /index.html` do `vercel.json` e devolvem HTML em vez de JSON — causando o erro na tela **Equipe IA**.

## 1. Onde hospedar o backend (já preparado com `Dockerfile` + `render.yaml`)

| Plataforma | Plano gratuito | Observações / Custos |
|---|---|---|
| **Render** (`render.yaml` já no repo) | **Free** (`R$ 0`, 512 MB RAM) | Dorme por inatividade; pode derrubar renderização FFmpeg/Chromium pesada. Para vídeos contínuos: plano pago **Starter/Standard**. |
| **Railway** | Créditos iniciais limitados (pago após uso) | Suporta Docker nativo; cobra por CPU/RAM/banda usada. |
| **Fly.io** | Sem plano free garantido para alto consumo | Cobra por máquina/RAM usada; bom para worker FFmpeg dedicado. |
| **Computador local + túnel (teste grátis)** | **`R$ 0`** | Rodar `npm start` localmente e expor temporariamente com Cloudflare Tunnel/ngrok apenas para testar. |

## 2. Variáveis obrigatórias no servidor (NUNCA colocar no frontend)
- `NODE_ENV=production`
- `PORT=3000`
- `SUPABASE_URL` — URL do seu projeto Supabase
- `SUPABASE_SERVICE_ROLE_KEY` — chave privada do Supabase (somente backend!)
- `AI_ENCRYPTION` — chave de criptografia das conexões de IA salvas
- `ALLOWED_ORIGINS` — URL do seu site na Vercel (e URLs de preview)
- `SUPABASE_VIDEO_BUCKET=videos-finais`
- `RENDER_CONCURRENCY=1`
- `MAX_RENDER_TIMEOUT_MS=600000`

## 3. O que configurar na Vercel (Frontend)
1. Acesse **Vercel → Projeto MOTION STUDIO → Settings → Environment Variables**.
2. Adicione:
   - Nome: **`VITE_VOICE_API_URL`**
   - Valor: **`https://SUA-URL-DO-BACKEND`** (sem barra `/` no final; ex.: `https://motion-studio-api.onrender.com`).
3. Marque **Production** e **Preview** e faça **Redeploy** (variáveis `VITE_*` só entram no bundle durante o build).

## 4. Como verificar se funcionou
- Abra `https://SUA-URL-DO-BACKEND/api/status` no navegador.
- Deve responder **JSON** (ex.: `{ "status": "ok" ... }`), e não HTML.
- No app, abra **Equipe IA**: o erro de "HTML em vez de JSON" some.

## 5. O que tem custo (resumo honesto)
- **Grátis (`R$ 0`):** Frontend Vercel Hobby, exportação **WebM no navegador** (`browserExport.js`), Supabase Free (limites do plano gratuito), Render Free para testes leves de API/JSON.
- **Pode ter custo:** hospedagem Node/FFmpeg sempre ligada com mais RAM para renderizar **MP4 1080p** no servidor, APIs pagas de LLM/TTS (OpenAI, ElevenLabs, etc.) se você conectar chaves pagas em **Conexões IA**.
