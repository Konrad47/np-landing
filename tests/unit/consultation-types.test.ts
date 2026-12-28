import { describe, expect, it } from 'vitest';
import { durationLabel, priceLabel, typeLabel } from '@/booking/consultation-types';

describe('consultation type labels', () => {
  it('shows the price from grosze in złote, without decimals when whole, and the duration', () => {
    const prices: [number, string][] = [
      [200, '2\u00a0zł'],
      [15000, '150\u00a0zł'],
      [1250, '12,50\u00a0zł'],
      [15050, '150,50\u00a0zł'],
      [0, 'bezpłatnie'],
    ];
    for (const [grosze, label] of prices) expect(priceLabel(grosze)).toBe(label);
    expect(durationLabel(50)).toBe('50 min');
    expect(typeLabel({ minutes: 50, price: 200 })).toBe('50 min · 2\u00a0zł');
  });
});
