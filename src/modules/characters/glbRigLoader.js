// Carregador real de modelos 3D .GLB (Three.js GLTFLoader) com suporte a
// esqueleto (Skeleton/Bones) e expressões faciais (morphTargetInfluences).
// Zero custo: compatível com modelos próprios (Blender) e bibliotecas CC0.

export const CATALOGO_LICENCAS_GLB_GRATUITAS = [
  {
    id: 'blender_proprio',
    nome: 'Blender (modelo próprio)',
    licenca: 'Propriedade do criador',
    custo: 'R$ 0',
    requisitos: 'Exportar em .glb com esqueleto (Armature) e Shape Keys faciais (ARKit/VRM).'
  },
  {
    id: 'quaternius_cc0',
    nome: 'Quaternius (modelos estilizados)',
    licenca: 'CC0 (uso comercial permitido sem atribuição)',
    custo: 'R$ 0',
    requisitos: 'Baixar .glb com rig humanoide e validar animações.'
  },
  {
    id: 'kenney_cc0',
    nome: 'Kenney Assets (cenários e props)',
    licenca: 'CC0 (uso comercial permitido)',
    custo: 'R$ 0',
    requisitos: 'Ótimo para móveis, árvores, casas e objetos de cena.'
  }
];

const MAPA_EXPRESSOES_MORPH = {
  sorriso: ['mouthSmile', 'mouthSmileLeft', 'mouthSmileRight', 'joy', 'happy', 'smile'],
  surpresa: ['jawOpen', 'eyeWideLeft', 'eyeWideRight', 'browInnerUp', 'surprised'],
  tristeza: ['mouthFrownLeft', 'mouthFrownRight', 'browInnerUp', 'sorrow', 'sad'],
  bravo: ['browDownLeft', 'browDownRight', 'angry', 'mouthPressLeft', 'mouthPressRight'],
  piscada: ['eyeBlinkLeft', 'eyeBlinkRight', 'blink', 'eyesClosed'],
  fala: ['jawOpen', 'mouthOpen', 'viseme_aa', 'viseme_O', 'aa']
};

export function mapearOssosPadrao(root) {
  const encontrados = {
    head: null,
    neck: null,
    spine: null,
    hips: null,
    leftArm: null,
    rightArm: null,
    leftLeg: null,
    rightLeg: null,
    jaw: null
  };
  if (!root || typeof root.traverse !== 'function') return encontrados;

  root.traverse(obj => {
    if (!obj?.isBone && obj?.type !== 'Bone') return;
    const nome = String(obj.name || '').toLowerCase();
    if (!encontrados.head && /(^|[_:.])head($|[_:.])/.test(nome)) encontrados.head = obj;
    else if (!encontrados.neck && /neck/.test(nome)) encontrados.neck = obj;
    else if (!encontrados.jaw && /jaw/.test(nome)) encontrados.jaw = obj;
    else if (!encontrados.hips && /hips|pelvis/.test(nome)) encontrados.hips = obj;
    else if (!encontrados.spine && /spine/.test(nome)) encontrados.spine = obj;
    else if (!encontrados.leftArm && /(left|l_).*(arm|shoulder|upperarm)/.test(nome)) encontrados.leftArm = obj;
    else if (!encontrados.rightArm && /(right|r_).*(arm|shoulder|upperarm)/.test(nome)) encontrados.rightArm = obj;
    else if (!encontrados.leftLeg && /(left|l_).*(leg|thigh|upleg)/.test(nome)) encontrados.leftLeg = obj;
    else if (!encontrados.rightLeg && /(right|r_).*(leg|thigh|upleg)/.test(nome)) encontrados.rightLeg = obj;
  });

  return encontrados;
}

export function coletarMeshesComMorph(root) {
  const meshes = [];
  if (!root || typeof root.traverse !== 'function') return meshes;
  root.traverse(obj => {
    if (obj?.isMesh && obj.morphTargetDictionary && Array.isArray(obj.morphTargetInfluences)) {
      meshes.push(obj);
    }
  });
  return meshes;
}

export function aplicarExpressaoMorphTargets(meshesComMorph = [], pesos = {}) {
  let aplicados = 0;
  for (const mesh of meshesComMorph) {
    const dict = mesh?.morphTargetDictionary;
    const infl = mesh?.morphTargetInfluences;
    if (!dict || !Array.isArray(infl)) continue;

    // Zera influências antes de aplicar novo estado facial
    for (let i = 0; i < infl.length; i += 1) infl[i] = 0;

    for (const [expressao, valorRaw] of Object.entries(pesos || {})) {
      const valor = Math.max(0, Math.min(1, Number(valorRaw) || 0));
      if (valor <= 0) continue;
      const aliases = MAPA_EXPRESSOES_MORPH[expressao] || [expressao];
      for (const alias of aliases) {
        const idx = dict[alias];
        if (typeof idx === 'number' && idx >= 0 && idx < infl.length) {
          infl[idx] = valor;
          aplicados += 1;
        }
      }
    }
  }
  return aplicados;
}

export async function carregarModeloGlb({ url, GLTFLoaderCtor = null } = {}) {
  if (!url || typeof url !== 'string') {
    throw new Error('URL ou caminho do modelo .GLB não informado.');
  }
  let Loader = GLTFLoaderCtor;
  if (!Loader) {
    const mod = await import('three/examples/jsm/loaders/GLTFLoader.js');
    Loader = mod.GLTFLoader;
  }
  const loader = new Loader();

  const gltf = await new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });

  const scene = gltf?.scene;
  const animations = Array.isArray(gltf?.animations) ? gltf.animations : [];
  const meshesComMorph = coletarMeshesComMorph(scene);
  const ossos = mapearOssosPadrao(scene);
  const temEsqueleto = Object.values(ossos).some(Boolean);
  const temExpressoesFaciais = meshesComMorph.length > 0;

  const dispose = () => {
    if (!scene || typeof scene.traverse !== 'function') return;
    scene.traverse(obj => {
      if (obj.geometry?.dispose) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const mat of mats) {
        if (mat?.dispose) mat.dispose();
      }
    });
  };

  return {
    scene,
    animations,
    meshesComMorph,
    ossos,
    temEsqueleto,
    temExpressoesFaciais,
    dispose
  };
}
