import { describe, it, expect } from 'vitest';
import {
  MODEL_CHAIN,
  runtimeModelChain,
  buildGenerationConfig,
  isThinkingConfigRejected,
  THINKING_HEADROOM_TOKENS,
} from '../serverlib/services/geminiService.js';

describe('Chat da entidade — resposta da IA não pode vir vazia', () => {
  it('pede raciocínio LOW e dá folga no limite para o raciocínio não engolir a resposta', () => {
    const config: any = buildGenerationConfig('sistema', 0.8, 1800, true);
    expect(config.thinkingConfig).toEqual({ thinkingLevel: 'LOW' });
    expect(config.maxOutputTokens).toBe(1800 + THINKING_HEADROOM_TOKENS);
    expect(config.maxOutputTokens).toBeGreaterThan(6000);
  });

  it('consegue montar a chamada sem thinkingConfig quando o modelo não aceita', () => {
    const config: any = buildGenerationConfig('sistema', 0.8, 1800, false);
    expect(config.thinkingConfig).toBeUndefined();
    expect(isThinkingConfigRejected(400, 'INVALID_ARGUMENT: thinking_level is not supported')).toBe(true);
    expect(isThinkingConfigRejected(400, 'API key not valid')).toBe(false);
  });

  it('mantém os modelos padrão como rede de segurança mesmo com variável errada na Vercel', () => {
    const chain = runtimeModelChain();
    expect(chain.slice(0, 3)).toEqual(MODEL_CHAIN);
    expect(chain).toContain('gemini-3.5-flash');
    expect(new Set(chain).size).toBe(chain.length);
  });
});
