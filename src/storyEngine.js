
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
  genre = "Aventura",
  sceneCount = 5
}) {
  const tema = idea?.trim() || "Uma aventura inesperada";
  const protagonista = characters[0]?.name || "Alex";
  const segundo = characters[1]?.name || "Sam";

  const modelo = modelos[genre] || modelos.Aventura;

  const quantidade = [5, 8, 10].includes(Number(sceneCount))
    ? Number(sceneCount)
    : 5;

  const cenasBase = [
    {
      name: "O começo",
      description: `${protagonista} está vivendo um dia comum quando tudo muda: ${tema}. ${escolher(modelo.começos)}`,
      dialogue: `${protagonista}: Eu não esperava que isso fosse acontecer!`,
      action: "reagir",
      background: "#172554"
    },
    {
      name: "A primeira pista",
      description: `${protagonista} encontra uma pista misteriosa e percebe que precisa investigar.`,
      dialogue: `${protagonista}: Isso não pode ser uma coincidência!`,
      action: "apontar",
      background: "#312e81"
    },
    {
      name: "Uma ajuda inesperada",
      description: `${segundo} aparece e decide ajudar ${protagonista} a descobrir o que está acontecendo.`,
      dialogue: `${segundo}: Vamos descobrir isso juntos!`,
      action: "conversar",
      background: "#164e63"
    },
    {
      name: "O primeiro obstáculo",
      description: `${escolher(modelo.desafios)} Os personagens precisam encontrar uma saída.`,
      dialogue: `${protagonista}: Precisamos pensar rápido!`,
      action: "reagir",
      background: "#713f12"
    },
    {
      name: "Uma nova descoberta",
      description: `${protagonista} e ${segundo} descobrem uma informação que muda tudo.`,
      dialogue: `${segundo}: Agora tudo começa a fazer sentido!`,
      action: "apontar",
      background: "#4338ca"
    },
    {
      name: "A grande ameaça",
      description: `Um novo problema aparece e coloca todo o plano em risco. Os amigos precisam agir juntos.`,
      dialogue: `${protagonista}: Não podemos desistir agora!`,
      action: "correr",
      background: "#7f1d1d"
    },
    {
      name: "O momento decisivo",
      description: `Chegou a hora de enfrentar o maior desafio. ${protagonista} e ${segundo} unem forças.`,
      dialogue: `${segundo}: Estou com você! Vamos conseguir!`,
      action: "correr",
      background: "#9a3412"
    },
    {
      name: "A grande vitória",
      description: `${escolher(modelo.finais)} Os personagens finalmente conseguem superar o desafio.`,
      dialogue: `${protagonista}: Conseguimos!`,
      action: "comemorar",
      background: "#14532d"
    },
    {
      name: "Uma última surpresa",
      description: `Quando tudo parece resolvido, uma nova pista aparece e deixa uma pergunta no ar.`,
      dialogue: `${segundo}: Acho que essa aventura ainda não acabou...`,
      action: "reagir",
      background: "#164e63"
    },
    {
      name: "O encerramento",
      description: `${protagonista} e ${segundo} olham para trás e percebem tudo o que aprenderam durante essa jornada.`,
      dialogue: `${protagonista}: Essa foi uma história inesquecível!`,
      action: "comemorar",
      background: "#14532d"
    }
  ];

  return {
    title: tema,
    genre,
    scenes: cenasBase.slice(0, quantidade).map((scene, index) => ({
      ...scene,
      id: `scene-${index + 1}`,
      durationInSeconds: 5
    }))
  };
}
