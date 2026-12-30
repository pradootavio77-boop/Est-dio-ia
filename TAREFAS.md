# TAREFAS — MOTION STUDIO (`motion-studio/evolucao`)

**Base:** commit `4a5f44b`  
**Backup criado antes desta lista:** tag git `backup-pre-tarefas-4a5f44b`  
**Regra de origem/licença:** usar apenas código/ativos originais ou com licença livre (CC0 / MIT / Blender próprio) e anotar a origem.  
**Legenda de status:**
- `feito` — implementado no código, ligado à interface ou pipeline e validado localmente por testes/build.
- `parcial` — parte pronta (ex.: módulo existe ou versão básica funciona), mas ainda faltam itens, ligação completa no MP4/UI ou ativos `.glb`/áudio reais.
- `não feito` — ainda não implementado.

> **Aviso de honestidade:** Nenhuma mudança abaixo foi enviada (`git push`), publicada na Vercel ou testada em celular real / Supabase real por falta de credenciais e permissão de deploy neste ambiente.

---

## Fases na ordem pedida

### 1. PUBLICAR PARA TESTE
- [parcial] Enviar a branch `motion-studio/evolucao` ao GitHub — **não feito aqui** (sem permissão de `git push`); passo a passo pelo celular entregue na resposta.
- [não feito] Gerar prévia na Vercel sem mexer no site principal (`main`) — depende do usuário enviar a branch e abrir o preview automático da Vercel.

### 2. CORRIGIR A TELA
- [feito] CSS carregando no build da Vercel — `import './style.css';` adicionado em `src/main.jsx` (commit `2514646`). Confirmado em build local (`dist/assets/index-JqfB8Mu6.css`).
- [feito] Prévia e botões não ficam por cima do formulário no celular — classe `.ms-preview-sticky` em `src/style.css` (`position: static` em telas `<= 860px`) aplicada em `src/CharacterCreator.jsx`.
- [feito] Contraste de texto preto em fundo preto — regra `select option { background: #141414; color: #ffffff; }` em `src/style.css`.
- [feito] Preset `Exploradora (3D)` mostra `3D` no resumo/prévia — corrigido em `src/CharacterCreator.jsx` (`setModoPrevia(modoPreset)`).
- [parcial] Uso fácil no celular e conferência visual real — ainda **não testado em aparelho físico** com prints/vídeo reais do navegador.

### 3. EQUIPE IA (Backend Node/FFmpeg)
- [feito] `Dockerfile` pronto com Node 22 + `ffmpeg` + `chromium` (`REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium`) e `CMD ["npm", "start"]`.
- [feito] Blueprint `render.yaml` (e `render.staging.yaml`) com `healthCheckPath: /api/status` e variáveis documentadas (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION`, `ALLOWED_ORIGINS`, `SUPABASE_VIDEO_BUCKET`).
- [feito] Mensagem clara em `src/AgentsPanel.jsx` quando `VITE_VOICE_API_URL` falta e a Vercel devolve HTML em vez de JSON.
- [não feito] Backend Node/FFmpeg publicado em hospedagem externa (ex.: Render / Railway / Fly.io) — requer ação do usuário.
- [não feito] Configurar `VITE_VOICE_API_URL` na Vercel (apontando para a URL do backend) e fazer redeploy — requer ação do usuário.

### 4. PERSONAGENS
- [parcial] Base de presets originais (`Narrador Studio`, `Exploradora`, `Cientista`) em `src/modules/characters/presets.js` — faltam **homem, mulher, criança, bebê, adolescente, idoso**.
- [parcial] Carregador real `.glb` com ossos e morph targets (`src/modules/characters/glbRigLoader.js`, origem: wrapper original usando Three.js MIT + catálogo de licenças CC0 Quaternius/Kenney/Blender).
- [não feito] Baixar e colocar arquivos `.glb` gratuitos (CC0) dentro de `public/` — este ambiente não baixa ativos externos para dentro do repo; links diretos e nomes sugeridos serão listados na Fase 4.
- [parcial] Tons de pele, corpos, cabelos e roupas variados — campos já existem no `CharacterCreator.jsx` / `characterSchema.js`, mas falta expandir opções (bebê, adolescente, idoso, profissões e fantasia).
- [não feito] Profissões: médico, professor, policial, bombeiro, fazendeiro, cozinheiro.
- [não feito] Fantasia: rei, herói, pirata, robô, monstro.
- [parcial] Criador com salvar e duplicar — salvar já existe (`CharacterCreator.jsx`); **duplicar** personagem ainda não está disponível como botão dedicado.

### ANIMAIS
- [parcial] Ciclo procedural de movimento (quadrúpede/pássaro) em `src/modules/animation/extendedKinematics.js` (`calcularCicloAnimal`: `cao`, `gato`, `cavalo`, `passaro`).
- [não feito] Modelos visuais (2D/3D/GLB) e ações completas (`andar`, `correr`, `comer`, `dormir`) para: cachorro, gato, vaca, cavalo, porco, galinha, pássaro, peixe, cobra, leão e macaco.

### EXPRESSÕES E AÇÕES (e Atuação)
- [feito] Emoções base em `src/modules/animation/actingEngine.js` (`EMOCOES_COMPLETAS`): `feliz`, `triste`, `raiva` (bravo), `medo`, `surpresa`, `nojo`, `vergonha`, `orgulho`, `ansiedade`, `confusao`, `curiosidade`, `duvida`, `desconfianca`, `alivio`.
- [não feito] Expressão `sono`.
- [parcial] Ações de atuação em `src/modules/animation/extendedKinematics.js` (`BIBLIOTECA_MOVIMENTOS_PRO`): `parado`, `conversar`, `andar`, `correr`, `saltar` (pular), `dancar`, `sentar`, `levantar`, `agachar`, `girar`, `acenar`, `apontar`, `comemorar`, `pegar_objeto`, `escrever`, `digitar`, `abracar`, `esporte`.
- [não feito] Ações faltantes: `chorar`, `rir`, `brigar`, `assustar`, `comer`, `beber`, `dormir`, `cair`, `subir`, `empurrar`, `carregar`, `bater palma`, `telefonar`, `dirigir`.
- [parcial] Conversar olhando um para o outro — função `calcularOlharEContatoVisual` existe em `actingEngine.js`, falta aplicar visualmente entre dois personagens lado a lado na cena.

### 5. ELEMENTOS FEITOS POR CÓDIGO (Efeitos)
- [parcial] Partículas determinísticas em `src/modules/vfx/postProcessing.js`: `poeira`, `chuva`, `neve`, `faiscas`.
- [não feito] Elementos faltantes: fogo, fumaça, fumaça colorida, vento, raios, água, explosão, folhas, estrelas, confete, balões de fala, brilho, magia, terremoto, inundação, tornado, arco-íris, corações, lágrimas, suor, linhas de velocidade, onomatopeias.

### 6. CENÁRIOS E OBJETOS
- [feito] Cenários detalhados com profundidade/blur/sombra no chão em `src/modules/worlds/detailedScenes.js` (`VideoComposition.jsx` e `EditorCenas.jsx`): `escola`, `fazenda`, `casa` (sala).
- [parcial] Catálogo `BIBLIOTECA_MUNDOS` em `src/modules/worlds/worldLibrary.js` (metadados): `cidade_noite`, `escritorio_moderno`, `escola_sala`, `floresta_neblina`, `praia_por_do_sol`, `castelo_historico`, `estacao_espacial`, `metropole_futuro`. Faltam fundos/camadas visuais reais dia e noite.
- [não feito] Cenários faltantes (com objetos próprios, dia/noite): cômodos da casa (quarto, cozinha, banheiro), rua, mercado, hospital, igreja, shopping, lanchonete, posto, banco, delegacia, parque, campo de futebol, montanha, deserto, neve, caverna, fundo do mar.
- [parcial] Objetos básicos em `src/SceneProps.jsx` (`PROPS_DISPONIVEIS` e `detectarPropsDaCena`).
- [não feito] Biblioteca completa de objetos: móveis, comidas, ferramentas, celular, TV, dinheiro, livros, brinquedos, portas que abrem, carros, motos, ônibus, caminhão, trator, bicicleta, barco e avião.

### 7. CÂMERA E ACABAMENTO
- [feito] Planos de câmera em `src/modules/worlds/detailedScenes.js` ligados ao `EditorCenas.jsx` e `VideoComposition.jsx`: `close`, `plano_medio`, `zoom_suave`.
- [parcial] Catálogo de movimentos em `src/modules/direction/cinematography.js`: `estatica`, `zoom_in`, `zoom_out`, `panoramica_dir`, `panoramica_esq`, `travelling`, `dolly_in`, `tracking`. Falta ligar todos no `VideoComposition.jsx` + adicionar **giro**, **tremor de câmera**, **câmera lenta**, **tela dividida**, **flashback**.
- [parcial] Transições cinematográficas em `src/modules/vfx/transitions.js`: `corte_seco`, `fade_preto`, `dissolve`, `wipe_esq`, `slide_dir`.
- [feito] Legendas grandes brancas com contorno preto e destaque palavra por palavra em `src/VideoComposition.jsx` (commit `73f6aa1`).

### 8. ÁUDIO
- [parcial] Mixer de áudio com ducking e presets de emoção em `src/modules/audio/audioMixer.js` + `server/ttsService.js` e `server/sonicService.js`.
- [não feito] Várias vozes em português selecionáveis facilmente na UI sem depender de API paga externa.
- [não feito] Biblioteca local sem direitos autorais (CC0/procedural) de sons (passos, porta, chuva, fogo, animais, carros) e músicas por emoção.
- [parcial] Controle de volume — estrutura em `audioMixer.js`/`MultitrackControlsBar.jsx`, falta validar ponta a ponta com áudio real na prévia e no MP4.

### 9. EDITOR E FACILIDADE (Modelos de História)
- [parcial] Copiar cena e operações de timeline em `src/modules/editor/proEditorOps.js` (`clonarCenaComAjustes`, `removerCenaEAlinharTimeline`, `aplicarDuracaoEmLote`, `aplicarTransicoesEntreCenas`).
- [parcial] Salvamento automático (`src/modules/library/autoSave.js` + `projectManager.js` + `ProjectVersionsPanel.jsx`).
- [não feito] Arrastar e soltar na linha do tempo, desfazer/refazer (undo/redo) completos na UI, busca de itens com miniatura.
- [parcial] Modelos de história prontos em `src/modules/templates/templateCatalog.js`: `shorts_impacto`, `educativo_yt`, `documentario_noir`.
- [não feito] Modelos faltantes: comédia, terror leve, aventura, escola, fazenda, família, lição de moral, curiosidades, documentário sem personagem.
- [parcial] Botão que transforma roteiro em cenas com personagens, cenário e efeitos — existe base em `src/storyEngine.js` e `src/modules/studio/smartStudioEngine.js`; precisa integrar com os novos cenários/efeitos/objetos e garantir edição completa de cada cena.

### EXPORTAÇÃO
- [feito] Perfis `9:16` (1080×1920), `16:9` (1280×720 / 1920×1080) e `1:1` (1080×1080) em `src/modules/render/exportPresets.js`.
- [feito] Exportação gratuita WebM no navegador (`src/modules/render/browserExport.js`) com barra/status de progresso e botão cancelar em `src/features/studio/ProductionQualityBar.jsx` (commit `c49ad3a`).
- [feito] Débito de cota diária só após conclusão do render persistente em `server.js` (commit `c49ad3a`).
- [não feito] Capa do vídeo (thumbnail customizada/automática exportável).
- [parcial] MP4 no servidor (`render-service.js` + FFmpeg) — pronto no código, **não testado com o backend publicado na nuvem** nesta sessão.

---

## Registro de Origem e Licenças
- Código e shaders/CSS deste repositório: **original do projeto MOTION STUDIO**.
- `src/modules/characters/glbRigLoader.js`: usa `three/examples/jsm/loaders/GLTFLoader.js` (licença **MIT**, Three.js).
- Modelos `.glb` recomendados para uso futuro (Fase 4): **Quaternius (CC0)**, **Kenney (CC0)** ou modelos próprios criados no **Blender** (`R$ 0`, uso comercial livre).
