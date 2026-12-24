import React, { useState } from 'react';
import { supabase } from './supabase.js';

const API_URL = (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '');

const estilos = ['3D', '2D', 'Anime', 'Cartoon'];
const cabelos = ['Preto', 'Castanho', 'Loiro', 'Ruivo', 'Colorido'];
const roupas = ['Casual', 'Social', 'Esportivo', 'Fantasia', 'Futurista'];
const expressoes = ['Feliz', 'Sério', 'Triste', 'Surpreso'];

const personagemPadrao = {
  id: '',
  name: 'Meu personagem',
  gender: 'Masculino',
  style: '3D',
  hair: 'Castanho',
  skin: '#c68658',
  eyes: '#3985db',
  outfit: 'Casual',
  expression: 'Feliz',
  description: '',
  image: ''
};

const coresCabelo = {
  Preto: '#17151c',
  Castanho: '#59351f',
  Loiro: '#e5bd55',
  Ruivo: '#b84e27',
  Colorido: '#9b55df'
};

const coresRoupa = {
  Casual: '#3985db',
  Social: '#263b70',
  Esportivo: '#22a06b',
  Fantasia: '#9149d8',
  Futurista: '#16a6b5'
};

// REDUZ A IMAGEM PARA FACILITAR O SALVAMENTO
function comprimirImagem(dataUrl, larguraMaxima = 768) {
  return new Promise((resolve, reject) => {
    const imagem = new Image();

    imagem.onload = () => {
      const proporcao = Math.min(
        1,
        larguraMaxima / imagem.width
      );

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(imagem.width * proporcao);
      canvas.height = Math.round(imagem.height * proporcao);

      const contexto = canvas.getContext('2d');

      if (!contexto) {
        reject(new Error('Não foi possível preparar a imagem.'));
        return;
      }

      contexto.drawImage(
        imagem,
        0,
        0,
        canvas.width,
        canvas.height
      );

      resolve(canvas.toDataURL('image/webp', 0.78));
    };

    imagem.onerror = () => {
      reject(new Error('Não foi possível abrir a imagem.'));
    };

    imagem.src = dataUrl;
  });
}

export default function CharacterCreator({
  onSave,
  initialCharacter = null
}) {
  const [personagem, setPersonagem] = useState(() => ({
    ...personagemPadrao,
    ...(initialCharacter || {})
  }));

  const [showPreview, setShowPreview] = useState(true);
  const [referencia, setReferencia] = useState(null);
  const [referenciaPreview, setReferenciaPreview] = useState('');
  const [gerando, setGerando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [imagemAprovada, setImagemAprovada] = useState(
    Boolean(initialCharacter?.image)
  );

  const atualizar = (campo, valor) => {
    setPersonagem(atual => ({
      ...atual,
      [campo]: valor
    }));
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

      setReferencia({
        data: base64,
        mimeType: arquivo.type
      });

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
  };  // GERAR UMA IMAGEM REAL USANDO A CONTA GEMINI DO CLIENTE
  const gerarImagem = async () => {
    if (!personagem.name.trim()) {
      alert('Digite um nome para o personagem.');
      return;
    }

    if (!personagem.description.trim()) {
      alert('Descreva a aparência do personagem antes de gerar.');
      return;
    }

    if (!API_URL) {
      alert('Endereço do servidor não configurado (VITE_VOICE_API_URL).');
      return;
    }

    const confirmado = window.confirm(
      'A geração de imagem usa sua própria conta Gemini e pode gerar cobrança ou consumir seus limites.\n\nNenhuma imagem será gerada sem sua confirmação.\n\nDeseja continuar?'
    );

    if (!confirmado) return;

    setGerando(true);
    setMensagem('Preparando a criação do personagem...');

    try {
      const { data: sessaoData, error: erroSessao } =
        await supabase.auth.getSession();

      if (erroSessao) throw erroSessao;

      const token = sessaoData?.session?.access_token;

      if (!token) {
        throw new Error('Sua sessão expirou. Entre novamente no Estúdio IA.');
      }

      const descricaoCompleta = `
Nome: ${personagem.name}
Tipo: ${personagem.gender}
Estilo visual: ${personagem.style}
Cabelo: ${personagem.hair}
Cor da pele: ${personagem.skin}
Cor dos olhos: ${personagem.eyes}
Roupa: ${personagem.outfit}
Expressão: ${personagem.expression}

Descrição detalhada:
${personagem.description}

Crie um personagem original e marcante.
Não faça um boneco genérico.
Dê identidade própria ao rosto, silhueta, cabelo,
roupas, materiais, acessórios e detalhes visuais.
Mostre o personagem de corpo inteiro.
O resultado deve parecer um personagem de uma animação
profissional, com acabamento de alta qualidade.
Mantenha o estilo ${personagem.style}.
      `.trim();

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
            imagemReferencia: referencia
          })
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok || !dados.sucesso || !dados.imagem) {
        throw new Error(
          dados.mensagem || 'Não foi possível gerar a imagem.'
        );
      }

      const imagemOriginal =
        `data:${dados.mimeType || 'image/png'};base64,${dados.imagem}`;

      setMensagem('Preparando a imagem para a biblioteca...');

      const imagemFinal = await comprimirImagem(imagemOriginal);

      atualizar('image', imagemFinal);
      setImagemAprovada(false);
      setShowPreview(true);
      setMensagem('Imagem criada! Confira a prévia e aprove se gostar.');

    } catch (erro) {
      console.error('Erro ao criar personagem:', erro);

      setMensagem(
        erro.message || 'Não foi possível criar o personagem.'
      );

      alert(
        erro.message || 'Não foi possível criar o personagem.'
      );

    } finally {
      setGerando(false);
    }
  };

  // SALVAR PERSONAGEM NA BIBLIOTECA
  const salvar = () => {
    if (!personagem.name.trim()) {
      alert('Digite um nome para o personagem.');
      return;
    }

    if (personagem.image && !imagemAprovada) {
      alert('Confira a imagem e clique em "Aprovar imagem" antes de salvar.');
      return;
    }

    const salvo = {
      ...personagem,
      name: personagem.name.trim(),
      id: personagem.id || Date.now().toString()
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

  const roupa = coresRoupa[personagem.outfit] || '#3985db';

  return (
    <div style={pagina}>
      <h1 style={{ textAlign: 'center' }}>
        🎭 Criador de personagens
      </h1>

      <p style={{ textAlign: 'center', color: '#aeb9d5' }}>
        Crie personagens originais com imagens reais geradas por IA.
      </p>

      <div style={grade}>
        <section style={painel}>
          <h2>Personalização</h2>

          <label>Nome do personagem</label>
          <input
            value={personagem.name}
            onChange={e => atualizar('name', e.target.value)}
            style={campo}
            placeholder="Ex.: Otávio"
          />

          <label>Descrição detalhada da aparência</label>
          <textarea
            value={personagem.description}
            onChange={e => atualizar('description', e.target.value)}
            placeholder="Descreva o rosto, corpo, roupas, personalidade visual, acessórios e detalhes únicos..."
            style={{ ...campo, minHeight: 130 }}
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
            onChange={e => atualizar('style', e.target.value)}
            style={campo}
          >
            {estilos.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>          <label>Cabelo</label>
          <select
            value={personagem.hair}
            onChange={e => atualizar('hair', e.target.value)}
            style={campo}
          >
            {cabelos.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Cor da pele</label>
          <input
            type="color"
            value={personagem.skin}
            onChange={e => atualizar('skin', e.target.value)}
            style={campo}
          />

          <label>Cor dos olhos</label>
          <input
            type="color"
            value={personagem.eyes}
            onChange={e => atualizar('eyes', e.target.value)}
            style={campo}
          />

          <label>Roupa</label>
          <select
            value={personagem.outfit}
            onChange={e => atualizar('outfit', e.target.value)}
            style={campo}
          >
            {roupas.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Expressão</label>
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
              Envie uma foto para orientar a aparência do personagem.
              Formatos JPG, PNG ou WEBP, até 2 MB.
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
            onClick={gerarImagem}
            disabled={gerando}
            style={{
              ...botao,
              opacity: gerando ? 0.6 : 1,
              cursor: gerando ? 'wait' : 'pointer'
            }}
          >
            {gerando
              ? '⏳ Criando personagem...'
              : '✨ Gerar imagem real com Gemini'}
          </button>

          <p style={avisoCusto}>
            A geração pode consumir créditos ou gerar cobrança
            na sua conta Gemini. Você confirma antes de cada geração.
          </p>

          {mensagem && (
            <p style={mensagemEstilo}>
              {mensagem}
            </p>
          )}

          <button
            type="button"
            onClick={salvar}
            style={botaoSalvar}
          >
            💾 {initialCharacter
              ? 'Salvar alterações'
              : 'Salvar personagem'}
          </button>
        </section>

        <section style={previa}>
          <h2>Prévia do personagem</h2>

          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            style={botaoSecundario}
          >
            {showPreview ? 'Ocultar prévia' : 'Mostrar prévia'}
          </button>

          {showPreview && (
            <>
              {personagem.image ? (
                <div>
                  <img
                    src={personagem.image}
                    alt={`Personagem ${personagem.name}`}
                    style={imagemPersonagem}
                  />

                  {imagemAprovada ? (
                    <p style={aprovado}>
                      ✓ Imagem aprovada
                    </p>
                  ) : (
                    <>
                      <p style={pendente}>
                        Confira a imagem antes de salvar.
                      </p>

                      <button
                        type="button"
                        onClick={aprovarImagem}
                        style={botaoAprovar}
                      >
                        ✓ Aprovar imagem
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div style={semImagem}>
                  <div style={iconeVazio}>🎨</div>
                  <h3>Sua criação aparecerá aqui</h3>
                  <p>
                    Descreva seu personagem e gere uma imagem
                    para ver o resultado.
                  </p>
                </div>
              )}

              <h2>{personagem.name}</h2>
              <p>
                {personagem.style} • {personagem.outfit}
              </p>
              <p>{personagem.description}</p>
            </>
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
  padding: 12,
  border: '1px solid #65749b',
  borderRadius: 9,
  background: '#26375c',
  color: 'white',
  fontWeight: 'bold',
  fontSize: 14,
  cursor: 'pointer',
  margin: '10px 0'
};

const blocoReferencia = {
  background: '#131d36',
  border: '1px solid #465477',
  borderRadius: 12,
  padding: 14,
  marginTop: 20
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
  padding: '55px 15px',
  color: '#c3cce2'
};

const iconeVazio = {
  fontSize: 65,
  marginBottom: 12
};
