import { readFileSync } from 'fs';
import { expect, it } from 'vitest';

it('o site reconhece o app da Play Store', () => {
  const [link] = JSON.parse(readFileSync('public/.well-known/assetlinks.json', 'utf8'));
  expect(link.relation).toContain('delegate_permission/common.handle_all_urls');
  expect(link.target).toMatchObject({ namespace: 'android_app', package_name: 'com.portalvipbrasil.zepelintra' });
  expect(link.target.sha256_cert_fingerprints.length).toBeGreaterThan(0);
  for (const f of link.target.sha256_cert_fingerprints) expect(f).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});
