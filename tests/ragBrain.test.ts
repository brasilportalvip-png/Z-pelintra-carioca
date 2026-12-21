import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  auditBrain,
  deepQuery,
  deleteBook,
  exportMemory,
  importMemory,
  ingestBatch,
  ingestBook,
  loadBookChunks,
  loadCatalog,
  loadGraph,
} from '../serverlib/services/ragService.js';
import { RELIGIOUS_AREAS } from '../src/types/rag.js';

const RAG_DIR = path.resolve(process.cwd(), 'data', 'rag-brain');
const BACKUP_DIR = path.resolve(process.cwd(), 'data', '.rag-brain-test-backup');

function copyDirRecursive(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirRecursive(srcPath, destPath);
    else fs.copyFileSync(srcPath, destPath);
  }
}

describe('Cérebro Central de Conhecimento Religioso — RAG Avançado', () => {
  let hadExistingDir = false;

  beforeAll(() => {
    hadExistingDir = fs.existsSync(RAG_DIR);
    if (fs.existsSync(BACKUP_DIR)) {
      fs.rmSync(BACKUP_DIR, { recursive: true, force: true });
    }
    if (hadExistingDir) {
      copyDirRecursive(RAG_DIR, BACKUP_DIR);
      fs.rmSync(RAG_DIR, { recursive: true, force: true });
    }
  });

  afterAll(() => {
    if (fs.existsSync(RAG_DIR)) {
      fs.rmSync(RAG_DIR, { recursive: true, force: true });
    }
    if (hadExistingDir && fs.existsSync(BACKUP_DIR)) {
      copyDirRecursive(BACKUP_DIR, RAG_DIR);
      fs.rmSync(BACKUP_DIR, { recursive: true, force: true });
    }
  });

  it('exposes the exact 17 religious knowledge areas', () => {
    expect(RELIGIOUS_AREAS).toHaveLength(17);
    expect(RELIGIOUS_AREAS).toContain('Umbanda');
    expect(RELIGIOUS_AREAS).toContain('Catolicismo');
    expect(RELIGIOUS_AREAS).toContain('Budismo');
    expect(RELIGIOUS_AREAS).toContain('Simbolismo e práticas culturais');
  });

  it('ingests multiple books across distinct traditions without erasing previous books', async () => {
    const batch1 = await ingestBatch(
      [
        {
          title: 'Fundamentos da Umbanda Teste',
          author: 'Autor Umbandista',
          edition: '1ª ed.',
          tradition: 'Umbanda',
          sourceKind: 'obra_integral',
          epistemicDefault: 'interpretacao_tradicao',
          content:
            'Capítulo 1 - A Linha da Malandragem\n[Página 1]\nNa Umbanda, a caridade, a justiça e a ancestralidade orientam os trabalhos de Zé Pelintra na Lapa e no Rio de Janeiro. A vela, o chapéu e o baralho funcionam como símbolos culturais.',
        },
        {
          title: 'Tradição Budista Teste',
          author: 'Autor Budista',
          tradition: 'Budismo',
          sourceKind: 'obra_integral',
          epistemicDefault: 'expressao_autor',
          content:
            'Capítulo 1 - Karma e Compaixão\n[Página 1]\nNo Budismo, o karma, o dharma e a compaixão conduzem à superação do samsara e à busca do nirvana. A meditação e o lótus são símbolos recorrentes de sabedoria e verdade.',
        },
      ],
      'lote_teste_1'
    );

    expect(batch1.errors).toHaveLength(0);
    expect(batch1.processed).toHaveLength(2);
    expect(loadCatalog()).toHaveLength(2);

    const batch2 = await ingestBatch(
      [
        {
          title: 'Doutrina Católica Teste',
          author: 'Autor Católico',
          tradition: 'Catolicismo',
          sourceKind: 'obra_integral',
          epistemicDefault: 'interpretacao_academica',
          content:
            'Capítulo 1 - Graça e Caridade\n[Página 1]\nNo Catolicismo, a graça, a salvação, o sacramento e a caridade ocupam papel central na tradição de Roma e Jerusalém. A cruz, o pão e o vinho expressam a aliança e a redenção.',
        },
      ],
      'lote_teste_2'
    );

    expect(batch2.errors).toHaveLength(0);
    expect(loadCatalog()).toHaveLength(3);
  });

  it('never marks a summary_only upload as fully ingested or verified', async () => {
    const res = await ingestBook({
      title: 'Resumo de Obra Espirita Teste',
      author: 'Compilador',
      tradition: 'Espiritismo',
      sourceKind: 'resumo',
      content:
        'Resumo breve sobre reencarnação, perispírito e caridade no Espiritismo, citando evolução espiritual e livre-arbítrio apenas como síntese.',
    });

    expect(res.book.status).toBe('summary_only');
    expect(res.book.status).not.toBe('ingested');
    expect(res.book.status).not.toBe('verified');
    expect(res.book.uninterpretableNotes.some((n) => n.toLowerCase().includes('resumo'))).toBe(true);
  });

  it('detects missing page gaps and OCR quality warnings', async () => {
    const pageGapRes = await ingestBook({
      title: 'Obra com Lacuna de Página',
      author: 'Pesquisador',
      tradition: 'História das religiões',
      sourceKind: 'obra_integral',
      content:
        'Capítulo 1\n[Página 1]\nIntrodução histórica ao templo e aos rituais antigos de Alexandria.\n[Página 3]\nContinuação saltando a página dois sobre justiça e profecia.',
    });

    expect(pageGapRes.book.missingPages).toContain(2);
    expect(pageGapRes.book.status).toBe('partial');

    const ocrRes = await ingestBook({
      title: 'Texto com OCR Ruim',
      author: 'Digitalização',
      tradition: 'Mitologias',
      sourceKind: 'obra_integral',
      content:
        'Capítulo 1\n' +
        'Trecho com caracteres corrompidos \uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD ' +
        '1234567890 @@@###$$$%%%&&& ***+++=== \uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD',
    });

    expect(ocrRes.book.ocrWarnings.length).toBeGreaterThan(0);
    expect(ocrRes.book.status).toBe('needs_ocr');
  });

  it('detects exact SHA-256 duplicates and records cross-tradition divergent links', async () => {
    const exactContent =
      'Capítulo 1 - A Linha da Malandragem\n[Página 1]\nNa Umbanda, a caridade, a justiça e a ancestralidade orientam os trabalhos de Zé Pelintra na Lapa e no Rio de Janeiro. A vela, o chapéu e o baralho funcionam como símbolos culturais.';

    const dupSameTitle = await ingestBook({
      title: 'Fundamentos da Umbanda Teste',
      tradition: 'Umbanda',
      content: exactContent,
    });
    expect(dupSameTitle.isDuplicate).toBe(true);

    const dupOtherTitle = await ingestBook({
      title: 'Cópia com Título Diferente',
      tradition: 'Umbanda',
      content: exactContent,
    });
    expect(dupOtherTitle.isDuplicate).toBe(true);
    expect(dupOtherTitle.book.duplicateOf).toBeTruthy();

    const graph = loadGraph();
    expect(
      graph.crossReferences.some(
        (ref) =>
          ref.relation === 'divergente_comparavel' &&
          ((ref.sourceTradition === 'Umbanda' && ref.targetTradition === 'Catolicismo') ||
            (ref.sourceTradition === 'Catolicismo' && ref.targetTradition === 'Umbanda'))
      )
    ).toBe(true);
  });

  it('separates traditions and epistemic layers in deepQuery with traceable citations and gap reporting', async () => {
    const result = await deepQuery({
      query: 'caridade e simbolo em diferentes tradicoes termo_inexistente_xyz',
      limit: 10,
      useAiSynthesis: false,
    });

    expect(result.hits.length).toBeGreaterThanOrEqual(2);
    expect(result.byTradition.length).toBeGreaterThanOrEqual(2);
    expect(result.crossComparisons.length).toBeGreaterThanOrEqual(1);
    expect(result.hits.every((h) => h.citationLabel.includes('|') && h.citationLabel.startsWith('['))).toBe(true);
    expect(result.knowledgeGaps.some((g) => g.includes('inexistente') && g.includes('xyz'))).toBe(true);
    expect(result.epistemicBreakdown.inferenciaIa).toBeNull();
  });

  it('audits the brain and supports non-destructive exportMemory/importMemory merge', async () => {
    const audit = auditBrain();
    expect(audit.totalBooks).toBeGreaterThanOrEqual(6);
    expect(audit.summaryOnlyBooks.length).toBeGreaterThanOrEqual(1);
    expect(audit.duplicateGroups.length).toBeGreaterThanOrEqual(1);
    expect(audit.missingPagesIssues.length).toBeGreaterThanOrEqual(1);
    expect(audit.ocrIssues.length).toBeGreaterThanOrEqual(1);
    expect(audit.traditionsEmpty.length).toBeLessThan(17);
    expect(audit.errors).toHaveLength(0);

    const exported = exportMemory();
    expect(exported.schemaVersion).toBe('1.0');
    expect(exported.catalog.length).toBe(audit.totalBooks);

    // Delete a unique book (no identical SHA-256 copy left) and re-import bundle to confirm non-destructive restore & duplicate skip
    const targetBook = exported.catalog.find((b) => b.tradition === 'Catolicismo')!;
    expect(targetBook).toBeDefined();
    expect(deleteBook(targetBook.bookId)).toBe(true);
    expect(loadCatalog().length).toBe(exported.catalog.length - 1);

    const importRes = importMemory(exported);
    expect(importRes.importedBooks).toBe(1);
    expect(importRes.skippedDuplicates).toBe(exported.catalog.length - 1);
    expect(importRes.totalCatalogBooks).toBe(exported.catalog.length);
  });

  it('rejects path traversal identifiers safely', () => {
    expect(() => deleteBook('../etc/passwd')).toThrow();
    expect(() => loadBookChunks('../secret')).toThrow();
  });
});
