import React, { useState } from 'react';
import { supabase } from './supabase.js';
import { lerRespostaJson, mensagemDeErro } from './apiUtils.js';
import Character3DPreview from './Character3DPreview.jsx';
import {
  normalizarPersonagem,
  montarPaleta,
  montarPromptConsistencia,
  criarSnapshotVersao
} from './characterSchema.js';

const API_URL = (
  (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : '')
);

const estilos = ['3D', '2D', 'Anime', 'Cartoon'];
const cabelos = ['Preto', 'Castanho', 'Loiro', 'Ruivo', 'Colorido'];
const portes = ['Esbelto', 'Médio', 'Forte', 'Infantil'];
const roupas = ['Casual', 'Social', 'Esportivo', 'Fantasia', 'Futurista'];
const expressoes = ['Feliz', 'Sério', 'Triste', 'Surpreso'];

// REDUZ A IMAGEM PARA FACILITAR O SALVAMENTO
function comprimirImagem(dataUrl, larguraMaxima = 768) {
  return new Promise((resolve, reject) => {
    const imagem = new Image();

    imagem.onload = () => {
      const proporcao = Math.min(1, larguraMaxima / imagem.width);

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(imagem.width * proporcao);
      canvas.height = Math.round(imagem.height * proporcao);

      const contexto = canvas.getContext('2d');

      if (!contexto) {
        reject(new Error('Não foi possível preparar a imagem.'));
        return;
      }

      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/webp', 0.78));
    };

    imagem.onerror = () => {
      reject(new Error('Não foi possível abrir a imagem.'));
    };

    imagem.src = dataUrl;
  });
}

function dataUrlParaReferencia(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export default function CharacterCreator({
  onSave,
  initialCharacter = null
}) {
  const [personagem, setPersonagem] = useState(() =>
    normalizarPersonagem(initialCharacter)
  );

  const [showPreview, setShowPreview] = useState(true);
  const [modoPrevia, setModoPrevia] = useState(
    initialCharacter?.image ? 'imagem' : initialCharacter?.style === '3D' ? '3d' : 'imagem'
  );
  const [referencia, setReferencia] = useState(null);
  const [referenciaPreview, setReferenciaPreview] = useState('');
  const [instrucaoModificacao, setInstrucaoModificacao] = useState('');
  const [gerando, setGerando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [imagemAprovada, setImagemAprovada] = useState(
    Boolean(initialCharacter?.image)
  );

  const atualizar = (campo, valor) => {
    setPersonagem(atual => {
      const proximo = { ...atual, [campo]: valor };
      return { ...proximo, palette: montarPaleta(proximo) };
    });
  };

  const lerFotoReferencia = event => {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      alert('Escolha uma imagem JPG, PNG ou WEBP.');
      event.target.value = '';
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      alert('A foto deve ter no máximo 2 MB.');
      event.target.value = '';
      return;
    }

    const leitor = new FileReader();

    leitor.onload = () => {
      const dataUrl = String(leitor.result || '');
      const base64 = dataUrl.split(',')[1];

      if (!base64) {
        alert('Não foi possível ler a foto.');
        return;
      }

      setReferencia({ data: base64, mimeType: arquivo.type });
      setReferenciaPreview(dataUrl);
    };

    leitor.onerror = () => {
      alert('Não foi possível carregar a foto.');
    };

    leitor.readAsDataURL(arquivo);
  };

  const removerReferencia = () => {
    setReferencia(null);
    setReferenciaPreview('');
  };

  // GERAR OU MODIFICAR IMAGEM REAL USANDO A CONTA GEMINI DO CLIENTE
  const gerarImagem = async ({ usarImagemAtualComoReferencia = false } = {}) => {
    if (!personagem.name.trim()) {
      alert('Digite um nome para o personagem.');
      return;
    }

    if (!personagem.description.trim() && !instrucaoModificacao.trim()) {
      alert('Descreva a aparência do personagem antes de gerar.');
      return;
    }

    if (!API_URL) {
      alert('Endereço do servidor não configurado (VITE_VOICE_API_URL).');
      return;
    }

    if (usarImagemAtualComoReferencia && !instrucaoModificacao.trim()) {
      alert('Escreva o que deseja modificar mantendo a identidade do personagem.');
      return;
    }

    const confirmado = window.confirm(
      'A geração de imagem usa sua própria conta Gemini e pode gerar cobrança ou consumir seus limites.\n\nNenhuma imagem será gerada sem sua confirmação.\n\nDeseja continuar?'
    );

    if (!confirmado) return;

    setGerando(true);
    setMensagem('Preparando a ficha de consistência do personagem...');

    try {
      const { data: sessaoData, error: erroSessao } =
        await supabase.auth.getSession();

      if (erroSessao) throw erroSessao;

      const token = sessaoData?.session?.access_token;

      if (!token) {
        throw new Error('Sua sessão expirou. Entre novamente no Estúdio IA.');
      }

      const referenciaFinal = usarImagemAtualComoReferencia
        ? dataUrlParaReferencia(personagem.image) || referencia
        : referencia;

      const descricaoCompleta = montarPromptConsistencia(
        personagem,
        usarImagemAtualComoReferencia ? instrucaoModificacao : ''
      );

      setMensagem('O Gemini está criando seu personagem...');

      const resposta = await fetch(
        `${API_URL}/api/personagens/gerar-imagem`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            descricao: descricaoCompleta,
            imagemReferencia: referenciaFinal
          })
        }
      );

      const dados = await lerRespostaJson(resposta);

      if (!resposta.ok || !dados.sucesso || !dados.imagem) {
        throw new Error(mensagemDeErro(dados, resposta.status));
      }

      const imagemOriginal =
        `data:${dados.mimeType || 'image/png'};base64,${dados.imagem}`;

      setMensagem('Preparando a imagem para a biblioteca...');
      const imagemFinal = await comprimirImagem(imagemOriginal);

      setPersonagem(atual => {
        const versoesAtuais = Array.isArray(atual.versions) ? atual.versions : [];
        const snapshot = atual.image
          ? [criarSnapshotVersao(atual, usarImagemAtualComoReferencia ? 'Antes de modificação IA' : 'Antes de nova imagem IA')]
          : [];

        return {
          ...atual,
          image: imagemFinal,
          referenceUsed: Boolean(referenciaFinal),
          revisionInstructions: usarImagemAtualComoReferencia ? instrucaoModificacao.trim() : atual.revisionInstructions,
          palette: montarPaleta(atual),
          versions: [...snapshot, ...versoesAtuais].slice(0, 6)
        };
      });

      setImagemAprovada(false);
      setModoPrevia('imagem');
      setShowPreview(true);
      setMensagem('Imagem criada! Confira a prévia e aprove antes de salvar.');
    } catch (erro) {
      console.error('Erro ao criar personagem:', erro);
      setMensagem(erro.message || 'Não foi possível criar o personagem.');
      alert(erro.message || 'Não foi possível criar o personagem.');
    } finally {
      setGerando(false);
    }
  };

  const restaurarVersao = versao => {
    if (!window.confirm('Restaurar a imagem e os dados desta versão anterior?')) {
      return;
    }

    setPersonagem(atual => ({
      ...atual,
      style: versao.style || atual.style,
      outfit: versao.outfit || atual.outfit,
      expression: versao.expression || atual.expression,
      image: versao.image || atual.image,
      revisionInstructions: versao.revisionInstructions || ''
    }));
    setImagemAprovada(Boolean(versao.image));
    setModoPrevia('imagem');
    setMensagem('Versão restaurada! Clique em Salvar para confirmar.');
  };

  const salvar = () => {
    if (!personagem.name.trim()) {
      alert('Digite um nome para o personagem.');
      return;
    }

    if (personagem.image && !imagemAprovada) {
      alert('Confira a imagem e clique em "Aprovar imagem" antes de salvar.');
      return;
    }

    const paleta = montarPaleta(personagem);
    const salvo = {
      ...personagem,
      name: personagem.name.trim(),
      id: personagem.id || Date.now().toString(),
      palette: paleta,
      identityPrompt: montarPromptConsistencia(personagem),
      updatedAt: new Date().toISOString()
    };

    onSave?.(salvo);

    alert(
      initialCharacter
        ? 'Personagem atualizado com sucesso!'
        : 'Personagem criado com sucesso!'
    );
  };

  const aprovarImagem = () => {
    if (!personagem.image) return;
    setImagemAprovada(true);
    setMensagem('Imagem aprovada! Agora você pode salvar o personagem.');
  };

  const paletaAtual = montarPaleta(personagem);

  return (
    <div style={pagina}>
      <h1 style={{ textAlign: 'center' }}>
        🎭 Criador de personagens
      </h1>

      <p style={{ textAlign: 'center', color: '#aeb9d5' }}>
        Ficha de identidade persistente, prévia 3D real (Three.js) e imagem gerada por IA.
      </p>

      <div style={grade}>
        <section style={painel}>
          <h2>Identidade e aparência</h2>

          <label>Nome do personagem</label>
          <input
            value={personagem.name}
            onChange={e => atualizar('name', e.target.value)}
            style={campo}
            placeholder="Ex.: Lucas"
          />

          <label>Descrição detalhada</label>
          <textarea
            value={personagem.description}
            onChange={e => atualizar('description', e.target.value)}
            placeholder="Descreva o personagem, história visual, detalhes marcantes..."
            style={{ ...campo, minHeight: 100 }}
          />

          <label>Tipo de personagem</label>
          <select
            value={personagem.gender}
            onChange={e => atualizar('gender', e.target.value)}
            style={campo}
          >
            <option>Masculino</option>
            <option>Feminino</option>
            <option>Personalizado</option>
          </select>

          <label>Estilo visual</label>
          <select
            value={personagem.style}
            onChange={e => {
              atualizar('style', e.target.value);
              if (e.target.value === '3D' && !personagem.image) {
                setModoPrevia('3d');
              }
            }}
            style={campo}
          >
            {estilos.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Porte físico</label>
          <select
            value={personagem.bodyType}
            onChange={e => atualizar('bodyType', e.target.value)}
            style={campo}
          >
            {portes.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Rosto (traços marcantes)</label>
          <input
            value={personagem.face}
            onChange={e => atualizar('face', e.target.value)}
            style={campo}
            placeholder="Ex.: rosto arredondado, sardas leves, sobrancelhas grossas"
          />

          <label>Cabelo</label>
          <select
            value={personagem.hair}
            onChange={e => atualizar('hair', e.target.value)}
            style={campo}
          >
            {cabelos.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Detalhe do cabelo</label>
          <input
            value={personagem.hairDetail}
            onChange={e => atualizar('hairDetail', e.target.value)}
            style={campo}
            placeholder="Ex.: curto cacheado com franja lateral"
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 13 }}>Pele</label>
              <input
                type="color"
                value={personagem.skin}
                onChange={e => atualizar('skin', e.target.value)}
                style={campo}
              />
            </div>
            <div>
              <label style={{ fontSize: 13 }}>Olhos</label>
              <input
                type="color"
                value={personagem.eyes}
                onChange={e => atualizar('eyes', e.target.value)}
                style={campo}
              />
            </div>
            <div>
              <label style={{ fontSize: 13 }}>Destaque</label>
              <input
                type="color"
                value={personagem.accentColor}
                onChange={e => atualizar('accentColor', e.target.value)}
                style={campo}
              />
            </div>
          </div>

          <label>Categoria de roupa</label>
          <select
            value={personagem.outfit}
            onChange={e => atualizar('outfit', e.target.value)}
            style={campo}
          >
            {roupas.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Detalhes do figurino</label>
          <input
            value={personagem.outfitDetail}
            onChange={e => atualizar('outfitDetail', e.target.value)}
            style={campo}
            placeholder="Ex.: jaqueta azul marinho, camiseta branca, tênis escuro"
          />

          <label>Acessórios</label>
          <input
            value={personagem.accessories}
            onChange={e => atualizar('accessories', e.target.value)}
            style={campo}
            placeholder="Ex.: óculos redondos, relógio, mochila"
          />

          <label>Personalidade</label>
          <input
            value={personagem.personality}
            onChange={e => atualizar('personality', e.target.value)}
            style={campo}
            placeholder="Ex.: curioso, corajoso, bem-humorado"
          />

          <label>Expressão padrão</label>
          <select
            value={personagem.expression}
            onChange={e => atualizar('expression', e.target.value)}
            style={campo}
          >
            {expressoes.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <div style={blocoReferencia}>
            <h3>📷 Foto de referência (opcional)</h3>
            <p style={textoAjuda}>
              Envie uma foto para orientar a aparência do personagem. JPG, PNG ou WEBP, até 2 MB.
            </p>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={lerFotoReferencia}
              style={campo}
            />

            {referenciaPreview && (
              <div style={{ textAlign: 'center' }}>
                <img
                  src={referenciaPreview}
                  alt="Foto de referência"
                  style={imagemReferencia}
                />
                <button
                  type="button"
                  onClick={removerReferencia}
                  style={botaoSecundario}
                >
                  Remover foto
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => gerarImagem({ usarImagemAtualComoReferencia: false })}
            disabled={gerando}
            style={{
              ...botao,
              opacity: gerando ? 0.6 : 1,
              cursor: gerando ? 'wait' : 'pointer'
            }}
          >
            {gerando ? '⏳ Criando personagem...' : '✨ Gerar imagem real com Gemini'}
          </button>

          {personagem.image && (
            <div style={blocoReferencia}>
              <h3>🔄 Modificar mantendo identidade</h3>
              <p style={textoAjuda}>
                Usa a imagem atual como referência para manter rosto, cabelo e proporções.
              </p>
              <textarea
                value={instrucaoModificacao}
                onChange={e => setInstrucaoModificacao(e.target.value)}
                placeholder="Ex.: trocar a jaqueta por uma vermelha, manter o mesmo rosto e cabelo..."
                style={{ ...campo, minHeight: 80 }}
              />
              <button
                type="button"
                disabled={gerando}
                onClick={() => gerarImagem({ usarImagemAtualComoReferencia: true })}
                style={{
                  ...botao,
                  marginTop: 4,
                  background: '#4f46e5',
                  opacity: gerando ? 0.6 : 1
                }}
              >
                {gerando ? '⏳ Aplicando modificação...' : 'Aplicar modificação com IA'}
              </button>
            </div>
          )}

          <p style={avisoCusto}>
            A geração pode consumir créditos ou gerar cobrança na sua conta Gemini.
            Você confirma antes de cada chamada.
          </p>

          {mensagem && <p style={mensagemEstilo}>{mensagem}</p>}

          <button type="button" onClick={salvar} style={botaoSalvar}>
            💾 {initialCharacter ? 'Salvar alterações' : 'Salvar personagem'}
          </button>
        </section>

        <section style={previa}>
          <h2>Prévia do personagem</h2>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setShowPreview(true);
                setModoPrevia('imagem');
              }}
              style={{
                ...botaoSecundario,
                background: showPreview && modoPrevia === 'imagem' ? '#7357ed' : '#26375c'
              }}
            >
              🖼️ Imagem IA
            </button>

            <button
              type="button"
              onClick={() => {
                setShowPreview(true);
                setModoPrevia('3d');
              }}
              style={{
                ...botaoSecundario,
                background: showPreview && modoPrevia === '3d' ? '#7357ed' : '#26375c'
              }}
            >
              🧊 Prévia 3D (Three.js)
            </button>

            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              style={botaoSecundario}
            >
              {showPreview ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {showPreview && modoPrevia === '3d' && (
            <Character3DPreview character={personagem} />
          )}

          {showPreview && modoPrevia === 'imagem' && (
            <>
              {personagem.image ? (
                <div>
                  <img
                    src={personagem.image}
                    alt={`Personagem ${personagem.name}`}
                    style={imagemPersonagem}
                  />

                  {imagemAprovada ? (
                    <p style={aprovado}>✓ Imagem aprovada</p>
                  ) : (
                    <>
                      <p style={pendente}>Confira a imagem antes de salvar.</p>
                      <button type="button" onClick={aprovarImagem} style={botaoAprovar}>
                        ✓ Aprovar imagem
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div style={semImagem}>
                  <div style={iconeVazio}>🎨</div>
                  <h3>Nenhuma imagem gerada ainda</h3>
                  <p>
                    Descreva seu personagem e gere uma imagem real com Gemini,
                    ou use a Prévia 3D acima para validar proporções e paleta.
                  </p>
                </div>
              )}
            </>
          )}

          <h2 style={{ marginBottom: 4 }}>{personagem.name}</h2>
          <p style={{ color: '#c3cce2', marginTop: 4 }}>
            {personagem.style} • {personagem.bodyType} • {personagem.outfit}
          </p>

          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', margin: '10px 0' }}>
            {paletaAtual.map((cor, i) => (
              <span
                key={`${cor}-${i}`}
                title={cor}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: cor,
                  border: '2px solid rgba(255,255,255,0.45)',
                  display: 'inline-block'
                }}
              />
            ))}
          </div>

          <p style={{ fontSize: 14, color: '#dbe4f7' }}>{personagem.description}</p>

          {Array.isArray(personagem.versions) && personagem.versions.length > 0 && (
            <div style={{ ...blocoReferencia, textAlign: 'left' }}>
              <h3 style={{ marginTop: 0 }}>🕘 Histórico de versões ({personagem.versions.length})</h3>
              {personagem.versions.map(v => (
                <div
                  key={v.versaoId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 0',
                    borderBottom: '1px solid #2b3859'
                  }}
                >
                  <div style={{ fontSize: 12, color: '#c3cce2' }}>
                    <div><strong>{v.motivo}</strong></div>
                    <div>{new Date(v.criadoEm).toLocaleString('pt-BR')}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => restaurarVersao(v)}
                    style={{ ...botaoSecundario, margin: 0, padding: '6px 10px', fontSize: 12 }}
                  >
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

const pagina = {
  background: '#101426',
  color: 'white',
  minHeight: '100vh',
  padding: 20,
  fontFamily: 'Arial, sans-serif'
};

const grade = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))',
  gap: 25,
  maxWidth: 1100,
  margin: 'auto'
};

const painel = {
  background: '#1b2440',
  padding: 20,
  borderRadius: 18,
  minWidth: 0
};

const previa = {
  background: 'linear-gradient(145deg,#27375f,#101426)',
  padding: 20,
  borderRadius: 18,
  textAlign: 'center',
  minWidth: 0
};

const campo = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: 12,
  margin: '8px 0 16px',
  borderRadius: 9,
  border: '1px solid #465477',
  background: '#101a30',
  color: 'white',
  fontSize: 16
};

const botao = {
  width: '100%',
  padding: 15,
  border: 0,
  borderRadius: 10,
  background: '#7357ed',
  color: 'white',
  fontWeight: 'bold',
  fontSize: 16,
  cursor: 'pointer',
  marginTop: 15
};

const botaoSalvar = {
  ...botao,
  background: '#16845b'
};

const botaoAprovar = {
  ...botao,
  background: '#16845b',
  maxWidth: 320
};

const botaoSecundario = {
  padding: '10px 14px',
  border: '1px solid #65749b',
  borderRadius: 9,
  background: '#26375c',
  color: 'white',
  fontWeight: 'bold',
  fontSize: 14,
  cursor: 'pointer',
  margin: '6px 0'
};

const blocoReferencia = {
  background: '#131d36',
  border: '1px solid #465477',
  borderRadius: 12,
  padding: 14,
  marginTop: 18
};

const textoAjuda = {
  color: '#b9c5df',
  fontSize: 13,
  lineHeight: 1.5
};

const avisoCusto = {
  color: '#f5d58a',
  fontSize: 13,
  lineHeight: 1.5,
  textAlign: 'center',
  marginTop: 12
};

const mensagemEstilo = {
  color: '#c8d5ff',
  textAlign: 'center',
  fontSize: 14,
  lineHeight: 1.5,
  overflowWrap: 'anywhere'
};

const imagemReferencia = {
  display: 'block',
  width: '100%',
  maxWidth: 220,
  maxHeight: 260,
  objectFit: 'contain',
  borderRadius: 12,
  margin: '12px auto'
};

const imagemPersonagem = {
  display: 'block',
  width: '100%',
  maxWidth: 420,
  maxHeight: 560,
  objectFit: 'contain',
  borderRadius: 16,
  margin: '20px auto',
  background: '#101426'
};

const aprovado = {
  color: '#70e5a8',
  fontWeight: 'bold',
  fontSize: 15
};

const pendente = {
  color: '#f5d58a',
  fontSize: 14
};

const semImagem = {
  padding: '45px 15px',
  color: '#c3cce2'
};

const iconeVazio = {
  fontSize: 60,
  marginBottom: 12
};
