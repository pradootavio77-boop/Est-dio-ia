import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CORES_CABELO, CORES_ROUPA } from './characterSchema.js';

export default function Character3DPreview({ character }) {
  const containerRef = useRef(null);
  const poseRef = useRef('parado');
  const [pose, setPose] = useState('parado');
  const [erroWebGL, setErroWebGL] = useState('');

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    let frameId;
    let disponivel = true;

    try {
      const largura = Math.max(240, container.clientWidth || 320);
      const altura = 360;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0f172a');

      const camera = new THREE.PerspectiveCamera(36, largura / altura, 0.1, 100);
      camera.position.set(0, 1.55, 4.4);
      camera.lookAt(0, 1.25, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setSize(largura, altura);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Iluminação de estúdio
      const hemi = new THREE.HemisphereLight('#ffffff', '#334155', 1.2);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#ffffff', 1.8);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#8b5cf6', 1.0);
      rimLight.position.set(-3, 3, -3);
      scene.add(rimLight);

      // Chão circular
      const floorGeo = new THREE.CircleGeometry(1.5, 48);
      const floorMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.7,
        metalness: 0.1
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      // Cores vindas da ficha de identidade
      const skinColor = character?.skin || '#c68658';
      const eyeColor = character?.eyes || '#3985db';
      const hairColor = CORES_CABELO[character?.hair] || CORES_CABELO.Castanho;
      const outfitColor = CORES_ROUPA[character?.outfit] || CORES_ROUPA.Casual;
      const accentColor = character?.accentColor || '#7357ed';

      const isSlim = character?.bodyType === 'Esbelto';
      const isStrong = character?.bodyType === 'Forte';
      const torsoScaleX = isStrong ? 1.22 : isSlim ? 0.86 : 1.0;

      const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
      const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.45 });
      const clothMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.65 });
      const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.75 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.15 });
      const scleraMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2 });

      const root = new THREE.Group();
      scene.add(root);

      // Pernas
      const legGeo = new THREE.CapsuleGeometry(0.11, 0.55, 8, 16);
      const shoeGeo = new THREE.BoxGeometry(0.2, 0.12, 0.34);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.17, 0.82, 0);
      const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
      leftLegMesh.position.y = -0.35;
      const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
      leftShoe.position.set(0, -0.74, 0.06);
      leftLeg.add(leftLegMesh, leftShoe);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.17, 0.82, 0);
      const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
      rightLegMesh.position.y = -0.35;
      const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
      rightShoe.position.set(0, -0.74, 0.06);
      rightLeg.add(rightLegMesh, rightShoe);

      root.add(leftLeg, rightLeg);

      // Tronco
      const torsoGeo = new THREE.CapsuleGeometry(0.28, 0.52, 10, 20);
      const torso = new THREE.Mesh(torsoGeo, clothMat);
      torso.position.y = 1.28;
      torso.scale.set(torsoScaleX, 1, 0.82);
      root.add(torso);

      // Detalhe de paleta (cinto / gola)
      const beltGeo = new THREE.TorusGeometry(0.26 * torsoScaleX, 0.035, 10, 28);
      const belt = new THREE.Mesh(beltGeo, accentMat);
      belt.rotation.x = Math.PI / 2;
      belt.scale.set(1, 0.82, 1);
      belt.position.y = 0.96;
      root.add(belt);

      // Braços
      const armGeo = new THREE.CapsuleGeometry(0.085, 0.48, 8, 16);
      const handGeo = new THREE.SphereGeometry(0.09, 14, 14);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.36 * torsoScaleX, 1.54, 0);
      const leftArmMesh = new THREE.Mesh(armGeo, clothMat);
      leftArmMesh.position.y = -0.3;
      const leftHand = new THREE.Mesh(handGeo, skinMat);
      leftHand.position.y = -0.6;
      leftArm.add(leftArmMesh, leftHand);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.36 * torsoScaleX, 1.54, 0);
      const rightArmMesh = new THREE.Mesh(armGeo, clothMat);
      rightArmMesh.position.y = -0.3;
      const rightHand = new THREE.Mesh(handGeo, skinMat);
      rightHand.position.y = -0.6;
      rightArm.add(rightArmMesh, rightHand);

      root.add(leftArm, rightArm);

      // Pescoço e cabeça
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 16), skinMat);
      neck.position.y = 1.72;
      root.add(neck);

      const head = new THREE.Group();
      head.position.y = 2.02;

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), skinMat);
      skull.scale.set(0.95, 1.05, 0.95);
      head.add(skull);

      // Cabelo base
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hair.position.y = 0.04;
      hair.scale.set(0.98, 1.02, 0.98);
      head.add(hair);

      // Olhos
      const eyeWhiteGeo = new THREE.SphereGeometry(0.052, 16, 16);
      const irisGeo = new THREE.SphereGeometry(0.032, 14, 14);

      const eyeL = new THREE.Mesh(eyeWhiteGeo, scleraMat);
      eyeL.position.set(-0.095, 0.02, 0.235);
      const irisL = new THREE.Mesh(irisGeo, eyeMat);
      irisL.position.set(-0.095, 0.02, 0.268);

      const eyeR = new THREE.Mesh(eyeWhiteGeo, scleraMat);
      eyeR.position.set(0.095, 0.02, 0.235);
      const irisR = new THREE.Mesh(irisGeo, eyeMat);
      irisR.position.set(0.095, 0.02, 0.268);

      head.add(eyeL, irisL, eyeR, irisR);
      root.add(head);

      // Rotação manual por mouse ou toque
      let arrastando = false;
      let ultimoX = 0;
      let rotacaoAlvo = 0.2;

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

        if (!arrastando && atualPose === 'parado') {
          rotacaoAlvo += 0.003;
        }
        root.rotation.y += (rotacaoAlvo - root.rotation.y) * 0.1;

        if (atualPose === 'andar') {
          const swing = Math.sin(t * 5) * 0.45;
          leftLeg.rotation.x = swing;
          rightLeg.rotation.x = -swing;
          leftArm.rotation.x = -swing * 0.7;
          rightArm.rotation.x = swing * 0.7;
          rightArm.rotation.z = 0;
          root.position.y = Math.abs(Math.sin(t * 5)) * 0.05;
        } else if (atualPose === 'acenar') {
          leftLeg.rotation.x = 0;
          rightLeg.rotation.x = 0;
          leftArm.rotation.x = 0;
          leftArm.rotation.z = 0.08;
          rightArm.rotation.x = 0;
          rightArm.rotation.z = 2.4 + Math.sin(t * 7) * 0.25;
          root.position.y = Math.sin(t * 2) * 0.025;
        } else {
          leftLeg.rotation.x = 0;
          rightLeg.rotation.x = 0;
          leftArm.rotation.x = 0;
          rightArm.rotation.x = 0;
          leftArm.rotation.z = 0.08 + Math.sin(t * 2) * 0.03;
          rightArm.rotation.z = -0.08 - Math.sin(t * 2) * 0.03;
          root.position.y = Math.sin(t * 2) * 0.02;
        }

        head.rotation.y = Math.sin(t * 1.4) * 0.08;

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
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose?.());
          } else {
            obj.material?.dispose?.();
          }
        });
        renderer.dispose();
      };
    } catch (erro) {
      setErroWebGL(erro.message || 'WebGL indisponível neste dispositivo.');
      return undefined;
    }
  }, [
    character?.skin,
    character?.eyes,
    character?.hair,
    character?.outfit,
    character?.accentColor,
    character?.bodyType
  ]);

  if (erroWebGL) {
    return (
      <div style={{
        padding: 20,
        borderRadius: 12,
        background: '#1e293b',
        color: '#f5d58a',
        fontSize: 13
      }}>
        Prévia 3D indisponível neste navegador: {erroWebGL}
      </div>
    );
  }

  return (
    <div style={{ marginTop: 12 }}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: 360,
          borderRadius: 14,
          overflow: 'hidden',
          border: '1px solid #465477',
          background: '#0f172a'
        }}
      />

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
        {[
          ['parado', 'Parado'],
          ['acenar', 'Acenar'],
          ['andar', 'Andar']
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPose(id)}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #465477',
              background: pose === id ? '#7357ed' : '#26375c',
              color: 'white',
              fontSize: 13,
              cursor: 'pointer'
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <p style={{ color: '#9aa8c7', fontSize: 12, lineHeight: 1.5, marginTop: 8 }}>
        Arraste para girar o modelo. Esta é uma prévia 3D básica em tempo real (Three.js)
        para validar proporções e paleta — não substitui um modelo 3D escultural gerado por IA.
      </p>
    </div>
  );
}
