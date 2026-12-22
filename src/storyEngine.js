
const modelos = {
  Aventura: {
    começos: [
      "Tudo parecia tranquilo até que um acontecimento inesperado mudou o dia.",
      "Uma descoberta misteriosa revelou que aquela seria uma aventura inesquecível.",
      "Um sinal estranho apareceu e despertou a curiosidade de todos."
    ],
    desafios: [
      "Uma passagem misteriosa surgiu no caminho.",
      "Um obstáculo inesperado colocou todos à prova.",
      "Uma pista importante revelou que o perigo estava mais perto do que imaginavam."
    ],
    finais: [
      "Com coragem e união, os amigos conseguiram superar o desafio.",
      "Depois de muita persistência, finalmente encontraram uma solução.",
      "A aventura terminou com uma descoberta que ninguém esperava."
    ]
  },
  Comédia: {
    começos: [
      "O dia começou normalmente, mas uma confusão muito engraçada estava prestes a acontecer.",
      "Uma ideia maluca transformou um dia comum em uma grande bagunça.",
      "Tudo saiu diferente do planejado, e ninguém conseguiu parar de rir."
    ],
    desafios: [
      "Uma sequência de trapalhadas deixou todos completamente confusos.",
      "Um plano aparentemente perfeito virou uma enorme confusão.",
      "Um mal-entendido provocou uma situação hilária."
    ],
    finais: [
      "No final, todos caíram na gargalhada e fizeram as pazes.",
      "A confusão terminou de um jeito tão inesperado que virou uma grande história.",
      "Todos descobriram que rir juntos era a melhor solução."
    ]
  },
  Fantasia: {
    começos: [
      "Uma luz misteriosa apareceu e revelou a existência de um mundo mágico.",
      "Um antigo segredo começou a despertar poderes desconhecidos.",
      "Um portal brilhante surgiu diante dos personagens."
    ],
    desafios: [
      "Uma força mágica ameaçou destruir a tranquilidade daquele mundo.",
      "Um enigma antigo precisava ser resolvido antes que fosse tarde.",
      "Uma criatura misteriosa apareceu bloqueando o caminho."
    ],
    finais: [
      "A magia da amizade conseguiu restaurar a paz.",
      "O mistério foi resolvido e um novo mundo de possibilidades se abriu.",
      "Os heróis descobriram que sua maior força estava dentro deles."
    ]
  },
  Drama: {
    começos: [
      "Uma notícia inesperada mudou completamente a vida dos personagens.",
      "Um segredo antigo voltou a fazer parte daquela história.",
      "Uma decisão difícil colocou uma amizade à prova."
    ],
    desafios: [
      "Os personagens precisaram enfrentar seus medos e conversar sinceramente.",
      "Uma escolha complicada colocou todos diante de um grande dilema.",
      "Um desentendimento ameaçou separar pessoas importantes."
    ],
    finais: [
      "Com sinceridade e compreensão, eles conseguiram se reconciliar.",
      "A experiência ensinou a todos o verdadeiro valor da confiança.",
      "Mesmo depois das dificuldades, a esperança falou mais alto."
    ]
  },
  Terror: {
    começos: [
      "Sons estranhos começaram a surgir em um lugar aparentemente abandonado.",
      "Uma sombra misteriosa apareceu onde não deveria haver ninguém.",
      "Uma sequência de acontecimentos inexplicáveis deixou todos assustados."
    ],
    desafios: [
      "Uma presença misteriosa parecia acompanhar cada passo dos personagens.",
      "Uma porta se abriu sozinha e revelou um segredo assustador.",
      "Um barulho inesperado veio de um lugar completamente escuro."
    ],
    finais: [
      "Os personagens conseguiram escapar, mas uma última surpresa ainda os aguardava.",
      "O mistério foi revelado, deixando uma pergunta no ar.",
      "Tudo parecia ter terminado... até que uma nova sombra apareceu."
    ]
  },
  Romance: {
    começos: [
      "Um encontro inesperado deu início a uma história especial.",
      "Uma conversa simples acabou despertando sentimentos inesperados.",
      "Um pequeno gesto transformou aquele dia em algo inesquecível."
    ],
    desafios: [
      "Uma dúvida colocou os sentimentos dos personagens à prova.",
      "Uma distância inesperada tornou tudo mais complicado.",
      "Um segredo precisava ser revelado para que pudessem seguir em frente."
    ],
    finais: [
      "Uma conversa sincera aproximou novamente os personagens.",
      "Eles descobriram que o carinho e a confiança eram fundamentais.",
      "O encontro terminou com a promessa de muitos momentos especiais."
    ]
  }
};

function escolher(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function generateStory({
  idea,
  characters = [],
  genre = "Aventura"
}) {
  const tema = idea?.trim() || "Uma aventura inesperada";
  const protagonista = characters[0]?.name || "Alex";
  const segundo = characters[1]?.name || "Sam";

  const modelo = modelos[genre] || modelos.Aventura;

  const começo = escolher(modelo.começos);
  const desafio = escolher(modelo.desafios);
  const final = escolher(modelo.finais);

  const cenas = [
    {
      name: "Tudo começa",
      description: `${protagonista} está vivendo um dia comum quando tudo muda: ${tema}. ${começo}`,
      dialogue: `${protagonista}: Eu não esperava que isso fosse acontecer!`,
      action: "reagir",
      background: "#172554"
    },
    {
      name: "Uma descoberta",
      description: `${protagonista} encontra uma pista importante e aponta para ela. ${desafio}`,
      dialogue: `${protagonista}: Espere! Acho que descobri alguma coisa!`,
      action: "apontar",
      background: "#312e81"
    },
    {
      name: "Uma ajuda inesperada",
      description: `${segundo} aparece e começa a conversar com ${protagonista}. Juntos, eles tentam encontrar uma solução.`,
      dialogue: `${segundo}: Calma! Vamos resolver isso juntos!`,
      action: "conversar",
      background: "#164e63"
    },
    {
      name: "O momento decisivo",
      description: `${protagonista} e ${segundo} enfrentam o momento mais importante da aventura. Eles precisam agir rapidamente!`,
      dialogue: `${protagonista}: Agora é a nossa chance! ${segundo}: Vamos!`,
      action: "correr",
      background: "#7c2d12"
    },
    {
      name: "O grande final",
      description: `${final} ${protagonista} e ${segundo} comemoram o resultado dessa jornada.`,
      dialogue: `${protagonista}: Conseguimos! ${segundo}: Essa história ainda vai render muitas aventuras!`,
      action: "comemorar",
      background: "#14532d"
    }
  ];

  return {
    title: tema,
    genre,
    scenes: cenas.map((scene, index) => ({
      ...scene,
      id: `scene-${index + 1}`,
      durationInSeconds: 5
    }))
  };
}
