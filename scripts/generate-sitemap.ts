import fs from 'fs';
import path from 'path';
import { SITE_URL } from '../src/data/seo.js';
import { GUIAS, type Guia } from './guias.js';

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

const UPDATED = '2026-12-23';

// Só páginas abertas, com conteúdo de verdade.
const PUBLIC_ROUTES: SitemapEntry[] = [
  { loc: '/', lastmod: UPDATED, changefreq: 'daily', priority: 1.0 },
  { loc: '/guia', lastmod: UPDATED, changefreq: 'weekly', priority: 0.9 },
  ...GUIAS.map((g): SitemapEntry => ({ loc: `/guia/${g.slug}`, lastmod: UPDATED, changefreq: 'monthly', priority: 0.8 })),
  { loc: '/cerebro', lastmod: UPDATED, changefreq: 'weekly', priority: 0.5 },
  { loc: '/privacidade', lastmod: UPDATED, changefreq: 'monthly', priority: 0.3 },
  { loc: '/termos', lastmod: UPDATED, changefreq: 'monthly', priority: 0.3 },
  { loc: '/excluir-conta', lastmod: UPDATED, changefreq: 'monthly', priority: 0.2 },
];

export function generateSitemapXml(): string {
  const xmlEntries = PUBLIC_ROUTES.map((route) => `  <url>
    <loc>${SITE_URL}${route.loc}</loc>
    <lastmod>${route.lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority.toFixed(1)}</priority>
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>`;
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

const page = (o: { url: string; titulo: string; descricao: string; corpo: string; dados: unknown[] }) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.titulo)}</title>
<meta name="description" content="${esc(o.descricao)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${o.url}">
<meta name="theme-color" content="#8B0000">
<link rel="icon" type="image/png" href="/pwa-192x192.png">
<meta property="og:locale" content="pt_BR">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Zé Pelintra Carioca">
<meta property="og:url" content="${o.url}">
<meta property="og:title" content="${esc(o.titulo)}">
<meta property="og:description" content="${esc(o.descricao)}">
<meta property="og:image" content="${SITE_URL}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
${o.dados.map((d) => `<script type="application/ld+json">${json(d)}</script>`).join('\n')}
<link rel="stylesheet" href="/guia.css">
</head>
<body>
<header><a class="marca" href="/"><img src="/apple-touch-icon.png" alt="" width="40" height="40">Zé Pelintra Carioca</a><nav><a href="/guia">Guias</a><a class="botao" href="/auth?tab=register">Criar conta</a></nav></header>
<main>
${o.corpo}
</main>
<footer><a href="/">Início</a><a href="/guia">Guias</a><a href="/privacidade">Privacidade e cookies</a><a href="/termos">Termos de Uso e contato</a><p>Portal Vip Brasil. Orientação espiritual e entretenimento, com respeito a todas as crenças.</p></footer>
</body>
</html>
`;

const trail = (steps: Array<[string, string]>) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

export function guiaHtml(g: Guia): string {
  const url = `${SITE_URL}/guia/${g.slug}`;
  const at = GUIAS.indexOf(g);
  const next = [1, 2, 3].map((n) => GUIAS[(at + n) % GUIAS.length]);
  const corpo = `<p class="trilha"><a href="/">Início</a> › <a href="/guia">Guias</a></p>
<h1>${esc(g.h1)}</h1>
<p class="chamada">${esc(g.chamada)}</p>
${g.partes.map((s) => `<h2>${esc(s.t)}</h2>\n${s.p.map((p) => `<p>${esc(p)}</p>`).join('\n')}${s.lista ? `\n<ul>${s.lista.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}`).join('\n')}
<p class="acao"><a class="botao" href="/auth?tab=register">${esc(g.botao)}</a></p>
<h2>Perguntas que sempre aparecem</h2>
${g.perguntas.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}
<h2>Continue lendo</h2>
<ul class="mais">${next.map((n) => `<li><a href="/guia/${n.slug}">${esc(n.h1)}</a></li>`).join('')}</ul>`;
  return page({
    url, titulo: g.titulo, descricao: g.descricao, corpo,
    dados: [
      trail([['Início', `${SITE_URL}/`], ['Guias', `${SITE_URL}/guia`], [g.h1, url]]),
      { '@context': 'https://schema.org', '@type': 'Article', headline: g.titulo, description: g.descricao, inLanguage: 'pt-BR', dateModified: UPDATED, image: `${SITE_URL}/og.jpg`, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Portal Vip Brasil' }, publisher: { '@type': 'Organization', name: 'Portal Vip Brasil' } },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.perguntas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  });
}

export function indiceHtml(): string {
  const url = `${SITE_URL}/guia`;
  return page({
    url,
    titulo: 'Guias de tarot, búzios, Ifá, umbanda e numerologia | Zé Pelintra Carioca',
    descricao: 'Guias simples sobre Zé Pelintra, tarot, búzios, baralho cigano, os 256 odùs, anjo da guarda, fases da lua, Exus e Pombagiras.',
    corpo: `<h1>Guias da casa</h1>
<p class="chamada">Quer entender antes de jogar? Senta aí que o Zé explica, sem enrolação.</p>
<ul class="cartoes">${GUIAS.map((g) => `<li><a href="/guia/${g.slug}"><strong>${esc(g.h1)}</strong><span>${esc(g.descricao)}</span></a></li>`).join('\n')}</ul>`,
    dados: [trail([['Início', `${SITE_URL}/`], ['Guias', url]])],
  });
}

const publicDir = path.resolve(process.cwd(), 'public');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), generateSitemapXml(), 'utf-8');
fs.mkdirSync(path.join(publicDir, 'guia'), { recursive: true });
fs.writeFileSync(path.join(publicDir, 'guia.html'), indiceHtml(), 'utf-8');
for (const g of GUIAS) fs.writeFileSync(path.join(publicDir, 'guia', `${g.slug}.html`), guiaHtml(g), 'utf-8');
console.log(`[generate-sitemap] ${PUBLIC_ROUTES.length} páginas no sitemap, ${GUIAS.length} guias.`);
