# MOTION STUDIO — Auditoria e Evolução por Etapas

Data: 2026-12-28  
Branch: `motion-studio/evolucao` (baseada em `origin/integracao/estudio-ia` `ff78ac6` — **Draft PR #6 preservada**)  
Nenhum merge, deploy em produção, execução de SQL em produção ou uso de serviço pago foi feito.

---

## 1. Auditoria completa do projeto existente (`integracao/estudio-ia` / Draft PR #6)

### Problemas reais encontrados
1. **Gerador de personagens (`CharacterCreator.jsx` / `Character3DPreview.jsx`):**
   - Sem chave Gemini paga, a prévia exibia apenas *"Nenhuma imagem gerada ainda"* (sem rig 2D articulado ao vivo).
   - O `Character3DPreview.jsx` anterior usava cápsulas/esferas simples e ignorava `faceShape`, `hairStyle`, `eyeStyle`, `accessoriesList`, `expression`, `pantsColor`/`shoeColor` e `lip-sync` (sem boca nem sobrancelhas em 3D).
   - Não havia opção de enviar imagem própria do aparelho para o personagem sem usar IA paga.
2. **Animação (`VideoComposition.jsx`):**
   - Quando `character.image` existia, a composição apenas balançava/inclinava a imagem estática (`translateY + rotate + scale`) — não era animação articular real.
   - O SVG 2D antigo tinha membros em 1 segmento (sem cotovelos nem joelhos), sem piscada, sem sobrancelhas emocionais, sem acessórios e sem deslocamento horizontal em caminhada/corrida.
   - **Bug crítico de fala:** `const talking = Boolean(activeScene?.dialogue)` fazia **todos** os personagens moverem a boca ao mesmo tempo, mesmo quando apenas um personagem falava.
   - Faltavam objetos/cenários animados (`SceneProps`), fade-in/fade-out de áudio (`fadeInFrames` / `fadeOutFrames`) e legendas queimadas sincronizadas (`showSubtitles`).
3. **Visual e interface:**
   - Todo o frontend usava tema antigo roxo/azul (`#080d1c`, `#18223b`, `#7547ff`) em vez da identidade cinematográfica **preta e branca** do **MOTION STUDIO**.
4. **Editor de cenas (`EditorCenas.jsx`):**
   - Não permitia selecionar **quais personagens** aparecem em cada cena (`characterIds`), **quem fala** (`speakerId` para lip-sync), **expressão emocional**, **modo 2D Articulado vs Imagem IA**, nem **objetos/cenários** (`props`).
5. **Áudio / Sonic:**
   - `Sonic` ainda estava em `parcial_planejamento`, sem gerar arquivos reais de trilha ou efeitos sonoros.
6. **Biblioteca em nuvem (`server.js` / `App.jsx`):**
   - Faltavam rotas autenticadas `PATCH /api/videos/:id` (renomear) e `DELETE /api/videos/:id` (excluir do banco + Storage).
7. **Teste pré-existente em Node 22:**
   - `tests/render-cancel.test.js:52` (`executarComCancelamento não espera além do limite de cancelamento`) apareceu como `cancelledByParent` neste ambiente Node v22.23.5 (não alterado nesta entrega; registrado com transparência).

---

## 2. Melhorias entregues e testadas nesta branch

### Etapa 1 — Personagens 2D e 3D de verdade
- **`src/characterSchema.js`**: 7 estilos de cabelo, 4 formatos de rosto, 4 estilos de olho, 9 acessórios, 6 expressões, 9 ações de animação, cores customizáveis (`hairColor`, `outfitColor`, `pantsColor`, `shoeColor`, `skin`, `eyes`, `accentColor`), `identificarOrador` e `calcularVisemaFala`.
- **`src/Character2DRig.jsx`** *(novo)*: rig 2D articulado hierárquico completo (quadris/joelhos/sapatos, tronco/pescoço/cabeça, ombros/cotovelos/mãos), piscada, sobrancelhas emocionais, visemas de lip-sync determinísticos por frame/texto, balanço de capa/cachecol e IDs únicos de gradiente SVG por instância.
- **`src/Character3DPreview.jsx`**: rig 3D articulado (Three.js/WebGL) com membros em 2 segmentos (ombro/cotovelo e quadril/joelho), orelhas, nariz, sobrancelhas, piscada, boca/lip-sync, todos os cabelos/acessórios, 9 animações, 5 câmeras cinematográficas (`Frente`, `3/4`, `Perfil`, `Rosto`, `Corpo inteiro`) e iluminação monocromática de estúdio.
- **`src/CharacterCreator.jsx`**: prévia imediata em **2D Articulado**, **3D Articulado** ou **Imagem / Ref IA**; upload direto do aparelho; geração/modificação Gemini opcional com aviso de custo; histórico e restauração de versões.

### Etapa 2 — Animação real, lip-sync seletivo e cenários
- **`src/SceneProps.jsx`** *(novo)*: 16 elementos/cenários animados (montanhas, lua, sol, prédios, casa, árvore balançando, porta, portal girando, mesa, cadeira, computador, livro, lâmpada, microfone, carro, foguete) com detecção automática pelo texto da cena.
- **`src/VideoComposition.jsx`**: composição 1920x1080 / 30fps usando `Character2DRig`, **apenas o personagem orador fala/gesticula** (`identificarOrador`), deslocamento horizontal real ao andar/correr, `SceneProps`, 7 movimentos de câmera (`zoom_in`, `zoom_out`, `pan_esquerda`, `pan_direita`, `tracking`, `drama_push`, `estatico`), 3 transições (`fade`, `corte`, `zoom`), fades de áudio e legendas queimadas opcionais (`showSubtitles`).

### Etapa 3 — Identidade visual preta e branca MOTION STUDIO
- `index.html`, `src/style.css`, `src/AuthGate.jsx`, `src/App.jsx`, `src/CharacterCreator.jsx`, `src/EditorCenas.jsx`, `src/AgentsPanel.jsx`, `src/AIConnections.jsx` reformulados na paleta preta e branca de alto contraste (`#050505`, `#0d0d0d`, `#262626`, `#ffffff`), totalmente responsiva para celular e computador.

### Etapa 4 — Editor completo por cena
- `src/EditorCenas.jsx` agora edita individualmente: nome, duração (1–300s), descrição/narração, **orador (lip-sync)**, **expressão**, diálogo, **personagens presentes**, **9 animações**, **modo `rig_2d` vs `imagem_ia`**, **7 câmeras**, **3 transições**, **16 props de cenário**, legenda personalizada, nota de áudio/SFX, cor e imagem de fundo.

### Etapa 5 — Sonic real (WAV procedural) & CRUD de biblioteca em nuvem
- **`server/sonicService.js`**: gera arquivos **WAV PCM 16-bit reais** (trilha instrumental procedural royalty-free + SFX por cena) com fades, controle de volume e adaptador opcional Freesound (`FREESOUND_API_KEY`).
- **`server.js`**: adicionados `GET /api/sonic/provedores`, `POST /api/sonic/gerar` (autenticado + entrega protegida `/videos/*.wav` por posse), `PATCH /api/videos/:id` e `DELETE /api/videos/:id` (somente dono, remove do Storage e da tabela `videos_finais`).
- **`server/mediaPolicy.js`**: valida novos campos hexadecimais de cor e repassa `showSubtitles` / `subtitles` de forma sanitizada.

---

## 3. Testes executados (resultados reais)

- `node --check server.js server/sonicService.js server/mediaPolicy.js agents/registry.js src/characterSchema.js`: **OK**.
- `npm test`: **48 testes — 46 passando, 0 falhas, 1 cancelado (`tests/render-cancel.test.js:52`, pré-existente no Node v22), 1 skipped (`render-e2e.test.js`, opt-in sem `E2E_RENDER=1`)**.
  - Inclui os 4 novos testes em `tests/motion-studio.test.js`: normalização/prompt/snapshot, `identificarOrador`, `calcularVisemaFala` e síntese/inspeção acústica WAV real (`RIFF/WAVE`, `duracaoSegundos`, `rms > 0.01`, fallback sem música).
- `npm run verify:build`: **OK** (`index-D5tu0fBx.js`, 2.119.419 bytes, marcadores confirmados).
- **Smoke test HTTP autenticado (`server.js` + Supabase falso local):**
  - `POST /api/sonic/gerar` sem token → `401`.
  - `POST /api/sonic/gerar` com token → `200`, trilha WAV `176.444 bytes`, `4s`, `rms: 0.10323` + `2` SFX.
  - `GET /videos/*.wav` com token do dono → `200` (`RIFF/WAVE`); sem token → `401`.
  - `DELETE` e `PATCH /api/videos/:id` sem token → `401`.

---

## 4. Limitações reais ainda abertas (transparência)

- **Renderização MP4 real em produção:** exige `docker build`/deploy autorizado em plano com RAM suficiente (não testado contra o Render/Supabase reais).
- **Personagens 3D no MP4 final:** a prévia 3D (Three.js) é articulada em tempo real no navegador; a exportação MP4 Full HD 1080p usa atualmente o **Rig 2D articulado** (`Character2DRig`) ou imagem de referência. Exportação 3D renderizada no vídeo/rigging com mocap e modelos `.glb` esculturais ficam para a próxima etapa.
- **Sonic:** síntese procedural gera camas instrumentais/SFX reais e livres de royalties, mas não substitui música vocal ou orquestral de estúdio.
- **Geração de clipes de vídeo por IA (Sora/Veo/Runway/etc.):** ainda não integrada; depende de autorização de custos e escolha do motor.
- **Sem FFmpeg local nesta VM:** `tests/render-e2e.test.js` permaneceu `SKIP` aqui (o Dockerfile já traz `ffmpeg` e `chromium`).
- **PRs #3, #4 e Draft PR #6:** todas preservadas abertas, sem merge automático.
