import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ACOES_ANIMACAO,
  normalizarPersonagem,
  resolverCorCabelo,
  resolverCorRoupa
} from './characterSchema.js';
import {
  calcularOlharEContatoVisual,
  calcularSquashStretch
} from './modules/animation/actingEngine.js';

const CAMERA_PRESETS = [
  { id: 'frente', label: 'Frente', pos: [0, 1.45, 4.4], look: [0, 1.18, 0] },
  { id: 'tres_quartos', label: '3/4', pos: [2.4, 1.55, 3.6], look: [0, 1.18, 0] },
  { id: 'perfil', label: 'Perfil', pos: [4.2, 1.42, 0.2], look: [0, 1.18, 0] },
  { id: 'rosto', label: 'Rosto', pos: [0, 2.02, 1.65], look: [0, 1.98, 0] },
  { id: 'corpo', label: 'Corpo inteiro', pos: [0, 1.25, 5.1], look: [0, 1.05, 0] }
];

/**
 * Rig 3D articulado em tempo real (Three.js / WebGL) do MOTION STUDIO.
 * - Membros em 2 segmentos: ombro -> cotovelo -> antebraço -> mão; quadril -> joelho -> canela -> sapato
 * - Cabeça com orelhas, nariz, sobrancelhas emocionais, piscada e boca/lip-sync
 * - 7 estilos de cabelo, 9 acessórios, proporções físicas e cores personalizadas
 * - 9 animações reais e 5 ângulos de câmera cinematográficos
 */
export default function Character3DPreview({ character, initialPose = 'parado' }) {
  const containerRef = useRef(null);
  const poseRef = useRef(initialPose);
  const lipSyncRef = useRef(false);
  const cameraPresetRef = useRef('tres_quartos');

  const [pose, setPose] = useState(initialPose);
  const [lipSyncAtivo, setLipSyncAtivo] = useState(false);
  const [camPreset, setCamPreset] = useState('tres_quartos');
  const [erroWebGL, setErroWebGL] = useState('');

  const p = normalizarPersonagem(character);
  const accessoriesKey = p.accessoriesList.join(',');

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    lipSyncRef.current = lipSyncAtivo;
  }, [lipSyncAtivo]);

  useEffect(() => {
    cameraPresetRef.current = camPreset;
  }, [camPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    let frameId;
    let disponivel = true;

    try {
      const largura = Math.max(260, container.clientWidth || 380);
      const altura = 400;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#090909');
      scene.fog = new THREE.Fog('#090909', 7, 16);

      const camera = new THREE.PerspectiveCamera(35, largura / altura, 0.1, 100);
      camera.position.set(2.4, 1.55, 3.6);
      camera.lookAt(0, 1.18, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setSize(largura, altura);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Iluminação de estúdio cinematográfico monocromática (key + fill + rim)
      const hemi = new THREE.HemisphereLight('#ffffff', '#18181b', 0.9);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
      keyLight.position.set(3.5, 5.5, 4.2);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight('#d4d4d8', 0.85);
      fillLight.position.set(-4, 2.5, 3);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight('#f4f4f5', 1.6);
      rimLight.position.set(-2.5, 3.5, -4);
      scene.add(rimLight);

      // Piso de estúdio com grade sutil
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 64),
        new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.72, metalness: 0.18 })
      );
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.18, 1.22, 64),
        new THREE.MeshBasicMaterial({ color: '#52525b', side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.005;
      scene.add(ring);

      const grid = new THREE.GridHelper(6, 12, '#3f3f46', '#1f1f23');
      grid.position.y = 0.002;
      scene.add(grid);

      // Materiais da ficha
      const skinColor = p.skin;
      const eyeColor = p.eyes;
      const hairColor = resolverCorCabelo(p);
      const outfitColor = resolverCorRoupa(p);
      const pantsColor = p.pantsColor;
      const shoeColor = p.shoeColor;
      const accentColor = p.accentColor;

      const isSlim = p.bodyType === 'Esbelto';
      const isStrong = p.bodyType === 'Forte';
      const isChild = p.bodyType === 'Infantil';
      const torsoScaleX = isStrong ? 1.2 : isSlim ? 0.86 : 1.0;
      const bodyHeightScale = isChild ? 0.8 : 1.0;
      const headScale = isChild ? 1.18 : 1.0;
      const has = id => p.accessoriesList.includes(id);

      const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.52 });
      const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.45 });
      const clothMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.62 });
      const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.15 });
      const darkMat = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.45, metalness: 0.25 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.72 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.48 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.12 });
      const scleraMat = new THREE.MeshStandardMaterial({ color: '#fafafa', roughness: 0.2 });
      const mouthMat = new THREE.MeshStandardMaterial({ color: '#3b151a', roughness: 0.5 });

      const root = new THREE.Group();
      root.scale.setScalar(bodyHeightScale);
      scene.add(root);

      const pelvis = new THREE.Group();
      pelvis.position.y = 0.92;
      root.add(pelvis);

      // === PERNAS ARTICULADAS (quadril -> coxa -> joelho -> canela -> sapato) ===
      const criarPerna = x => {
        const hip = new THREE.Group();
        hip.position.set(x, 0, 0);

        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.28, 8, 16), pantsMat);
        thigh.position.y = -0.22;
        hip.add(thigh);

        const knee = new THREE.Group();
        knee.position.y = -0.44;
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 8, 16), pantsMat);
        shin.position.y = -0.2;
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.32), shoeMat);
        shoe.position.set(0, -0.42, 0.06);
        knee.add(shin, shoe);
        hip.add(knee);

        return { hip, knee };
      };

      const leftLeg = criarPerna(-0.16);
      const rightLeg = criarPerna(0.16);
      pelvis.add(leftLeg.hip, rightLeg.hip);

      // === TRONCO ===
      const torsoGroup = new THREE.Group();
      pelvis.add(torsoGroup);

      const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.44, 10, 20), clothMat);
      torsoMesh.position.y = 0.36;
      torsoMesh.scale.set(torsoScaleX, 1, 0.78);
      torsoGroup.add(torsoMesh);

      const belt = new THREE.Mesh(
        new THREE.TorusGeometry(0.24 * torsoScaleX, 0.032, 10, 28),
        accentMat
      );
      belt.rotation.x = Math.PI / 2;
      belt.scale.set(1, 0.8, 1);
      belt.position.y = 0.06;
      torsoGroup.add(belt);

      // Mochila 3D
      if (has('mochila')) {
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.18), accentMat);
        pack.position.set(0, 0.38, -0.26);
        torsoGroup.add(pack);
      }

      // Capa 3D com balanço
      let capePivot = null;
      if (has('capa')) {
        capePivot = new THREE.Group();
        capePivot.position.set(0, 0.68, -0.21);
        const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.03), accentMat);
        cape.position.y = -0.46;
        capePivot.add(cape);
        torsoGroup.add(capePivot);
      }

      // Cachecol 3D
      if (has('cachecol')) {
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 10, 24), accentMat);
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 0.72;
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.04), accentMat);
        tail.position.set(0.11, 0.56, 0.17);
        torsoGroup.add(scarf, tail);
      }

      // === BRAÇOS ARTICULADOS (ombro -> braço -> cotovelo -> antebraço -> mão) ===
      const criarBraco = x => {
        const shoulder = new THREE.Group();
        shoulder.position.set(x, 0.64, 0);

        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 8, 16), clothMat);
        upper.position.y = -0.18;
        shoulder.add(upper);

        const elbow = new THREE.Group();
        elbow.position.y = -0.34;
        const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 8, 16), skinMat);
        fore.position.y = -0.15;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), skinMat);
        hand.position.y = -0.31;
        elbow.add(fore, hand);
        shoulder.add(elbow);

        return { shoulder, elbow };
      };

      const leftArm = criarBraco(-0.34 * torsoScaleX);
      const rightArm = criarBraco(0.34 * torsoScaleX);
      torsoGroup.add(leftArm.shoulder, rightArm.shoulder);

      // === PESCOÇO & CABEÇA ===
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.14, 16), skinMat);
      neck.position.y = 0.76;
      torsoGroup.add(neck);

      const head = new THREE.Group();
      head.position.y = 1.04;
      head.scale.setScalar(headScale);
      torsoGroup.add(head);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 26, 26), skinMat);
      const faceSX = p.faceShape === 'quadrado' ? 1.02 : p.faceShape === 'redondo' ? 1.04 : 0.94;
      const faceSY = p.faceShape === 'redondo' ? 0.98 : 1.06;
      skull.scale.set(faceSX, faceSY, 0.94);
      head.add(skull);

      // Orelhas e nariz
      const earGeo = new THREE.SphereGeometry(0.055, 12, 12);
      const earL = new THREE.Mesh(earGeo, skinMat);
      earL.position.set(-0.25 * faceSX, 0, 0);
      earL.scale.set(0.6, 1.2, 0.8);
      const earR = earL.clone();
      earR.position.x = 0.25 * faceSX;
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.085, 10), skinMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, -0.02, 0.255);
      head.add(earL, earR, nose);

      // Cabelos 3D por estilo
      if (p.hairStyle !== 'careca') {
        if (p.hairStyle === 'cacheado') {
          const offsets = [[-0.14, 0.22, 0.08], [0, 0.27, 0.04], [0.14, 0.22, 0.08], [-0.19, 0.14, -0.05], [0.19, 0.14, -0.05], [0, 0.22, -0.14]];
          offsets.forEach(([ox, oy, oz]) => {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), hairMat);
            puff.position.set(ox, oy, oz);
            head.add(puff);
          });
        } else if (p.hairStyle === 'moicano') {
          const crest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.36), hairMat);
          crest.position.set(0, 0.28, -0.02);
          head.add(crest);
        } else {
          const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.275, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
            hairMat
          );
          cap.position.y = 0.04;
          cap.scale.set(faceSX, 1.04, 0.96);
          head.add(cap);
          if (p.hairStyle === 'longo') {
            const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.16), hairMat);
            backHair.position.set(0, -0.12, -0.18);
            head.add(backHair);
          } else if (p.hairStyle === 'rabo_cavalo') {
            const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.28, 8, 12), hairMat);
            tail.position.set(0, -0.04, -0.29);
            tail.rotation.x = 0.35;
            head.add(tail);
          }
        }
      }

      // Olhos com pálpebras para piscar
      const eyeGroup = new THREE.Group();
      head.add(eyeGroup);
      const eyeWhiteGeo = new THREE.SphereGeometry(p.eyeStyle === 'grande' ? 0.056 : 0.046, 14, 14);
      const irisGeo = new THREE.SphereGeometry(p.eyeStyle === 'grande' ? 0.034 : 0.028, 12, 12);

      const eyeL = new THREE.Mesh(eyeWhiteGeo, scleraMat);
      eyeL.position.set(-0.088, 0.025, 0.22);
      const irisL = new THREE.Mesh(irisGeo, eyeMat);
      irisL.position.set(-0.088, 0.025, 0.248);

      const eyeR = eyeL.clone();
      eyeR.position.x = 0.088;
      const irisR = irisL.clone();
      irisR.position.x = 0.088;
      eyeGroup.add(eyeL, irisL, eyeR, irisR);

      // Sobrancelhas emocionais
      const expr = p.expression || 'Feliz';
      const browTilt = expr === 'Bravo' ? 0.32 : expr === 'Triste' || expr === 'Assustado' ? -0.3 : 0;
      const browY = expr === 'Surpreso' || expr === 'Assustado' ? 0.125 : 0.1;
      const browGeo = new THREE.BoxGeometry(0.095, 0.022, 0.025);
      const browL = new THREE.Mesh(browGeo, darkMat);
      browL.position.set(-0.088, browY, 0.24);
      browL.rotation.z = -browTilt;
      const browR = browL.clone();
      browR.position.x = 0.088;
      browR.rotation.z = browTilt;
      head.add(browL, browR);

      // Boca articulada (escala em Y para lip-sync)
      const mouth = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, expr === 'Surpreso' ? 0.02 : 0.08, 6, 12),
        mouthMat
      );
      mouth.rotation.z = Math.PI / 2;
      mouth.position.set(0, -0.095, 0.225);
      if (has('mascara')) {
        const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.14), darkMat);
        mask.position.set(0, -0.09, 0.185);
        head.add(mask);
      } else {
        head.add(mouth);
      }

      // Acessórios de cabeça
      if (has('oculos')) {
        const frameGeo = new THREE.TorusGeometry(0.068, 0.012, 8, 20);
        const gL = new THREE.Mesh(frameGeo, darkMat);
        gL.position.set(-0.09, 0.025, 0.258);
        const gR = gL.clone();
        gR.position.x = 0.09;
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), darkMat);
        bridge.position.set(0, 0.025, 0.258);
        head.add(gL, gR, bridge);
      }
      if (has('fone')) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.022, 8, 28, Math.PI), darkMat);
        band.position.y = 0.04;
        const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), accentMat);
        cupL.rotation.z = Math.PI / 2;
        cupL.position.set(-0.28, 0.02, 0);
        const cupR = cupL.clone();
        cupR.position.x = 0.28;
        head.add(band, cupL, cupR);
      }
      if (has('chapeu')) {
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28), darkMat);
        brim.position.y = 0.24;
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 24), darkMat);
        crown.position.y = 0.35;
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.238, 0.045, 24), accentMat);
        stripe.position.y = 0.27;
        head.add(brim, crown, stripe);
      }
      if (has('bone')) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.275, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), darkMat);
        dome.position.y = 0.07;
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.22), accentMat);
        visor.position.set(0, 0.14, 0.28);
        head.add(dome, visor);
      }
      if (has('coroa')) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.11, 8), accentMat);
        base.position.y = 0.28;
        head.add(base);
      }

      // Controle de rotação manual por mouse/toque
      let arrastando = false;
      let ultimoX = 0;
      let rotacaoAlvo = 0.25;

      const onDown = e => {
        arrastando = true;
        ultimoX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      };
      const onMove = e => {
        if (!arrastando) return;
        const atualX = e.clientX ?? e.touches?.[0]?.clientX ?? ultimoX;
        rotacaoAlvo += (atualX - ultimoX) * 0.012;
        ultimoX = atualX;
      };
      const onUp = () => {
        arrastando = false;
      };

      const canvas = renderer.domElement;
      canvas.style.touchAction = 'none';
      canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      const clock = new THREE.Clock();

      const animar = () => {
        if (!disponivel) return;
        frameId = requestAnimationFrame(animar);
        const t = clock.getElapsedTime();
        const atualPose = poseRef.current;

        // Transição suave da câmera entre ângulos cinematográficos
        const preset = CAMERA_PRESETS.find(c => c.id === cameraPresetRef.current) || CAMERA_PRESETS[1];
        camera.position.lerp(new THREE.Vector3(...preset.pos), 0.08);
        camera.lookAt(...preset.look);

        if (!arrastando && atualPose === 'parado') {
          rotacaoAlvo += 0.0025;
        }
        root.rotation.y += (rotacaoAlvo - root.rotation.y) * 0.1;

        // Resets base
        pelvis.position.y = 0.92 + Math.sin(t * 2) * 0.015;
        torsoGroup.rotation.set(0, 0, 0);
        leftLeg.hip.rotation.set(0, 0, 0);
        leftLeg.knee.rotation.set(0, 0, 0);
        rightLeg.hip.rotation.set(0, 0, 0);
        rightLeg.knee.rotation.set(0, 0, 0);
        leftArm.shoulder.rotation.set(0, 0, 0.08);
        leftArm.elbow.rotation.set(-0.15, 0, 0);
        rightArm.shoulder.rotation.set(0, 0, -0.08);
        rightArm.elbow.rotation.set(-0.15, 0, 0);
        const olhar3d = calcularOlharEContatoVisual({
          origem: { x: 0, y: 0 },
          alvo: { x: Math.sin(t * 0.5) * 0.4, y: 0.05 },
          frame: Math.floor(t * 30),
          fps: 30
        });
        irisL.position.x = -0.088 + olhar3d.gazeX * 0.012;
        irisR.position.x = 0.088 + olhar3d.gazeX * 0.012;
        const vel3d = atualPose === 'correr' ? Math.cos(t * 9.5) * 3.5 : atualPose === 'andar' ? Math.cos(t * 5.2) * 1.4 : 0;
        const sq3d = calcularSquashStretch(vel3d, 0.16);
        torsoGroup.scale.set(sq3d.scaleX, sq3d.scaleY, sq3d.scaleZ);
        head.rotation.set(0, Math.sin(t * 1.1) * 0.09, 0);
        if (capePivot) capePivot.rotation.x = 0.1 + Math.sin(t * 2) * 0.06;

        if (atualPose === 'andar') {
          const swing = Math.sin(t * 5.2);
          leftLeg.hip.rotation.x = swing * 0.48;
          leftLeg.knee.rotation.x = Math.max(0, -Math.cos(t * 5.2)) * 0.65;
          rightLeg.hip.rotation.x = -swing * 0.48;
          rightLeg.knee.rotation.x = Math.max(0, Math.cos(t * 5.2)) * 0.65;
          leftArm.shoulder.rotation.x = -swing * 0.45;
          leftArm.elbow.rotation.x = -0.35;
          rightArm.shoulder.rotation.x = swing * 0.45;
          rightArm.elbow.rotation.x = -0.35;
          torsoGroup.rotation.x = 0.07;
          pelvis.position.y = 0.92 + Math.abs(swing) * 0.045;
          if (capePivot) capePivot.rotation.x = 0.25 + Math.abs(swing) * 0.12;
        } else if (atualPose === 'correr') {
          const swing = Math.sin(t * 9.5);
          leftLeg.hip.rotation.x = swing * 0.85;
          leftLeg.knee.rotation.x = Math.max(0, -Math.cos(t * 9.5)) * 1.15;
          rightLeg.hip.rotation.x = -swing * 0.85;
          rightLeg.knee.rotation.x = Math.max(0, Math.cos(t * 9.5)) * 1.15;
          leftArm.shoulder.rotation.x = -swing * 0.9;
          leftArm.elbow.rotation.x = -1.15;
          rightArm.shoulder.rotation.x = swing * 0.9;
          rightArm.elbow.rotation.x = -1.15;
          torsoGroup.rotation.x = 0.24;
          pelvis.position.y = 0.92 + Math.abs(swing) * 0.09;
          if (capePivot) capePivot.rotation.x = 0.55 + Math.abs(swing) * 0.18;
        } else if (atualPose === 'acenar') {
          rightArm.shoulder.rotation.set(0, 0, -2.55);
          rightArm.elbow.rotation.set(0, 0, Math.sin(t * 7) * 0.45 - 0.3);
          head.rotation.z = -0.06;
        } else if (atualPose === 'conversar') {
          leftArm.shoulder.rotation.set(-0.5 + Math.sin(t * 4) * 0.28, 0, 0.22);
          leftArm.elbow.rotation.set(-0.85 + Math.cos(t * 4) * 0.2, 0, 0);
          rightArm.shoulder.rotation.set(-0.55 - Math.cos(t * 3.6) * 0.3, 0, -0.22);
          rightArm.elbow.rotation.set(-0.9 + Math.sin(t * 3.6) * 0.2, 0, 0);
          head.rotation.x = Math.sin(t * 3.2) * 0.08;
        } else if (atualPose === 'apontar') {
          rightArm.shoulder.rotation.set(-1.52, 0, -0.08);
          rightArm.elbow.rotation.set(-0.08, 0, 0);
          torsoGroup.rotation.y = -0.2;
          head.rotation.y = 0.22;
        } else if (atualPose === 'comemorar') {
          const hop = Math.abs(Math.sin(t * 6.5));
          pelvis.position.y = 0.92 + hop * 0.2;
          leftArm.shoulder.rotation.set(-0.2, 0, 2.65 + Math.sin(t * 8) * 0.2);
          rightArm.shoulder.rotation.set(-0.2, 0, -2.65 - Math.sin(t * 8) * 0.2);
          leftLeg.knee.rotation.x = hop * 0.25;
          rightLeg.knee.rotation.x = hop * 0.25;
        } else if (atualPose === 'sentar') {
          pelvis.position.y = 0.56;
          leftLeg.hip.rotation.x = -1.45;
          leftLeg.knee.rotation.x = 1.45;
          rightLeg.hip.rotation.x = -1.4;
          rightLeg.knee.rotation.x = 1.4;
          leftArm.shoulder.rotation.x = -0.45;
          rightArm.shoulder.rotation.x = -0.45;
          leftArm.elbow.rotation.x = -0.8;
          rightArm.elbow.rotation.x = -0.8;
        } else if (atualPose === 'reagir') {
          torsoGroup.rotation.x = -0.18;
          leftArm.shoulder.rotation.set(-1.1, 0, 0.55);
          leftArm.elbow.rotation.x = -1.0;
          rightArm.shoulder.rotation.set(-1.1, 0, -0.55);
          rightArm.elbow.rotation.x = -1.0;
          head.rotation.x = -0.1;
        }

        // Piscada natural
        const blink = (t % 3.4) < 0.11;
        eyeGroup.scale.y = blink ? 0.12 : 1;

        // Sincronização labial demonstrativa / modo conversar
        if (!has('mascara')) {
          const falar = lipSyncRef.current || atualPose === 'conversar';
          const open = falar ? 0.45 + Math.abs(Math.sin(t * 14)) * 1.65 : expr === 'Surpreso' ? 1.5 : 0.45;
          mouth.scale.set(falar ? 1.15 : 1, open, 1);
        }

        renderer.render(scene, camera);
      };

      animar();

      return () => {
        disponivel = false;
        cancelAnimationFrame(frameId);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        scene.traverse(obj => {
          obj.geometry?.dispose?.();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose?.());
          else obj.material?.dispose?.();
        });
        renderer.dispose();
      };
    } catch (erro) {
      setErroWebGL(erro.message || 'WebGL indisponível neste dispositivo.');
      return undefined;
    }
  }, [
    p.skin,
    p.eyes,
    p.hair,
    p.hairStyle,
    p.hairColor,
    p.outfit,
    p.outfitColor,
    p.pantsColor,
    p.shoeColor,
    p.accentColor,
    p.bodyType,
    p.faceShape,
    p.eyeStyle,
    p.expression,
    accessoriesKey
  ]);

  if (erroWebGL) {
    return (
      <div className="ms-card" style={{ textAlign: 'left', color: '#d4d4d8', fontSize: 13 }}>
        Prévia 3D WebGL indisponível neste navegador: {erroWebGL}. Use a aba <strong>2D Articulado</strong>.
      </div>
    );
  }

  return (
    <div style={{ marginTop: 10 }}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: 400,
          borderRadius: 12,
          overflow: 'hidden',
          border: '1px solid #262626',
          background: '#090909'
        }}
      />

      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
        {CAMERA_PRESETS.map(preset => (
          <button
            key={preset.id}
            type="button"
            className={`ms-pill ${camPreset === preset.id ? 'active' : ''}`}
            onClick={() => setCamPreset(preset.id)}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          className={`ms-pill ${lipSyncAtivo ? 'active' : ''}`}
          onClick={() => setLipSyncAtivo(v => !v)}
        >
          {lipSyncAtivo ? 'Lip-sync ativo' : 'Testar fala'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
        {ACOES_ANIMACAO.map(item => (
          <button
            key={item.id}
            type="button"
            className={`ms-pill ${pose === item.id ? 'active' : ''}`}
            onClick={() => setPose(item.id)}
          >
            {item.label.split(' ')[0]}
          </button>
        ))}
      </div>

      <p className="ms-help" style={{ marginTop: 8 }}>
        Arraste para girar. Rig 3D articulado em tempo real (Three.js: ombros, cotovelos, quadris, joelhos, piscada, expressões e boca).
        Não substitui malha escultural cinematográfica com mocap.
      </p>
    </div>
  );
}
