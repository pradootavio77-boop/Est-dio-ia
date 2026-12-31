import test from 'node:test';
import assert from 'node:assert/strict';

import { auditarContinuidadeProjeto } from '../src/modules/quality/continuityChecker.js';

test('Etapa 5: detecta salto de horario, mudanca de voz e divergencia de identidade visual', () => {
  const characters = [
    { id: 'c1', name: 'Exploradora', skin: '#c68b67', outfitColor: '#2563eb' }
  ];
  const scenes = [
    {
      name: 'Cena 1',
      dialogue: 'Bom dia!',
      speakerId: 'c1',
      voiceId: 'pt-br-narradora',
      cenarioDetalhado: 'escola',
      periodoDia: 'dia',
      camera: 'plano_medio',
      durationInSeconds: 4
    },
    {
      name: 'Cena 2',
      dialogue: 'Olha a lua!',
      speakerId: 'c1',
      voiceId: 'pt-br-narrador',
      cenarioDetalhado: 'escola',
      periodoDia: 'noite',
      camera: 'close',
      durationInSeconds: 4,
      personagensSnapshot: [{ id: 'c1', skin: '#c68b67', outfitColor: '#dc2626' }]
    }
  ];

  const audit = auditarContinuidadeProjeto({ scenes, sceneDurations: [4, 4], characters });
  const codigos = audit.alertas.map(a => a.codigo);
  assert.ok(codigos.includes('SALTO_HORARIO'));
  assert.ok(codigos.includes('VOZ_ALTERADA'));
  assert.ok(codigos.includes('IDENTIDADE_VISUAL_DIVERGENTE'));
});
