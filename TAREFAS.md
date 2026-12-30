# TAREFAS — MOTION STUDIO (`motion-studio/evolucao`)

**Backup criado antes desta rodada:** tag git `backup-pre-tarefas-4a5f44b`  
**Regra de origem/licença:** apenas código/ativos originais do projeto ou licenças livres (MIT / CC0 / Blender próprio).  
**Legenda:** `feito` (no código, ligado e validado em testes/build) · `parcial` (base pronta no código, mas depende de ativo externo `.glb`/áudio real, deploy ou teste físico no celular) · `não feito` (pendente).

---

## Fases

### 1. PUBLICAR PARA TESTE
- [parcial] Enviar `motion-studio/evolucao` ao GitHub — bundle `.zip` gerado; **`git push` não executado daqui** (sem credenciais/permissão de deploy).
- [não feito] Gerar prévia na Vercel (sem mexer na `main`) — depende do usuário enviar a branch.

### 2. CORRIGIR A TELA
- [feito] CSS carregando no build (`import './style.css';` em `src/main.jsx`).
- [feito] Sem sobreposição da prévia/botões no celular (`.ms-preview-sticky` `static` até `860px`).
- [feito] Contraste de `select option` (`#141414` / `#ffffff`) e preset `Exploradora (3D)` mostrando `3D`.
- [parcial] Validação visual em celular real — ainda não testado em aparelho físico.

### 3. EQUIPE IA (Backend Node/FFmpeg)
- [feito] `Dockerfile` + `render.yaml` + mensagem clara de erro em `src/AgentsPanel.jsx`.
- [feito] Guia de hospedagem, `VITE_VOICE_API_URL` e custos em `docs/DEPLOY_BACKEND_EQUIPE_IA.md`.
- [não feito] Backend publicado na nuvem e `VITE_VOICE_API_URL` configurada na Vercel — ação externa do usuário.

### 4. PERSONAGENS E ANIMAIS
- [feito] Presets originais expandidos em `src/modules/characters/presets.js`: bebê, adolescente, criança, homem, mulher, idoso; profissões (médico, professor, policial, bombeiro, fazendeiro, cozinheiro); fantasia (rei, herói, pirata, robô, monstro); tons de pele e tipos de corpo.
- [feito] Botão **Duplicar** no `src/CharacterCreator.jsx`.
- [feito] Catálogo completo de 11 animais (`cachorro`, `gato`, `vaca`, `cavalo`, `porco`, `galinha`, `pássaro`, `peixe`, `cobra`, `leão`, `macaco`) com ações `andar`, `correr`, `comer`, `dormir` em `src/modules/characters/animalsCatalog.js`, ligado ao `EditorCenas.jsx` e `VideoComposition.jsx`.
- [parcial] Carregador `.glb` real (`src/modules/characters/glbRigLoader.js`, Three.js MIT) pronto; links e nomes exatos dos arquivos CC0 em `docs/MODELOS_GLB_CC0.md`.
- [não feito] Arquivos binários `.glb` baixados em `public/models/` (não é possível baixar binários externos para o repo deste ambiente).

### 5. ELEMENTOS FEITOS POR CÓDIGO
- [feito] Catálogo completo `EFEITOS_CODIGO` (26 efeitos + `nenhum`) em `src/modules/vfx/postProcessing.js`: fogo, fumaça, fumaça colorida, chuva, neve, vento, raios, água, faíscas, explosão, poeira, folhas, estrelas, confete, balão de fala, brilho, magia, terremoto, inundação, tornado, arco-íris, corações, lágrimas, suor, linhas de velocidade, onomatopeias — seletor em `EditorCenas.jsx` e camada determinística em `VideoComposition.jsx`.

### 6. CENÁRIOS E OBJETOS
- [feito] 27 cenários detalhados em `src/modules/worlds/detailedScenes.js` (com **Dia / Noite** via `aplicarPeriodoDiaNoite`): casa (sala, quarto, cozinha, banheiro), escola, fazenda, rua, mercado, hospital, praia, floresta, escritório, espaço, igreja, shopping, lanchonete, posto, banco, delegacia, parque, campo de futebol, montanha, deserto, neve, caverna, castelo, fundo do mar.
- [feito] Catálogo de 17 objetos/veículos em `src/modules/worlds/objectsCatalog.js` (móveis, comidas, ferramentas, celular, TV, dinheiro, livros, brinquedos, porta que abre, carro, moto, ônibus, caminhão, trator, bicicleta, barco, avião), ligado ao `EditorCenas.jsx` e `VideoComposition.jsx`.

### 7. ATUAÇÃO
- [feito] 15 emoções em `src/modules/animation/actingEngine.js` (incluindo **`sono`**) e lista completa `ACOES_ATUACAO_COMPLETAS` / `BIBLIOTECA_MOVIMENTOS_PRO` (andar, correr, sentar, pular, dançar, chorar, rir, brigar, assustar, pegar objeto, conversar, comer, beber, dormir, cair, subir, empurrar, carregar, abraçar, bater palma, telefonar, dirigir, olhar mútuo).
- [parcial] Parte das ações ainda usa interpolação/pose simplificada no rig 2D (sem animação esqueletal GLB externa até os `.glb` CC0 serem adicionados).

### 8. ACABAMENTO (Câmera, Áudio, Transições)
- [feito] 10 planos de câmera em `src/modules/worlds/detailedScenes.js`: close, plano médio, zoom suave, travelling, giro, câmera seguindo personagem, câmera lenta, tremor de câmera, tela dividida, flashback (sépia).
- [feito] Catálogo procedural sem direitos autorais em `src/modules/audio/sfxAndMusicCatalog.js`: 5 vozes PT-BR, 8 SFX (`passos`, `porta`, `chuva`, `fogo`, `animais`, `carros`, `trovao`, `aplausos`), 6 músicas por emoção e normalizador de volume.
- [feito] Legendas grandes brancas com contorno preto e destaque palavra por palavra em `src/VideoComposition.jsx`.
- [parcial] Síntese real de áudio/música na saída MP4 do servidor depende do backend publicado; no navegador o WebM depende do suporte do browser (`MediaRecorder`).

### 9. FACILIDADE E EXPORTAÇÃO
- [feito] 12 modelos de história em `src/modules/templates/templateCatalog.js` (inclui comédia, terror leve, aventura, escola, fazenda, família, lição de moral, curiosidades e documentário sem personagem).
- [feito] Exportação gratuita WebM no navegador com progresso e cancelar + botão **Baixar capa (PNG)** (`src/modules/render/browserExport.js` e `src/features/studio/ProductionQualityBar.jsx`).
- [feito] Perfis `9:16` (1080×1920), `16:9` e `1:1` em `src/modules/render/exportPresets.js`.
- [parcial] Drag-and-drop visual e busca com miniatura na timeline + render MP4 real no servidor na nuvem ainda não validados ponta a ponta.

---

## Origem e Licenças
- Código e visuais procedurais: **original MOTION STUDIO**.
- `glbRigLoader.js`: `three/examples/jsm/loaders/GLTFLoader.js` (**MIT**).
- Modelos `.glb` recomendados em `docs/MODELOS_GLB_CC0.md`: **Quaternius (CC0)**, **Kenney (CC0)** ou **Blender próprio**.
