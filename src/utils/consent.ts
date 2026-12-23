/** Escolha de cookies: 'all' liga a contagem de visitas; 'needed' deixa só o necessário. */
export type CookieChoice = 'all' | 'needed';
const KEY = 'ze_cookies';
const ASK = 'ze-cookies-abrir';
const CHANGED = 'ze-cookies-mudou';

export function cookieChoice(): CookieChoice | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'all' || v === 'needed' ? v : null;
  } catch {
    return null;
  }
}

export function setCookieChoice(choice: CookieChoice): void {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // navegação privada: vale só nesta visita
  }
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: choice }));
}

export const openCookieNotice = () => window.dispatchEvent(new Event(ASK));

const listen = (name: string, run: (e: Event) => void) => {
  window.addEventListener(name, run);
  return () => window.removeEventListener(name, run);
};
export const onCookieAsk = (run: () => void) => listen(ASK, run);
export const onCookieChange = (run: (choice: CookieChoice) => void) => listen(CHANGED, (e) => run((e as CustomEvent).detail));
