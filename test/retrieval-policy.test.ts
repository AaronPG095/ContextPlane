import { describe, it, expect } from 'vitest';
import { RETRIEVAL_POLICIES, selectRetrievalPolicy } from '../src/tools/retrieval-policy.js';

describe('Offline retrieval policy replay (v4.0)', () => {
  it('selects deterministic policy by task type and budget', () => {
    expect(selectRetrievalPolicy('lookup', 10000).name).toBe('lexical_tight');
    expect(selectRetrievalPolicy('explore', 2000).name).toBe('lexical_tight');
    expect(selectRetrievalPolicy('explore', 6000).name).toBe('hybrid_balanced');
    expect(selectRetrievalPolicy('impact', 10000).name).toBe('graph_deep');
    expect(Object.keys(RETRIEVAL_POLICIES)).toEqual([
      'lexical_tight',
      'hybrid_balanced',
      'graph_deep',
    ]);
  });
});
