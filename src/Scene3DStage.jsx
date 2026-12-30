import React, { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  normalizarPersonagem,
  resolverCorCabelo,
  resolverCorRoupa,
  calcularVisemaFala
} from './characterSchema.js';
import { obterMaterialPBR } from './modules/characters/presets.js';
import { calcularPoseCorporal } from './modules/animation/motionEngine.js';
import {
  calcularCicloAnimal,
  calcularMovimentoVeiculo,
  gerarDistribuicaoMultidao
} from './modules/animation/extendedKinematics.js';

function criarMaterial(color, roughness = 0.52, metalness = 0.08, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function criarPersonagem3D(rawChar) {
  const p = normalizarPersonagem(rawChar);
  const root = new THREE.Group();
  const has = id => p.accessoriesList.includes(id);

  const pbrPele = obterMaterialPBR('pele');
  const pbrCabelo = obterMaterialPBR('cabelo');
  const pbrTecido = obterMaterialPBR('tecido');
  const pbrCouro = obterMaterialPBR('couro');

  const skinMat = criarMaterial(p.skin, pbrPele.roughness, pbrPele.metalness);
  const hairMat = criarMaterial(resolverCorCabelo(p), pbrCabelo.roughness, pbrCabelo.metalness);
  const outfitMat = criarMaterial(resolverCorRoupa(p), pbrTecido.roughness, pbrTecido.metalness);
  const pantsMat = criarMaterial(p.pantsColor, pbrTecido.roughness, pbrTecido.metalness);
  const shoeMat = criarMaterial(p.shoeColor, pbrCouro.roughness, pbrCouro.metalness);
  const accentMat = criarMaterial(p.accentColor, 0.32, 0.25);
  const darkMat = criarMaterial('#121216', 0.45, 0.2);
  const whiteMat = criarMaterial('#f4f4f6', 0.25, 0.05);
  const eyeMat = criarMaterial(p.eyes, 0.2, 0.1);
  const mouthMat = criarMaterial('#361419', 0.5, 0.05);

  const widthScale = p.bodyType === 'Forte' ? 1.15 : p.bodyType === 'Esbelto' ? 0.88 : 1;
  const heightScale = p.bodyType === 'Infantil' ? 0.82 : 1;
  root.scale.set(widthScale, heightScale, widthScale);

  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  // Quadril / pelve
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.28), pantsMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  // Tronco
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.66, 20), outfitMat);
  chest.position.y = 0.34;
  chest.scale.set(1.08, 1, 0.78);
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Detalhe frontal (gola/faixa)
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.34), accentMat);
  belt.position.y = 0.06;
  torso.add(belt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 18), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.66, 0.02);
  torso.add(collar);

  // Acessórios no tronco
  if (has('mochila')) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), accentMat);
    bag.position.set(0, 0.38, -0.24);
    bag.castShadow = true;
    torso.add(bag);
  }
  if (has('cachecol')) {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 10, 20), whiteMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.68, 0);
    scarf.castShadow = true;
    torso.add(scarf);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.05), whiteMat);
    tail.position.set(0.08, 0.52, 0.18);
    torso.add(tail);
  }
  if (has('capa')) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.96, 0.04), accentMat);
    cape.position.set(0, 0.16, -0.24);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    torso.add(cape);
  }

  // Pescoço e cabeça
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 14), skinMat);
  neck.position.y = 0.72;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 1.02;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 24), skinMat);
  skull.scale.set(
    p.faceShape === 'quadrado' ? 1.02 : p.faceShape === 'redondo' ? 1.05 : 0.96,
    p.faceShape === 'redondo' ? 0.96 : 1.08,
    0.96
  );
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  // Orelhas e nariz
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), skinMat);
    ear.position.set(s * 0.26, 0, 0);
    head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), skinMat);
  nose.position.set(0, -0.02, 0.255);
  head.add(nose);

  // Olhos + pupilas
  const eyeGroups = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.095, 0.045, 0.22);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 14), whiteMat);
    sclera.scale.set(1, 1.05, 0.6);
    eg.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), eyeMat);
    pupil.position.set(0, 0, 0.026);
    eg.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), whiteMat);
    glint.position.set(0.01, 0.012, 0.048);
    eg.add(glint);
    head.add(eg);
    eyeGroups.push(eg);
  }

  // Sobrancelhas
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.025), hairMat);
  browL.position.set(-0.095, 0.125, 0.235);
  head.add(browL);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.025), hairMat);
  browR.position.set(0.095, 0.125, 0.235);
  head.add(browR);

  // Boca 3D articulada (escala dinâmica por visema / expressão)
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), mouthMat);
  mouth.position.set(0, -0.105, 0.228);
  mouth.scale.set(1.3, 0.22, 0.4);
  head.add(mouth);

  // Cabelos 3D
  if (p.hairStyle !== 'careca') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.282, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.44), hairMat);
    cap.position.y = 0.075;
    cap.castShadow = true;
    head.add(cap);

    if (p.hairStyle === 'cacheado') {
      const curls = [
        [-0.18, 0.25, 0.02], [0, 0.30, 0.01], [0.18, 0.25, 0.02],
        [-0.23, 0.16, -0.04], [0.23, 0.16, -0.04], [-0.12, 0.27, -0.14], [0.12, 0.27, -0.14]
      ];
      for (const [cx, cy, cz] of curls) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), hairMat);
        c.position.set(cx, cy, cz);
        c.castShadow = true;
        head.add(c);
      }
    } else if (p.hairStyle === 'rabo_cavalo') {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 14), accentMat);
      tie.position.set(0.16, 0.12, -0.2);
      head.add(tie);
      const pony = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.46, 14), hairMat);
      pony.position.set(0.22, -0.08, -0.26);
      pony.rotation.set(0.35, 0, -0.28);
      pony.castShadow = true;
      head.add(pony);
    } else if (p.hairStyle === 'longo') {
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.18), hairMat);
      back.position.set(0, -0.1, -0.18);
      back.castShadow = true;
      head.add(back);
    } else if (p.hairStyle === 'moicano') {
      const spike = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.36), hairMat);
      spike.position.set(0, 0.3, 0);
      head.add(spike);
    }
  }

  // Acessórios de cabeça
  if (has('oculos')) {
    for (const s of [-1, 1]) {
      const frameRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 18), darkMat);
      frameRing.position.set(s * 0.095, 0.045, 0.265);
      head.add(frameRing);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.014), darkMat);
    bridge.position.set(0, 0.048, 0.268);
    head.add(bridge);
  }
  if (has('fone')) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.022, 10, 24, Math.PI), darkMat);
    band.position.y = 0.04;
    head.add(band);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), whiteMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.29, 0.01, 0);
      head.add(cup);
    }
  }
  if (has('bone') || has('chapeu')) {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.14, 20), darkMat);
    hat.position.y = 0.25;
    head.add(hat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.26), darkMat);
    visor.position.set(0, 0.19, 0.22);
    head.add(visor);
  }
  if (has('coroa')) {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.14, 6), whiteMat);
    crown.position.y = 0.3;
    head.add(crown);
  }

  // Braços articulados em 2 segmentos
  function criarBraco(lado) {
    const shoulder = new THREE.Group();
    shoulder.position.set(lado * 0.32, 0.62, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.32, 12), outfitMat);
    upper.position.y = -0.16;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.28, 12), skinMat);
    fore.position.y = -0.14;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), skinMat);
    hand.position.y = -0.3;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  }

  // Pernas articuladas em 2 segmentos
  function criarPerna(lado) {
    const hip = new THREE.Group();
    hip.position.set(lado * 0.125, -0.06, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.44, 14), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.4, 14), pantsMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.26), shoeMat);
    shoe.position.set(0, -0.41, 0.05);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  }

  const leftArm = criarBraco(-1);
  const rightArm = criarBraco(1);
  const leftLeg = criarPerna(-1);
  const rightLeg = criarPerna(1);

  return {
    root, hips, torso, head, eyeGroups, browL, browR, mouth,
    leftArm, rightArm, leftLeg, rightLeg
  };
}

function adicionarCenario3D(scene, props = [], frame = 0, fps = 30) {
  const t = frame / Math.max(1, fps);
  const set = new Set(props);

  // Chão de estúdio P&B que recebe sombras reais
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    criarMaterial('#1b1b22', 0.72, 0.22)
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Grade arquitetônica discreta no chão
  const grid = new THREE.GridHelper(32, 32, 0x4e4e5a, 0x2a2a33);
  grid.position.y = 0.005;
  scene.add(grid);

  if (set.has('predio')) {
    const pos = [[-4.8, 2.2, -5.2, 1.4, 4.4], [-3.2, 1.6, -5.8, 1.2, 3.2], [3.5, 2.5, -5.6, 1.6, 5.0], [5.2, 1.8, -5.0, 1.3, 3.6]];
    for (const [x, y, z, w, h] of pos) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), criarMaterial('#25252e', 0.82, 0.12));
      b.position.set(x, y, z);
      b.castShadow = true;
      b.receiveShadow = true;
      scene.add(b);
    }
  }

  if (set.has('montanhas')) {
    const peaks = [[-4.5, -7, 3.2, 5.2], [-1.2, -8, 3.6, 4.4], [3.8, -7.2, 3.5, 5.6]];
    for (const [x, z, r, h] of peaks) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), criarMaterial('#23232c', 0.88, 0.06));
      cone.position.set(x, h / 2 - 0.1, z);
      scene.add(cone);
    }
  }

  if (set.has('lua')) {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 28, 28),
      criarMaterial('#f4f4f6', 0.4, 0.0, { emissive: '#e4e4ec', emissiveIntensity: 0.55 })
    );
    moon.position.set(3.8, 4.2, -7.5);
    scene.add(moon);
  }

  if (set.has('portal')) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.075, 16, 48),
      criarMaterial('#ffffff', 0.2, 0.5, { emissive: '#ffffff', emissiveIntensity: 0.85 })
    );
    ring.position.set(0, 1.5, -2.1);
    ring.rotation.z = t * 1.4;
    ring.rotation.y = Math.sin(t * 0.8) * 0.25;
    scene.add(ring);
  }

  if (set.has('mesa') || set.has('computador')) {
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.9), criarMaterial('#34343e', 0.55, 0.2));
    table.position.set(2.4, 0.78, -0.4);
    table.castShadow = true;
    table.receiveShadow = true;
    scene.add(table);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.65), criarMaterial('#1f1f26', 0.6, 0.2));
    leg.position.set(2.4, 0.39, -0.4);
    scene.add(leg);
    if (set.has('computador')) {
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.52, 0.06),
        criarMaterial('#e4e4e7', 0.25, 0.2, { emissive: '#a1a1aa', emissiveIntensity: 0.35 })
      );
      monitor.position.set(2.4, 1.15, -0.5);
      scene.add(monitor);
    }
  }

  if (set.has('foguete')) {
    const rocket = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.4, 16), criarMaterial('#e4e4e7', 0.35, 0.4));
    rocket.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 16), criarMaterial('#ffffff', 0.3, 0.3));
    nose.position.y = 0.97;
    rocket.add(nose);
    rocket.position.set(3.5, 1.1 + Math.sin(t * 2.4) * 0.14, -2.5);
    rocket.castShadow = true;
    scene.add(rocket);
  }
}

function aplicarAnimacao3D(rig, { action, expression, frame, fps, index, talking, dialogue }) {
  const t = frame / Math.max(1, fps);
  const phase = t * Math.PI * 2;
  const off = index * 1.15;

  // Reset suave
  rig.hips.position.y = 0.96 + Math.sin(phase * 0.5 + off) * 0.015;
  rig.torso.rotation.set(0, 0, Math.sin(phase * 0.35 + off) * 0.02);
  rig.head.rotation.set(0, Math.sin(phase * 0.3 + off) * 0.06, 0);
  rig.leftArm.shoulder.rotation.set(0, 0, -0.14);
  rig.leftArm.elbow.rotation.set(-0.18, 0, 0);
  rig.rightArm.shoulder.rotation.set(0, 0, 0.14);
  rig.rightArm.elbow.rotation.set(-0.18, 0, 0);
  rig.leftLeg.hip.rotation.set(0, 0, 0);
  rig.leftLeg.knee.rotation.set(0, 0, 0);
  rig.rightLeg.hip.rotation.set(0, 0, 0);
  rig.rightLeg.knee.rotation.set(0, 0, 0);

  if (action === 'andar' || action === 'correr') {
    const pose = calcularPoseCorporal({ action, frame, fps, index });
    const elbowBend = action === 'correr' ? -1.15 : -0.35;
    rig.hips.position.y = 0.96 + pose.hipBob;
    rig.torso.rotation.x = pose.torsoLean;
    rig.leftLeg.hip.rotation.x = pose.legLeft;
    rig.leftLeg.knee.rotation.x = pose.kneeLeft;
    rig.rightLeg.hip.rotation.x = pose.legRight;
    rig.rightLeg.knee.rotation.x = pose.kneeRight;
    rig.leftArm.shoulder.rotation.x = pose.armLeft;
    rig.leftArm.elbow.rotation.x = elbowBend;
    rig.rightArm.shoulder.rotation.x = pose.armRight;
    rig.rightArm.elbow.rotation.x = elbowBend;
  } else if (action === 'acenar') {
    rig.rightArm.shoulder.rotation.set(-0.2, 0, 2.35 + Math.sin(phase * 2.4) * 0.22);
    rig.rightArm.elbow.rotation.set(-0.4, 0, Math.sin(phase * 2.4 + 0.5) * 0.35);
  } else if (action === 'apontar') {
    rig.rightArm.shoulder.rotation.set(-1.35, 0, 0.2);
    rig.rightArm.elbow.rotation.set(-0.12, 0, 0);
  } else if (action === 'comemorar') {
    const hop = Math.abs(Math.sin(phase * 2.2 + off));
    rig.hips.position.y = 0.96 + hop * 0.24;
    rig.leftArm.shoulder.rotation.set(0, 0, -2.55);
    rig.rightArm.shoulder.rotation.set(0, 0, 2.55);
  } else if (action === 'conversar' || talking) {
    const g1 = Math.sin(phase * 1.5 + off);
    const g2 = Math.cos(phase * 1.2 + off);
    rig.leftArm.shoulder.rotation.set(-0.55 + g1 * 0.22, 0, -0.28);
    rig.leftArm.elbow.rotation.set(-0.85 + g2 * 0.25, 0, 0);
    rig.rightArm.shoulder.rotation.set(-0.62 - g2 * 0.22, 0, 0.28);
    rig.rightArm.elbow.rotation.set(-0.9 + g1 * 0.25, 0, 0);
    rig.head.rotation.y += g2 * 0.12;
  }

  // Piscada
  const blinking = ((frame + index * 29) % Math.max(45, Math.round(fps * 3.2))) < 3;
  for (const eg of rig.eyeGroups) {
    eg.scale.y = blinking ? 0.12 : 1;
  }

  // Sobrancelhas emocionais
  const browY = expression === 'Surpreso' || expression === 'Assustado' ? 0.15 : expression === 'Bravo' ? 0.11 : 0.125;
  rig.browL.position.y = browY;
  rig.browR.position.y = browY;
  const tilt = expression === 'Bravo' ? -0.25 : expression === 'Triste' ? 0.2 : 0;
  rig.browL.rotation.z = tilt;
  rig.browR.rotation.z = -tilt;

  // Lip-sync determinístico EXCLUSIVO do orador (sem fala, boca fechada!)
  const visema = calcularVisemaFala(dialogue, frame, fps, talking);
  if (talking && visema !== 'fechada') {
    if (visema === 'aberta') rig.mouth.scale.set(1.25, 1.05, 0.55);
    else if (visema === 'redonda') rig.mouth.scale.set(0.85, 0.95, 0.55);
    else if (visema === 'sorriso') rig.mouth.scale.set(1.45, 0.55, 0.5);
    else rig.mouth.scale.set(1.1, 0.65, 0.5);
  } else {
    rig.mouth.scale.set(expression === 'Surpreso' ? 0.9 : 1.25, 0.16, 0.4);
  }
}

/**
 * Palco 3D REAL (Three.js / WebGL) renderizado quadro a quadro dentro do MP4 Remotion.
 * Determinístico por `frame` (usa useLayoutEffect + gl.finish para captura síncrona no Chromium).
 */

// Etapa 3: Animal 3D procedural animado (cao/gato/cavalo/passaro)
function adicionarAnimal3D(scene, especie, frame, fps) {
  if (!especie) return;
  const ciclo = calcularCicloAnimal({ especie, frame, fps });
  const root = new THREE.Group();
  root.position.set(2.15, 0, 0.35);
  root.rotation.y = -0.35;

  const furColor = especie === 'gato' ? '#7a7d87' : especie === 'cavalo' ? '#5c3c24' : especie === 'passaro' ? '#2c78b8' : '#a87643';
  const bodyMat = criarMaterial(furColor, 0.72, 0.04);

  if (especie === 'passaro') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), bodyMat);
    body.position.y = 2.1 + ciclo.alturaVoo;
    const wingGeo = new THREE.BoxGeometry(0.38, 0.03, 0.16);
    const wingL = new THREE.Mesh(wingGeo, bodyMat);
    wingL.position.set(-0.22, body.position.y, 0);
    wingL.rotation.z = ciclo.asaEsq;
    const wingR = new THREE.Mesh(wingGeo, bodyMat);
    wingR.position.set(0.22, body.position.y, 0);
    wingR.rotation.z = ciclo.asaDir;
    root.add(body, wingL, wingR);
    scene.add(root);
    return;
  }

  const scale = especie === 'cavalo' ? 1.35 : especie === 'gato' ? 0.78 : 1.0;
  root.scale.setScalar(scale);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.76), bodyMat);
  body.position.y = 0.52;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.3), bodyMat);
  head.position.set(0, 0.68, 0.44);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.38, 8), bodyMat);
  tail.position.set(0, 0.66, -0.46);
  tail.rotation.x = -0.6 + ciclo.cauda * 0.45;
  tail.rotation.z = ciclo.cauda * 0.6;
  root.add(body, head, tail);

  const legGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.38, 8);
  const legs = [
    [-0.12, 0.22, 0.26, ciclo.pataDiantEsq],
    [0.12, 0.22, 0.26, ciclo.pataDiantDir],
    [-0.12, 0.22, -0.26, ciclo.pataTrasEsq],
    [0.12, 0.22, -0.26, ciclo.pataTrasDir]
  ];
  for (const [lx, ly, lz, rot] of legs) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(lx, ly, lz);
    leg.rotation.x = rot;
    root.add(leg);
  }
  scene.add(root);
}

// Etapa 3: Veículo 3D procedural com rodas girando e suspensão ativa
function adicionarVeiculo3D(scene, tipo, frame, fps) {
  if (!tipo) return;
  const mov = calcularMovimentoVeiculo({ tipo, frame, fps, velocidadeMs: 4 });
  const root = new THREE.Group();
  const loopX = -3.8 + (mov.distanciaM % 7.6);
  root.position.set(loopX, mov.suspensaoY, -2.1);

  const chassisMat = criarMaterial('#2b5c8f', 0.35, 0.55);
  const tireMat = criarMaterial('#151518', 0.85, 0.1);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 0.88), chassisMat);
  body.position.y = 0.5;
  body.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.8), criarMaterial('#1d2838', 0.2, 0.6));
  cabin.position.set(-0.1, 0.92, 0);
  root.add(body, cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14);
  wheelGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [[-0.56, 0.45], [0.56, 0.45], [-0.56, -0.45], [0.56, -0.45]]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.24, wz);
    w.rotation.z = -mov.rotacaoRodaRad;
    root.add(w);
  }
  scene.add(root);
}

// Etapa 3: Clima dinâmico determinístico (chuva ou neve)
function adicionarClima3D(scene, clima, frame, fps) {
  if (clima !== 'chuva' && clima !== 'neve') return;
  const t = frame / Math.max(1, fps);
  const isRain = clima === 'chuva';
  const count = isRain ? 48 : 32;
  const geo = isRain
    ? new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4)
    : new THREE.SphereGeometry(0.032, 6, 6);
  const mat = criarMaterial(isRain ? '#a8d0ff' : '#f4f7ff', 0.3, 0.1, {
    transparent: true,
    opacity: isRain ? 0.55 : 0.78
  });

  for (let i = 0; i < count; i++) {
    const seedX = ((i * 73) % 100) / 100;
    const seedZ = ((i * 41) % 100) / 100;
    const seedY = ((i * 29) % 100) / 100;
    const speed = isRain ? 7.5 : 1.3;
    const y = 5.5 - (((t * speed + seedY * 6) % 5.5));
    const drop = new THREE.Mesh(geo, mat);
    drop.position.set(-4.5 + seedX * 9, Math.max(0.05, y), -3.5 + seedZ * 7);
    scene.add(drop);
  }
}


// Etapa 5: Multidão 3D procedural leve sem sobreposição espacial
function adicionarMultidao3D(scene, quantidade, frame, fps) {
  const qtd = Math.max(0, Math.min(20, Math.floor(Number(quantidade) || 0)));
  if (!qtd) return;
  const agentes = gerarDistribuicaoMultidao({
    quantidade: qtd,
    larguraM: 10,
    profundidadeM: 4,
    espacamentoMinM: 1.35
  });
  const t = frame / Math.max(1, fps);
  const paleta = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
  const skinMat = criarMaterial('#d8a882', 0.65, 0.04);

  agentes.forEach((ag, i) => {
    const group = new THREE.Group();
    const bob = Math.abs(Math.sin(t * 4.2 * ag.velocidade + ag.faseOffset)) * 0.05;
    group.position.set(ag.x, bob, ag.z - 2.6);
    const bodyMat = criarMaterial(paleta[i % paleta.length], 0.7, 0.05);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.9, 8), bodyMat);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skinMat);
    head.position.y = 1.34;
    group.add(body, head);
    scene.add(group);
  });
}

export default function Scene3DStage({
  characters = [],
  frame = 0,
  fps = 30,
  framesPerScene = 150,
  action = 'parado',
  expression = 'Feliz',
  oradorId = null,
  dialogue = '',
  cameraTipo = 'tres_quartos',
  props = [],
  animal = '',
  veiculo = '',
  clima = '',
  multidao = 0,
  periodoDia = 'dia',
  width = 1920,
  height = 1080
}) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    rendererRef.current = renderer;

    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [width, height]);

  useLayoutEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0c12');
    scene.fog = new THREE.FogExp2('#0c0c12', 0.058);

    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 100);
    const p = Math.min(1, frame / Math.max(1, framesPerScene));

    if (cameraTipo === 'pan_direita') {
      camera.position.set(-1.1 + p * 2.2, 1.85, 5.2);
    } else if (cameraTipo === 'pan_esquerda') {
      camera.position.set(1.1 - p * 2.2, 1.85, 5.2);
    } else if (cameraTipo === 'drama_push') {
      camera.position.set(0.35, 1.75, 5.4 - p * 1.65);
    } else if (cameraTipo === 'zoom_out') {
      camera.position.set(0, 1.9, 4.1 + p * 1.7);
    } else if (cameraTipo === 'tracking') {
      camera.position.set(-0.9 + p * 1.8, 1.7, 4.9);
    } else {
      camera.position.set(0.6, 1.8, 5.0 - p * 0.65);
    }
    camera.lookAt(0, 1.18, 0);

    // Etapa 6: Iluminação cinematográfica adaptativa (dia / entardecer / noite)
    const luzDia = periodoDia === 'noite'
      ? { hemiSky: '#3b4a7a', hemiGround: '#0c0d14', hemiInt: 0.42, keyColor: '#9ab4ff', keyInt: 1.35 }
      : periodoDia === 'entardecer'
        ? { hemiSky: '#f4a261', hemiGround: '#2b1e24', hemiInt: 0.72, keyColor: '#ffd29d', keyInt: 2.25 }
        : { hemiSky: '#e4e4ec', hemiGround: '#22222c', hemiInt: 0.9, keyColor: '#ffffff', keyInt: 2.8 };
    const hemi = new THREE.HemisphereLight(luzDia.hemiSky, luzDia.hemiGround, luzDia.hemiInt);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(luzDia.keyColor, luzDia.keyInt);
    key.position.set(3.2, 6.2, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 22;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#e4e4f0', 1.75);
    rim.position.set(-3.5, 4.2, -4.5);
    scene.add(rim);

    // Cenário e props 3D
    adicionarCenario3D(scene, props, frame, fps);
    adicionarAnimal3D(scene, animal, frame, fps);
    adicionarVeiculo3D(scene, veiculo, frame, fps);
    adicionarClima3D(scene, clima, frame, fps);
    adicionarMultidao3D(scene, multidao, frame, fps);

    // Personagens 3D reais articulados
    const count = Math.max(1, characters.length);
    const spacing = width < height ? 1.25 : 1.75;
    const walkShift = action === 'correr'
      ? -0.9 + p * 1.8
      : action === 'andar'
        ? -0.55 + p * 1.1
        : 0;

    characters.forEach((char, idx) => {
      const rig = criarPersonagem3D(char);
      const baseX = (idx - (count - 1) / 2) * spacing;
      rig.root.position.set(baseX + walkShift, 0, 0);
      rig.root.rotation.y = count > 1 ? (idx < count / 2 ? 0.28 : -0.28) : 0.12;
      if (action === 'andar' || action === 'correr') {
        rig.root.rotation.y = 1.15;
      }

      const ehOrador = Boolean(dialogue) && String(char.id) === String(oradorId);
      aplicarAnimacao3D(rig, {
        action: ehOrador && action === 'parado' ? 'conversar' : action,
        expression,
        frame,
        fps,
        index: idx,
        talking: ehOrador,
        dialogue: ehOrador ? dialogue : ''
      });
      scene.add(rig.root);
    });

    renderer.render(scene, camera);
    const gl = renderer.getContext?.();
    if (gl && typeof gl.finish === 'function') gl.finish();

    // Limpeza determinística de geometrias/materiais deste frame
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }, [characters, frame, fps, framesPerScene, action, expression, oradorId, dialogue, cameraTipo, props, animal, veiculo, clima, multidao, periodoDia, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}
