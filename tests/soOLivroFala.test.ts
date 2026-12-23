import { expect, it } from 'vitest';
import * as cloud from '../serverlib/services/ragCloud.js';
import { getBookContext, oracleBookQuestions } from '../serverlib/services/bookContextService.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';
import { angelByNumber } from '../src/oraculos/angelsEngine.js';
import { daimonByNumber } from '../src/oraculos/daimonsEngine.js';
import { ifaOdu } from '../src/oraculos/ifaEngine.js';

it('os jogos mandam só o que saiu; o sentido vem do livro', () => {
  expect(Object.keys(angelByNumber(24)).sort()).toEqual(['archangel', 'choir', 'degrees', 'name', 'number']);
  expect(Object.keys(daimonByNumber(24)).sort()).toEqual(['balancingAngel', 'name', 'number', 'title']);
  expect(Object.keys(ifaOdu(0, 1)).sort()).toEqual(['isMeji', 'left', 'name', 'position', 'right', 'signal']);
});

it('ficha quebrada no meio pelo PDF chega inteira', async () => {
  cloud.__useCloudForTests(fakeFirestore());
  const lista = '# Os gênios do livro\n\n• Gênio: 17 — Nome (no livro): Lauviah; Influência boa: outra; Influência contrária: OUTRO-ANJO.\n\n• Gênio: 18 — Nome (no livro): Caliel; Dias que rege:\n\n5/abr; Influência boa: BOA-CERTA; Influência contrária: CONTRA-CERTA.\n\n• Gênio: 19 — Nome (no livro): Leuviah; Influência contrária: VIZINHO.\n';
  await cloud.cloudIngest([{ title: 'Livro', author: 'Flavio', tradition: 'Umbanda', content: lista }]);
  await cloud.cloudPrepare();
  const text = await getBookContext(oracleBookQuestions({ daimon: daimonByNumber(18) } as any, ''));
  cloud.__useCloudForTests(null);
  expect(text).toContain('BOA-CERTA');
  expect(text).toContain('CONTRA-CERTA');
  expect(text).not.toMatch(/VIZINHO|OUTRO-ANJO/);
});
