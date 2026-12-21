import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

// Google Play → Segurança dos dados: link público para pedir a exclusão da conta.
describe('página pública de exclusão de conta (/excluir-conta)', () => {
  const html = fs.readFileSync('public/excluir-conta.html', 'utf8');

  it('mostra o nome do app, os passos, o pedido por e-mail e o que é apagado/guardado', () => {
    expect(html).toContain('Reino de Maria Padilha Rainha das 7 Encruzilhadas');
    expect(html).toContain('Excluir sua conta');
    expect(html).toContain('QUERO_EXCLUIR_MINHA_CONTA');
    expect(html).toMatch(/mailto:brasilportalvip@gmail\.com\?subject=/);
    expect(html).toContain('O que é apagado');
    expect(html).toContain('O que fica guardado e por quanto tempo');
  });

  it('o endereço /excluir-conta abre a página (antes da regra que manda tudo para o app)', () => {
    const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
    expect(vercel.rewrites[0]).toEqual({ source: '/excluir-conta', destination: '/excluir-conta.html' });
  });
});

describe('Política de Privacidade em página simples (/politica-de-privacidade) para o Google Play', () => {
  it('abre sem depender do app e traz o controlador, os dados, a retenção e o link de exclusão', () => {
    const html = fs.readFileSync('public/politica-de-privacidade.html', 'utf8');
    expect(html).toContain('Política de Privacidade');
    expect(html).toContain('Portal Vip Brasil');
    expect(html).toContain('Dados Pessoais Coletados');
    expect(html).toContain('href="/excluir-conta"');
    const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
    expect(vercel.rewrites[1]).toEqual({ source: '/politica-de-privacidade', destination: '/politica-de-privacidade.html' });
    expect(vercel.rewrites.at(-1).source).toBe('/((?!api/).*)');
  });
});
