/** Título e descrição de cada página, para o Google e para a aba do navegador. */
export const SITE_URL = 'https://z-pelintra-carioca.vercel.app';
export interface PageSeo { title: string; description: string; index: boolean }

export const HOME_SEO: PageSeo = {
  title: 'Zé Pelintra Carioca | Consulta Espiritual, Caminhos, Amor e Proteção',
  description: 'Converse com Zé Pelintra Carioca e consulte tarot, búzios, baralho cigano, Ifá, numerologia, cabala e astrologia. Papo reto sobre amor, trabalho e caminhos.',
  index: true,
};

export const PAGE_SEO: Record<string, PageSeo> = {
  '/': HOME_SEO,
  '/cerebro': { title: 'Cérebro: os livros da casa | Zé Pelintra Carioca', description: 'Os livros que servem de base às consultas de Zé Pelintra Carioca: Ifá, orixás, Exu e Pombagira, Jurema, ebós e oráculos.', index: true },
  '/privacidade': { title: 'Privacidade e cookies | Zé Pelintra Carioca', description: 'Quais dados o portal Zé Pelintra Carioca guarda, para que servem, como funcionam os cookies e como excluir a sua conta (LGPD).', index: true },
  '/termos': { title: 'Termos de Uso | Zé Pelintra Carioca', description: 'Regras de uso do portal Zé Pelintra Carioca: créditos, pagamentos, consultas, agrados e responsabilidades.', index: true },
  '/auth': { title: 'Entrar ou criar conta | Zé Pelintra Carioca', description: 'Entre no portal Zé Pelintra Carioca ou crie a sua conta.', index: false },
  '/chat': { title: 'Chat com Seu Zé | Zé Pelintra Carioca', description: 'Converse com Zé Pelintra Carioca.', index: false },
  '/dashboard': { title: 'Painel | Zé Pelintra Carioca', description: 'Seus créditos e atalhos.', index: false },
  '/readings': { title: 'Oráculos | Zé Pelintra Carioca', description: 'Todos os jogos da casa.', index: false },
  '/pombagiras': { title: 'Falange e Guardiões | Zé Pelintra Carioca', description: 'Zé Pelintra, Pombagiras, Exus e povo cigano.', index: false },
  '/compatibility': { title: 'Sintonia Amorosa | Zé Pelintra Carioca', description: 'Compatibilidade entre duas pessoas.', index: false },
  '/diary': { title: 'Diário Espiritual | Zé Pelintra Carioca', description: 'Seu caderno particular.', index: false },
  '/library': { title: 'Biblioteca | Zé Pelintra Carioca', description: 'Ervas, velas, salmos e fundamentos.', index: false },
  '/credits': { title: 'Créditos e Planos | Zé Pelintra Carioca', description: 'Planos de créditos do portal.', index: false },
  '/admin': { title: 'Administração | Zé Pelintra Carioca', description: 'Área do administrador.', index: false },
};
export const seoFor = (path: string): PageSeo => PAGE_SEO[path] || HOME_SEO;

const attr = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** O index.html com o título, a descrição e o endereço da página certa. */
export function headFor(html: string, path: string): string {
  const seo = seoFor(path);
  const url = `${SITE_URL}${path}`;
  const meta = (key: string, value: string) => (doc: string) =>
    doc.replace(new RegExp(`(<meta\\s+${key}\\s+content=")[^"]*(")`), (_m, a, b) => a + attr(value) + b);
  return [
    (d: string) => d.replace(/<title>[^<]*<\/title>/, () => `<title>${attr(seo.title)}</title>`),
    (d: string) => d.replace(/(<link rel="canonical" href=")[^"]*(")/, (_m, a, b) => a + url + b),
    meta('name="description"', seo.description),
    meta('name="robots"', seo.index ? 'index, follow' : 'noindex, follow'),
    meta('property="og:url"', url),
    meta('property="og:title"', seo.title),
    meta('property="og:description"', seo.description),
    meta('name="twitter:title"', seo.title),
    meta('name="twitter:description"', seo.description),
  ].reduce((d, f) => f(d), html);
}
