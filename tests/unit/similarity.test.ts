import { describe, it, expect } from 'vitest';
import {
  cosineSimilarity,
  cosineSimilarityBatch,
  dotProduct,
  magnitude,
  normalize,
} from '../../src/core/similarity.js';

describe('dotProduct', () => {
  it('should calculate dot product correctly', () => {
    expect(dotProduct([1, 2, 3], [4, 5, 6])).toBe(32); // 1*4 + 2*5 + 3*6 = 32
  });

  it('should handle zero vectors', () => {
    expect(dotProduct([0, 0, 0], [1, 2, 3])).toBe(0);
  });

  it('should throw for vectors of different lengths', () => {
    expect(() => dotProduct([1, 2], [1, 2, 3])).toThrow('Vectors must have the same length');
  });
});

describe('magnitude', () => {
  it('should calculate magnitude correctly', () => {
    expect(magnitude([3, 4])).toBe(5); // sqrt(9 + 16) = 5
  });

  it('should handle zero vector', () => {
    expect(magnitude([0, 0, 0])).toBe(0);
  });

  it('should handle unit vector', () => {
    expect(magnitude([1, 0, 0])).toBe(1);
  });

  it('should handle negative values', () => {
    expect(magnitude([-3, -4])).toBe(5);
  });
});

describe('normalize', () => {
  it('should normalize vector to unit length', () => {
    const result = normalize([3, 4]);
    expect(magnitude(result)).toBeCloseTo(1.0);
    expect(result[0]).toBeCloseTo(0.6);
    expect(result[1]).toBeCloseTo(0.8);
  });

  it('should handle zero vector without crashing', () => {
    const result = normalize([0, 0, 0]);
    expect(result).toEqual([0, 0, 0]);
  });

  it('should not modify already normalized vector significantly', () => {
    const unitVec = [1, 0, 0];
    const result = normalize(unitVec);
    expect(result).toEqual(unitVec);
  });
});

describe('cosineSimilarity', () => {
  it('should return 1 for identical vectors', () => {
    const vec = [1, 2, 3];
    expect(cosineSimilarity(vec, vec)).toBeCloseTo(1.0);
  });

  it('should return 1 for scaled identical vectors', () => {
    expect(cosineSimilarity([1, 2, 3], [2, 4, 6])).toBeCloseTo(1.0);
  });

  it('should return 0 for orthogonal vectors', () => {
    expect(cosineSimilarity([1, 0, 0], [0, 1, 0])).toBeCloseTo(0.0);
  });

  it('should return -1 for opposite vectors', () => {
    expect(cosineSimilarity([1, 0, 0], [-1, 0, 0])).toBeCloseTo(-1.0);
  });

  it('should handle zero vectors', () => {
    expect(cosineSimilarity([0, 0, 0], [1, 2, 3])).toBe(0);
    expect(cosineSimilarity([1, 2, 3], [0, 0, 0])).toBe(0);
  });

  it('should calculate correct similarity for arbitrary vectors', () => {
    const vecA = [1, 2, 3];
    const vecB = [4, 5, 6];
    const similarity = cosineSimilarity(vecA, vecB);
    // Expected: (1*4 + 2*5 + 3*6) / (sqrt(14) * sqrt(77))
    expect(similarity).toBeCloseTo(0.9746);
  });

  it('should throw for vectors of different lengths', () => {
    expect(() => cosineSimilarity([1, 2], [1, 2, 3])).toThrow('Vectors must have the same length');
  });
});

describe('cosineSimilarityBatch', () => {
  it('should calculate similarities for multiple vectors', () => {
    const query = [1, 0, 0];
    const vectors = [
      [1, 0, 0], // identical
      [0, 1, 0], // orthogonal
      [-1, 0, 0], // opposite
    ];

    const results = cosineSimilarityBatch(query, vectors);

    expect(results).toHaveLength(3);
    expect(results[0]).toBeCloseTo(1.0);
    expect(results[1]).toBeCloseTo(0.0);
    expect(results[2]).toBeCloseTo(-1.0);
  });

  it('should handle zero query vector', () => {
    const query = [0, 0, 0];
    const vectors = [[1, 2, 3], [4, 5, 6]];

    const results = cosineSimilarityBatch(query, vectors);

    expect(results).toEqual([0, 0]);
  });

  it('should handle zero vectors in batch', () => {
    const query = [1, 2, 3];
    const vectors = [[0, 0, 0], [1, 2, 3]];

    const results = cosineSimilarityBatch(query, vectors);

    expect(results[0]).toBe(0);
    expect(results[1]).toBeCloseTo(1.0);
  });

  it('should throw if vectors have different length than query', () => {
    const query = [1, 2, 3];
    const vectors = [[1, 2], [1, 2, 3]];

    expect(() => cosineSimilarityBatch(query, vectors)).toThrow('All vectors must have the same length as query');
  });

  it('should produce same results as individual calls', () => {
    const query = [1, 2, 3];
    const vectors = [
      [4, 5, 6],
      [7, 8, 9],
      [1, 1, 1],
    ];

    const batchResults = cosineSimilarityBatch(query, vectors);
    const individualResults = vectors.map(vec => cosineSimilarity(query, vec));

    for (let i = 0; i < batchResults.length; i++) {
      expect(batchResults[i]).toBeCloseTo(individualResults[i]);
    }
  });
});
