
export function generateStory({ idea, characters = [], genre = "Aventura" }) {
  const tema = idea?.trim() || "Uma aventura inesperada";
  const protagonista = characters[0]?.name || "Alex";
  const segundo = characters[1]?.name || "Sam";

  const cenas = [
    {
      name: "O começo da aventura",
      description: `${protagonista} observa o lugar ao redor e percebe que algo estranho está acontecendo. Uma nova aventura está começando!`,
      dialogue: `${protagonista}: Hoje parecia ser um dia comum... mas sinto que algo vai acontecer!`,
      action: "reagir",
      background: "#172554"
    },
    {
      name: "A descoberta",
      description: `${protagonista} encontra uma pista misteriosa relacionada a ${tema} e aponta para ela, surpreso com a descoberta.`,
      dialogue: `${protagonista}: Olha isso! Acho que encontrei uma pista!`,
      action: "apontar",
      background: "#312e81"
    },
    {
      name: "Um novo aliado",
      description: `${segundo} aparece e começa a conversar com ${protagonista}. Os dois decidem enfrentar o desafio juntos.`,
      dialogue: `${segundo}: Você não precisa enfrentar isso sozinho. Vamos juntos!`,
      action: "conversar",
      background: "#164e63"
    },
    {
      name: "O grande desafio",
      description: `${protagonista} e ${segundo} correm para enfrentar o maior desafio da história. Eles precisam trabalhar em equipe!`,
      dialogue: `${protagonista}: Não podemos desistir agora! ${segundo}: Vamos!`,
      action: "correr",
      background: "#7c2d12"
    },
    {
      name: "Um final surpreendente",
      description: `Depois de muita coragem e esforço, ${protagonista} e ${segundo} conseguem superar o desafio e comemoram a vitória.`,
      dialogue: `${protagonista}: Conseguimos! ${segundo}: Essa aventura foi incrível!`,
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
