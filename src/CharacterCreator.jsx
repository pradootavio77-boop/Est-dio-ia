import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { lerRespostaJson, mensagemDeErro } from './apiUtils.js';
import Character2DRig from './Character2DRig.jsx';
import Character3DPreview from './Character3DPreview.jsx';
import {
  CORES_CABELO,
  CORES_ROUPA,
  ESTILOS_CABELO,
  FORMATOS_ROSTO,
  ESTILOS_OLHO,
  ACESSORIOS_DISPONIVEIS,
  ACOES_ANIMACAO,
  EXPRESSOES_DISPONIVEIS,
  normalizarPersonagem,
  montarPaleta,
  montarPromptConsistencia,
  criarSnapshotVersao
} from './characterSchema.js';
import { PERSONAGENS_PRESETS, buscarPersonagensCatalogo, criarPersonagemDePreset } from './modules/characters/presets.js';
import { construirPromptPersonagem } from './modules/visuals/promptBuilder.js';
import { validarReferenciaVisual } from './modules/visuals/referenceValidator.js';

const API_URL = (
  (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : '')
);

const estilos = ['2D', '3D', 'Anime', 'Cartoon'];
const cabelos = ['Preto', 'Castanho', 'Loiro', 'Ruivo', 'Colorido', 'Grisalho', 'Branco'];
const portes = ['Esbelto', 'Médio', 'Forte', 'Infantil'];
const roupas = ['Casual', 'Social', 'Esportivo', 'Fantasia', 'Futurista'];

function comprimirImagem(dataUrl, larguraMaxima = 768) {
  return new Promise((resolve, reject) => {
    const imagem = new Image();
    imagem.onload = () => {
      const proporcao = Math.min(1, larguraMaxima / imagem.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(imagem.width * proporcao));
      canvas.height = Math.max(1, Math.round(imagem.height * proporcao));
      const contexto = canvas.getContext('2d');
      if (!contexto) {
        reject(new Error('Não foi possível preparar a imagem.'));
        return;
      }
      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/webp', 0.8));
    };
    imagem.onerror = () => reject(new Error('Não foi possível abrir a imagem.'));
    imagem.src = dataUrl;
  });
}

function dataUrlParaReferencia(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export default function CharacterCreator({ onSave, initialCharacter = null }) {
  const [personagem, setPersonagem] = useState(() => normalizarPersonagem(initialCharacter));
  const [modoPrevia, setModoPrevia] = useState(() => {
    if (initialCharacter?.renderMode) return initialCharacter.renderMode;
    if (initialCharacter?.image) return 'imagem';
    return initialCharacter?.style === '3D' ? '3d' : '2d';
  });

  const [acaoTeste, setAcaoTeste] = useState('parado');
  const [falaTeste, setFalaTeste] = useState(false);
  const [framePreview, setFramePreview] = useState(0);

  const [referencia, setReferencia] = useState(null);
  const [referenciaPreview, setReferenciaPreview] = useState('');
  const [instrucaoModificacao, setInstrucaoModificacao] = useState('');
  const [gerando, setGerando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState(false);
  const [buscaPreset, setBuscaPreset] = useState('');
  const [categoriaPreset, setCategoriaPreset] = useState('');
  const [imagemAprovada, setImagemAprovada] = useState(Boolean(initialCharacter?.image));

  // Animação real do Rig 2D na prévia
  useEffect(() => {
    if (modoPrevia !== '2d') return undefined;
    let rafId;
    const inicio = performance.now();
    const tick = agora => {
      const f = Math.floor(((agora - inicio) / 1000) * 30);
      setFramePreview(f);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [modoPrevia]);

  const atualizar = (campo, valor) => {
    setPersonagem(atual => {
      const proximo = { ...atual, [campo]: valor };
      if (campo === 'hair' && CORES_CABELO[valor]) proximo.hairColor = CORES_CABELO[valor];
      if (campo === 'outfit' && CORES_ROUPA[valor]) proximo.outfitColor = CORES_ROUPA[valor];
      return { ...proximo, palette: montarPaleta(proximo) };
    });
  };

  const alternarAcessorio = id => {
    setPersonagem(atual => {
      const lista = Array.isArray(atual.accessoriesList) ? atual.accessoriesList : [];
      const nova = lista.includes(id) ? lista.filter(x => x !== id) : [...lista, id];
      return { ...atual, accessoriesList: nova };
    });
  };

  const carregarImagemPropria = async event => {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;
    event.target.value = '';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      setErro(true);
      setMensagem('Escolha uma imagem JPG, PNG ou WEBP.');
      return;
    }
    if (arquivo.size > 4 * 1024 * 1024) {
      setErro(true);
      setMensagem('A imagem deve ter no máximo 4 MB.');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = async () => {
      try {
        const comprimida = await comprimirImagem(String(leitor.result || ''));
        setPersonagem(atual => {
          const snapshot = atual.image ? [criarSnapshotVersao(atual, 'Antes de enviar imagem')] : [];
          return {
            ...atual,
            image: comprimida,
            versions: [...snapshot, ...(atual.versions || [])].slice(0, 8)
          };
        });
        setImagemAprovada(true);
        setModoPrevia('imagem');
        setErro(false);
        setMensagem('Imagem carregada e pronta para salvar! (Para animação articular real no vídeo, escolha o modo 2D Articulado.)');
      } catch (e) {
        setErro(true);
        setMensagem(e.message || 'Erro ao preparar a imagem.');
      }
    };
    leitor.readAsDataURL(arquivo);
  };

  const lerFotoReferencia = event => {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      setErro(true);
      setMensagem('Escolha uma imagem JPG, PNG ou WEBP.');
      event.target.value = '';
      return;
    }
    if (arquivo.size > 2 * 1024 * 1024) {
      setErro(true);
      setMensagem('A foto de referência deve ter no máximo 2 MB.');
      event.target.value = '';
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      const dataUrl = String(leitor.result || '');
      const validacao = validarReferenciaVisual({ dataUrl, tipo: 'personagem', rotulo: personagem.name || 'Referência' }, { maxBytes: 2 * 1024 * 1024 });
      if (!validacao.valida) {
        setErro(true);
        setMensagem(validacao.erros[0] || 'Foto de referência inválida.');
        return;
      }
      const base64 = dataUrl.split(',')[1];
      if (!base64) return;
      setReferencia({ data: base64, mimeType: arquivo.type });
      setReferenciaPreview(dataUrl);
      setErro(false);
      setMensagem('Foto de referência anexada.');
    };
    leitor.readAsDataURL(arquivo);
  };

  const gerarImagem = async ({ usarImagemAtualComoReferencia = false } = {}) => {
    if (!personagem.name.trim()) {
      setErro(true);
      setMensagem('Digite um nome para o personagem.');
      return;
    }
    if (!personagem.description.trim() && !instrucaoModificacao.trim()) {
      setErro(true);
      setMensagem('Preencha a descrição do personagem antes de gerar com Gemini.');
      return;
    }
    if (!API_URL) {
      setErro(true);
      setMensagem('Endereço do servidor não configurado (VITE_VOICE_API_URL).');
      return;
    }
    if (usarImagemAtualComoReferencia && !instrucaoModificacao.trim()) {
      setErro(true);
      setMensagem('Descreva o que deseja modificar mantendo a identidade.');
      return;
    }

    const confirmado = window.confirm(
      'A geração de imagem usa sua própria conta Gemini e pode consumir limites ou gerar cobrança.\n\nDeseja continuar?'
    );
    if (!confirmado) return;

    setGerando(true);
    setErro(false);
    setMensagem('Preparando ficha de consistência...');

    try {
      const { data: sessaoData, error: erroSessao } = await supabase.auth.getSession();
      if (erroSessao) throw erroSessao;
      const token = sessaoData?.session?.access_token;
      if (!token) throw new Error('Sua sessão expirou. Entre novamente.');

      const referenciaFinal = usarImagemAtualComoReferencia
        ? dataUrlParaReferencia(personagem.image) || referencia
        : referencia;

      const descricaoCompleta = montarPromptConsistencia(
        personagem,
        usarImagemAtualComoReferencia ? instrucaoModificacao : ''
      );

      setMensagem('Gemini gerando imagem do personagem...');
      const resposta = await fetch(`${API_URL}/api/personagens/gerar-imagem`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          descricao: descricaoCompleta,
          imagemReferencia: referenciaFinal
        })
      });

      const dados = await lerRespostaJson(resposta);
      if (!resposta.ok || !dados.sucesso || !dados.imagem) {
        throw new Error(mensagemDeErro(dados, resposta.status));
      }

      const imagemFinal = await comprimirImagem(`data:${dados.mimeType || 'image/png'};base64,${dados.imagem}`);

      setPersonagem(atual => {
        const snapshot = atual.image
          ? [criarSnapshotVersao(atual, usarImagemAtualComoReferencia ? 'Antes de modificação IA' : 'Antes de nova imagem IA')]
          : [];
        return {
          ...atual,
          image: imagemFinal,
          referenceUsed: Boolean(referenciaFinal),
          revisionInstructions: usarImagemAtualComoReferencia ? instrucaoModificacao.trim() : atual.revisionInstructions,
          palette: montarPaleta(atual),
          versions: [...snapshot, ...(atual.versions || [])].slice(0, 8)
        };
      });

      setImagemAprovada(false);
      setModoPrevia('imagem');
      setMensagem('Imagem gerada! Confira e clique em "Aprovar imagem" para usar como referência.');
    } catch (e) {
      setErro(true);
      setMensagem(e.message || 'Não foi possível gerar a imagem.');
    } finally {
      setGerando(false);
    }
  };

  const restaurarVersao = versao => {
    if (!window.confirm('Restaurar os dados desta versão anterior?')) return;
    setPersonagem(atual => ({
      ...atual,
      style: versao.style || atual.style,
      renderMode: versao.renderMode || atual.renderMode,
      outfit: versao.outfit || atual.outfit,
      outfitColor: versao.outfitColor || atual.outfitColor,
      hairStyle: versao.hairStyle || atual.hairStyle,
      hairColor: versao.hairColor || atual.hairColor,
      accessoriesList: Array.isArray(versao.accessoriesList) ? versao.accessoriesList : atual.accessoriesList,
      expression: versao.expression || atual.expression,
      image: versao.image ?? atual.image,
      revisionInstructions: versao.revisionInstructions || ''
    }));
    setImagemAprovada(Boolean(versao.image));
    setErro(false);
    setMensagem('Versão restaurada. Clique em Salvar para confirmar.');
  };

  const duplicarPersonagem = () => {
    const baseNome = (personagem.name || 'Personagem').trim();
    const copia = {
      ...personagem,
      id: `char-${Date.now()}`,
      name: baseNome.endsWith('(cópia)') ? baseNome : `${baseNome} (cópia)`
    };
    setPersonagem(copia);
    setErro(false);
    setMensagem('Cópia criada! Clique em Salvar para adicionar à biblioteca.');
    onSave?.(copia);
  };

  const salvar = () => {
    if (!personagem.name.trim()) {
      setErro(true);
      setMensagem('Digite um nome para o personagem antes de salvar.');
      return;
    }

    const paleta = montarPaleta(personagem);
    const versaoAtual = initialCharacter ? [criarSnapshotVersao(initialCharacter, 'Versão anterior salva')] : [];

    const salvo = {
      ...personagem,
      name: personagem.name.trim(),
      id: personagem.id || (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString()),
      renderMode: modoPrevia,
      style: modoPrevia === '3d' ? '3D' : personagem.style,
      characterRenderMode: modoPrevia === '3d' ? 'rig_3d' : modoPrevia === '2d' ? 'rig_2d' : personagem.characterRenderMode,
      palette: paleta,
      identityPrompt: montarPromptConsistencia(personagem),
      versions: [...versaoAtual, ...(personagem.versions || [])].slice(0, 8),
      updatedAt: new Date().toISOString()
    };

    if (salvo.image && !imagemAprovada) {
      setImagemAprovada(true);
    }

    onSave?.(salvo);
  };

  const paletaAtual = montarPaleta(personagem);

  return (
    <div className="ms-section">
      <div className="ms-page-head">
        <div>
          <span className="ms-eyebrow">Estúdio de Personagens</span>
          <h2 className="ms-title">{initialCharacter ? `Editar: ${personagem.name}` : 'Novo personagem'}</h2>
          <p className="ms-subtitle">
            Crie personagens articulados em 2D e 3D em tempo real ou anexe/gere imagem de referência com IA.
          </p>
          {!initialCharacter && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              <input
                type="text"
                className="ms-input"
                placeholder="Buscar preset (ex.: médico, bebê, dragão)..."
                value={buscaPreset}
                onChange={e => setBuscaPreset(e.target.value)}
                style={{ flex: 1, minWidth: 160, fontSize: 12 }}
              />
              <select
                className="ms-select"
                value={categoriaPreset}
                onChange={e => setCategoriaPreset(e.target.value)}
                style={{ width: 130, fontSize: 12 }}
              >
                <option value="">Todos</option>
                <option value="studio">Estúdio</option>
                <option value="idade">Idades</option>
                <option value="profissao">Profissões</option>
                <option value="fantasia">Fantasia</option>
                <option value="criatura">Criaturas</option>
              </select>
            </div>
            {(buscaPreset || categoriaPreset) ? (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {buscarPersonagensCatalogo({ query: buscaPreset, categoria: categoriaPreset }).map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    className="ms-btn"
                    style={{ fontSize: 11, padding: '5px 8px' }}
                    onClick={() => {
                      const modoPreset = preset.characterRenderMode === 'rig_3d' ? '3d' : modoPrevia;
                      const novo = normalizarPersonagem({ ...personagem, ...preset, id: personagem.id });
                      setPersonagem({ ...novo, renderMode: modoPreset, style: modoPreset === '3d' ? '3D' : novo.style });
                      setModoPrevia(modoPreset);
                      setMensagem(`Preset "${preset.name}" carregado.`);
                      setErro(false);
                    }}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            ) : null}
            {PERSONAGENS_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  className="ms-btn-ghost"
                  onClick={() => {
                    const novo = normalizarPersonagem(criarPersonagemDePreset(preset.id));
                    const modoPreset = novo.characterRenderMode === 'rig_3d' ? '3d' : '2d';
                    setPersonagem(prev => ({ ...novo, id: prev.id, renderMode: modoPreset, style: modoPreset === '3d' ? '3D' : novo.style }));
                    setModoPrevia(modoPreset);
                    setMensagem(`Preset "${preset.name}" (${modoPreset === '3d' ? '3D' : '2D'}) carregado.`);
                    setErro(false);
                  }}
                >
                  ⚡ {preset.name} ({preset.characterRenderMode === 'rig_3d' ? '3D' : '2D'})
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {mensagem && (
        <div className={`ms-alert ${erro ? 'error' : 'ok'}`} style={{ marginBottom: 16 }}>
          {mensagem}
        </div>
      )}

      <div className="ms-grid-2">
        {/* === COLUNA ESQUERDA: PRÉVIA AO VIVO === */}
        <section className="ms-card ms-preview-sticky" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
            {[
              ['2d', '2D Articulado'],
              ['3d', '3D Articulado'],
              ['imagem', 'Imagem / Ref IA']
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`ms-pill ${modoPrevia === id ? 'active' : ''}`}
                onClick={() => setModoPrevia(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {modoPrevia === '2d' && (
            <div>
              <div style={{
                background: 'radial-gradient(circle at 50% 35%, #242424 0%, #090909 70%)',
                border: '1px solid #262626',
                borderRadius: 12,
                padding: '20px 10px 12px',
                minHeight: 380,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Character2DRig
                  character={personagem}
                  frame={framePreview}
                  fps={30}
                  action={acaoTeste}
                  talking={falaTeste}
                  dialogue={falaTeste ? 'Olá! Eu sou um personagem articulado do Motion Studio.' : ''}
                  height={330}
                />
              </div>

              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
                {ACOES_ANIMACAO.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className={`ms-pill ${acaoTeste === item.id ? 'active' : ''}`}
                    onClick={() => setAcaoTeste(item.id)}
                  >
                    {item.label.split(' ')[0]}
                  </button>
                ))}
                <button
                  type="button"
                  className={`ms-pill ${falaTeste ? 'active' : ''}`}
                  onClick={() => setFalaTeste(v => !v)}
                >
                  {falaTeste ? 'Lip-sync ON' : 'Testar fala'}
                </button>
              </div>
              <p className="ms-help" style={{ marginTop: 8 }}>
                Rig 2D real com ombros, cotovelos, quadris, joelhos, piscada, expressões e sincronização labial usada direto no vídeo 1080p.
              </p>
            </div>
          )}

          {modoPrevia === '3d' && (
            <Character3DPreview character={personagem} initialPose={acaoTeste} />
          )}

          {modoPrevia === 'imagem' && (
            <div>
              {personagem.image ? (
                <div>
                  <img
                    src={personagem.image}
                    alt={personagem.name}
                    style={{
                      display: 'block',
                      width: '100%',
                      maxHeight: 380,
                      objectFit: 'contain',
                      borderRadius: 12,
                      background: '#090909',
                      border: '1px solid #262626'
                    }}
                  />
                  {!imagemAprovada && (
                    <button
                      type="button"
                      className="ms-btn ms-btn-primary"
                      style={{ marginTop: 10 }}
                      onClick={() => { setImagemAprovada(true); setMensagem('Imagem aprovada!'); }}
                    >
                      Aprovar imagem
                    </button>
                  )}
                  <button
                    type="button"
                    className="ms-btn ms-btn-danger"
                    style={{ marginTop: 8, marginLeft: 8 }}
                    onClick={() => { atualizar('image', ''); setModoPrevia('2d'); }}
                  >
                    Remover imagem
                  </button>
                </div>
              ) : (
                <div style={{
                  padding: '48px 18px',
                  border: '1px dashed #3f3f46',
                  borderRadius: 12,
                  background: '#0a0a0a',
                  color: '#a3a3a3'
                }}>
                  <div style={{ fontSize: 15, color: '#fff', fontWeight: 600, marginBottom: 6 }}>
                    Sem imagem externa anexada
                  </div>
                  <p className="ms-help">
                    Envie uma imagem do aparelho ou gere via Gemini abaixo. Você não precisa de imagem externa para animar — use <strong>2D Articulado</strong> ou <strong>3D Articulado</strong>!
                  </p>
                </div>
              )}

              <label className="ms-btn ms-btn-secondary" style={{ display: 'inline-flex', marginTop: 12, cursor: 'pointer' }}>
                Enviar imagem do aparelho
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={carregarImagemPropria}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          )}

          <div style={{ marginTop: 14, borderTop: '1px solid #262626', paddingTop: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{personagem.name || 'Sem nome'}</div>
            <div className="ms-meta" style={{ marginTop: 4 }}>
              {personagem.style} • {personagem.bodyType} • {personagem.outfit} • {personagem.expression}
            </div>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10 }}>
              {paletaAtual.map((cor, i) => (
                <span
                  key={`${cor}-${i}`}
                  title={cor}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: cor,
                    border: '1px solid rgba(255,255,255,0.4)'
                  }}
                />
              ))}
            </div>
          </div>

          <button type="button" onClick={salvar} className="ms-btn ms-btn-primary ms-btn-block" style={{ marginTop: 16 }}>
            {initialCharacter ? 'Salvar alterações' : 'Salvar personagem'}
          </button>
        </section>

        {/* === COLUNA DIREITA: CONTROLES === */}
        <section className="ms-card">
          <h3 className="ms-card-title">Identidade e personalização</h3>

          <label className="ms-label">Nome</label>
          <input
            className="ms-input"
            value={personagem.name}
            onChange={e => atualizar('name', e.target.value)}
            placeholder="Ex.: Maya, Lucas, Atlas"
          />

          <div className="ms-row-2">
            <div>
              <label className="ms-label">Tipo</label>
              <select className="ms-select" value={personagem.gender} onChange={e => atualizar('gender', e.target.value)}>
                <option>Masculino</option>
                <option>Feminino</option>
                <option>Personalizado</option>
              </select>
            </div>
            <div>
              <label className="ms-label">Estilo visual</label>
              <select className="ms-select" value={personagem.style} onChange={e => atualizar('style', e.target.value)}>
                {estilos.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>

          <div className="ms-row-2">
            <div>
              <label className="ms-label">Porte físico</label>
              <select className="ms-select" value={personagem.bodyType} onChange={e => atualizar('bodyType', e.target.value)}>
                {portes.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="ms-label">Expressão padrão</label>
              <select className="ms-select" value={personagem.expression} onChange={e => atualizar('expression', e.target.value)}>
                {EXPRESSOES_DISPONIVEIS.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>

          <div className="ms-row-2">
            <div>
              <label className="ms-label">Formato do rosto</label>
              <select className="ms-select" value={personagem.faceShape} onChange={e => atualizar('faceShape', e.target.value)}>
                {FORMATOS_ROSTO.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="ms-label">Estilo dos olhos</label>
              <select className="ms-select" value={personagem.eyeStyle} onChange={e => atualizar('eyeStyle', e.target.value)}>
                {ESTILOS_OLHO.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div className="ms-row-2">
            <div>
              <label className="ms-label">Corte de cabelo</label>
              <select className="ms-select" value={personagem.hairStyle} onChange={e => atualizar('hairStyle', e.target.value)}>
                {ESTILOS_CABELO.map(h => <option key={h.id} value={h.id}>{h.label}</option>)}
              </select>
            </div>
            <div>
              <label className="ms-label">Tom de cabelo (preset)</label>
              <select className="ms-select" value={personagem.hair} onChange={e => atualizar('hair', e.target.value)}>
                {cabelos.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>

          <div className="ms-row-2">
            <div>
              <label className="ms-label">Categoria de roupa</label>
              <select className="ms-select" value={personagem.outfit} onChange={e => atualizar('outfit', e.target.value)}>
                {roupas.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="ms-label">Personalidade</label>
              <input
                className="ms-input"
                value={personagem.personality}
                onChange={e => atualizar('personality', e.target.value)}
                placeholder="Ex.: focado, curioso, corajoso"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
            <div>
              <label className="ms-label">Pele</label>
              <input type="color" className="ms-color" value={personagem.skin} onChange={e => atualizar('skin', e.target.value)} />
            </div>
            <div>
              <label className="ms-label">Olhos</label>
              <input type="color" className="ms-color" value={personagem.eyes} onChange={e => atualizar('eyes', e.target.value)} />
            </div>
            <div>
              <label className="ms-label">Cabelo</label>
              <input type="color" className="ms-color" value={personagem.hairColor} onChange={e => atualizar('hairColor', e.target.value)} />
            </div>
            <div>
              <label className="ms-label">Roupa</label>
              <input type="color" className="ms-color" value={personagem.outfitColor} onChange={e => atualizar('outfitColor', e.target.value)} />
            </div>
            <div>
              <label className="ms-label">Calça</label>
              <input type="color" className="ms-color" value={personagem.pantsColor} onChange={e => atualizar('pantsColor', e.target.value)} />
            </div>
            <div>
              <label className="ms-label">Destaque</label>
              <input type="color" className="ms-color" value={personagem.accentColor} onChange={e => atualizar('accentColor', e.target.value)} />
            </div>
          </div>

          <label className="ms-label">Acessórios (aplicados ao vivo em 2D e 3D)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
            {ACESSORIOS_DISPONIVEIS.map(ac => {
              const ativo = personagem.accessoriesList.includes(ac.id);
              return (
                <button
                  key={ac.id}
                  type="button"
                  className={`ms-pill ${ativo ? 'active' : ''}`}
                  onClick={() => alternarAcessorio(ac.id)}
                >
                  {ativo ? '✓ ' : ''}{ac.label}
                </button>
              );
            })}
          </div>

          <label className="ms-label">Descrição visual e história</label>
          <textarea
            className="ms-textarea"
            rows={3}
            value={personagem.description}
            onChange={e => atualizar('description', e.target.value)}
            placeholder="Descreva traços marcantes, roupas, objetivos e papel na história..."
          />

          <div className="ms-row-2">
            <div>
              <label className="ms-label">Detalhes do rosto</label>
              <input className="ms-input" value={personagem.face} onChange={e => atualizar('face', e.target.value)} placeholder="Ex.: sardas, cicatriz leve" />
            </div>
            <div>
              <label className="ms-label">Detalhes do figurino</label>
              <input className="ms-input" value={personagem.outfitDetail} onChange={e => atualizar('outfitDetail', e.target.value)} placeholder="Ex.: jaqueta preta minimalista" />
            </div>
          </div>

          <div className="ms-card-inset" style={{ marginTop: 12 }}>
            <h4 style={{ margin: '0 0 6px' }}>Geração opcional com Gemini (imagem de referência)</h4>
            <p className="ms-help" style={{ marginBottom: 10 }}>
              Usa sua própria chave Gemini conectada. Pode consumir cota ou créditos — você confirma antes de cada chamada.
            </p>

            <label className="ms-label">Foto de referência (opcional, até 2 MB)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={lerFotoReferencia} className="ms-input" />
            {referenciaPreview && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <img src={referenciaPreview} alt="Referência" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
                <button type="button" className="ms-btn ms-btn-ghost" onClick={() => { setReferencia(null); setReferenciaPreview(''); }}>
                  Remover
                </button>
              </div>
            )}

            <div style={{ marginBottom: 10, padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontSize: 11, color: '#a3a3a3', marginBottom: 4 }}>Prompt de consistência (local, custo zero):</div>
              <div style={{ fontSize: 12, color: '#e5e5e5', lineHeight: 1.4 }}>{construirPromptPersonagem(personagem)}</div>
            </div>

            <button
              type="button"
              disabled={gerando}
              onClick={() => gerarImagem({ usarImagemAtualComoReferencia: false })}
              className="ms-btn ms-btn-secondary ms-btn-block"
            >
              {gerando ? 'Gerando imagem...' : 'Gerar imagem com Gemini'}
            </button>

            {personagem.image && (
              <div style={{ marginTop: 12 }}>
                <label className="ms-label">Modificar mantendo identidade</label>
                <textarea
                  className="ms-textarea"
                  rows={2}
                  value={instrucaoModificacao}
                  onChange={e => setInstrucaoModificacao(e.target.value)}
                  placeholder="Ex.: trocar a jaqueta mantendo rosto e cabelo..."
                />
                <button
                  type="button"
                  disabled={gerando}
                  onClick={() => gerarImagem({ usarImagemAtualComoReferencia: true })}
                  className="ms-btn ms-btn-secondary ms-btn-block"
                >
                  Aplicar modificação com IA
                </button>
              </div>
            )}
          </div>

          {Array.isArray(personagem.versions) && personagem.versions.length > 0 && (
            <div className="ms-card-inset" style={{ marginTop: 14 }}>
              <h4 style={{ margin: '0 0 8px' }}>Histórico de versões ({personagem.versions.length})</h4>
              {personagem.versions.map(v => (
                <div
                  key={v.versaoId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 0',
                    borderBottom: '1px solid #262626'
                  }}
                >
                  <div style={{ fontSize: 12, color: '#a3a3a3' }}>
                    <div style={{ color: '#f5f5f5', fontWeight: 600 }}>{v.motivo}</div>
                    <div>{new Date(v.criadoEm).toLocaleString('pt-BR')}</div>
                  </div>
                  <button type="button" className="ms-pill" onClick={() => restaurarVersao(v)}>
                    Restaurar
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
