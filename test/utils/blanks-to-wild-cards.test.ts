import { describe, expect, it } from 'vitest';

import { blanksToWildCards, WILD_CARD } from '../../src';

describe('blanksToWildCards()', () => {
  it('should replace empty slots by wild cards', () => {
    expect(blanksToWildCards(['1', '2', '3'], 6)).toStrictEqual(['1', '2', '3', WILD_CARD, WILD_CARD, WILD_CARD]);
  });
});
