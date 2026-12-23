import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { seoFor, SITE_URL } from '../data/seo.js';

/** Troca título, descrição e endereço oficial quando a pessoa muda de tela. */
export const PageHead: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const seo = seoFor(pathname);
    const set = (selector: string, name: string, value: string) => document.head.querySelector(selector)?.setAttribute(name, value);
    document.title = seo.title;
    set('meta[name="description"]', 'content', seo.description);
    set('meta[name="robots"]', 'content', seo.index ? 'index, follow' : 'noindex, follow');
    set('link[rel="canonical"]', 'href', `${SITE_URL}${pathname}`);
    set('meta[property="og:url"]', 'content', `${SITE_URL}${pathname}`);
    set('meta[property="og:title"]', 'content', seo.title);
    set('meta[property="og:description"]', 'content', seo.description);
  }, [pathname]);
  return null;
};
