import { afterAll, beforeAll, expect, it } from 'vitest';
import * as cloud from '../serverlib/services/ragCloud.js';
import { getBookContext, oracleBookQuestions } from '../serverlib/services/bookContextService.js';
import { ifaOdu } from '../src/oraculos/ifaEngine.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';

const LIVRO = [
  '# Òfún Méjì (Ofun Meji)\n\nAbertura do Méjì, texto do odù duplo.\n',
  '# 4. O que Òfún Méjì diz na consulta\n\nMEJI-CONSULTA fala do odù duplo na consulta.\n',
  '# 8. Trabalhos de Òfún Méjì\n\nMEJI-TRABALHO do odù duplo com oferenda.\n',
  '# 9. Resumo para a leitura\n\nMEJI-RESUMO do odù duplo para a leitura.\n',
  '# Òfún Ogbè (Ofunlogbe)\n\n## Abertura\n\nABERTURA-CERTA do odù composto nesta casa.\n',
  '# Título perdido no meio do capítulo\n\n## 2. O que Òfún Ogbè diz na consulta\n\nCONSULTA-CERTA do odù composto na mesa.\n',
  '## 3. Preceitos\n\nPRECEITO-CERTO do odù composto para guardar.\n',
  '## 4. Itans\n\nITAN-CERTO do odù composto contado aqui.\n',
  '## 5. Trabalhos\n\nEBO-CERTO do odù composto com um bode a Exu.\n',
  '## 6. Resumo para a leitura\n\nRESUMO-CERTO do odù composto para a leitura.\n',
  '# Òfún Ọ̀yẹ̀kú (Ofun Yeku)\n\n## 2. O que Òfún Ọ̀yẹ̀kú diz na consulta\n\nPROXIMO-ERRADO é de outro odù.\n',
].join('\n');

beforeAll(async () => {
  cloud.__useCloudForTests(fakeFirestore());
  await cloud.cloudIngest([{ title: 'Ifá', author: 'Flavio', tradition: 'Umbanda', content: LIVRO }]);
  await cloud.cloudPrepare();
});
afterAll(() => cloud.__useCloudForTests(null));

it('traz o capítulo inteiro do odù que saiu, com ebó e preceito, e nada do vizinho', async () => {
  const text = await getBookContext(oracleBookQuestions({ ifa: ifaOdu(15, 0) } as any, 'qual o ebó e um itan deste odù?'));
  for (const parte of ['ABERTURA', 'CONSULTA', 'PRECEITO', 'ITAN', 'EBO', 'RESUMO']) expect(text).toContain(`${parte}-CERT`);
  expect(text).not.toMatch(/MEJI-|PROXIMO-ERRADO/);
});
