
export function generateStory({ idea, characters = [], genre = "Aventura" }) {
  const tema = idea?.trim() || "Uma aventura inesperada";
  const protagonista = characters[0]?.name || "Alex";
  const segundo = characters[1]?.name || "Sam";

  const cenas = [
    {
      name: "O começo da aventura",
      description: `${protagonista} está em um lugar especial. Tudo parece normal, até que algo inesperado acontece: ${tema}.`,
      dialogue: `${protagonista}: Hoje parecia ser um dia comum... mas sinto que algo vai acontecer!`,
      background: "#172554"
    },
    {
      name: "A descoberta",
      description: `${protagonista} encontra uma pista misteriosa relacionada à aventura. Uma grande descoberta está prestes a acontecer.`,
      dialogue: `${protagonista}: O que será isso? Preciso descobrir!`,
      background: "#312e81"
    },
    {
      name: "Um novo aliado",
      description: `${segundo} aparece e decide ajudar. Juntos, os personagens começam a entender o mistério.`,
      dialogue: `${segundo}: Você não precisa enfrentar isso sozinho. Vamos juntos!`,
      background: "#164e63"
    },
    {
      name: "O grande desafio",
      description: `Os personagens enfrentam o maior desafio da história. Eles precisam trabalhar em equipe e encontrar uma solução.`,
      dialogue: `${protagonista}: Não podemos desistir agora! ${segundo}: Juntos, vamos conseguir!`,
      background: "#7c2d12"
    },
    {
      name: "Um final surpreendente",
      description: `Depois de muita coragem e esforço, ${protagonista} e ${segundo} conseguem superar o desafio. A aventura termina com uma grande lição.`,
      dialogue: `${protagonista}: Essa foi uma aventura inesquecível! ${segundo}: E essa é só a primeira!`,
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
