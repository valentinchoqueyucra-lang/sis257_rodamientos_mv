import { decimalTransformer, round2 } from './transformers';

describe('transformers', () => {
  it('round2 redondea a 2 decimales', () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });

  it('decimalTransformer convierte string numérico a number', () => {
    expect(decimalTransformer.from('12.50')).toBe(12.5);
    expect(decimalTransformer.from(null)).toBeNull();
  });
});
