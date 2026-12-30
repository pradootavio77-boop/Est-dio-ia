# Modelos `.glb` Gratuitos com Licença CC0 (Fase 4)

O projeto já inclui o carregador real **`src/modules/characters/glbRigLoader.js`** (baseado em `GLTFLoader` do Three.js, licença MIT), que mapeia ossos (`mapearOssosPadrao`) e expressões faciais/morph targets (`aplicarExpressaoMorphTargets`).

> **Transparência:** deste ambiente não consigo baixar arquivos binários externos `.glb` para dentro do repositório. Abaixo estão fontes **100% gratuitas com licença CC0** (uso comercial livre, sem royalty) e os nomes exatos recomendados para salvar em **`public/models/`**.

## Fontes oficiais CC0 (gratuitas)
- **Quaternius (CC0):** `https://quaternius.com/` — pacotes de personagens humanos (Ultimate Modular Men/Women), animais (Ultimate Animated Animals) e cenários low-poly/estilizados.
- **Kenney (CC0):** `https://kenney.nl/assets` — pacotes modulares de personagens, cidade, móveis, natureza e veículos.
- **Blender próprio (100% seu):** exportar como `.glb` (glTF Binary) com ossos (`Armature`) e *Shape Keys* para expressões faciais.

## Nomes de arquivos esperados em `public/models/`
Salve os arquivos baixados com estes nomes (ou aponte a URL no carregador):

### Personagens (`public/models/characters/`)
- `homem.glb` — adulto masculino (Quaternius *Ultimate Modular Men* ou Blender)
- `mulher.glb` — adulta feminina (Quaternius *Ultimate Modular Women* ou Blender)
- `crianca.glb` — criança estilizada (Blender / Quaternius escalado)
- `bebe.glb` — bebê estilizado (Blender)
- `adolescente.glb` — adolescente estilizado (Blender)
- `idoso.glb` — idoso estilizado (Blender)

### Animais (`public/models/animals/`)
- `cachorro.glb`, `gato.glb`, `vaca.glb`, `cavalo.glb`, `porco.glb`, `galinha.glb`, `passaro.glb`, `peixe.glb`, `cobra.glb`, `leao.glb`, `macaco.glb`

### Profissões / Fantasia (opcionais sobre os rigs base)
- `medico.glb`, `professor.glb`, `policial.glb`, `bombeiro.glb`, `fazendeiro.glb`, `cozinheiro.glb`
- `rei.glb`, `heroi.glb`, `pirata.glb`, `robo.glb`, `monstro.glb`

### Dica para o celular
Mantenha cada `.glb` abaixo de **3 MB** (texturas 512×512 ou 1024×1024) para carregar rápido no navegador móvel.
