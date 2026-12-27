// Um "servidor" descartável, para o teste poder matar o processo de verdade.
const fila = await import('../../render-service.js');
const modo = process.argv[2];

const travar = () =>
  new Promise(() => {
    setInterval(() => {}, 1000);
    process.stdout.write('RENDERIZANDO\n');
  });

if (modo === 'enfileirar') {
  globalThis.__renderFalso = travar;
  fila.enfileirarRender({ title: 'primeiro' }, { userId: 'u1' });
  fila.enfileirarRender({ title: 'segundo' }, { userId: 'u1' });
} else {
  if (modo === 'travar') globalThis.__renderFalso = travar;
  const resumo = fila.restaurarFila();
  if (modo === 'concluir') {
    const pendente = () =>
      fila.listarJobsRender('u1').some(j => ['em_fila', 'renderizando'].includes(j.status));
    while (pendente()) await new Promise(r => setTimeout(r, 20));
    const jobs = fila.listarJobsRender('u1');
    process.stdout.write(JSON.stringify({ resumo, jobs, outroUsuario: fila.listarJobsRender('u2') }));
  }
}
