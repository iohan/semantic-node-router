/**
 * Vector similarity utilities for semantic routing
 * Implements cosine similarity and related vector operations
 */

/**
 * Calculate the dot product of two vectors
 * @param vecA - First vector
 * @param vecB - Second vector
 * @returns The dot product (sum of element-wise products)
 * @throws Error if vectors have different lengths
 */
export function dotProduct(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error(`Vectors must have the same length. Got ${vecA.length} and ${vecB.length}`);
  }

  let sum = 0;
  for (let i = 0; i < vecA.length; i++) {
    sum += vecA[i] * vecB[i];
  }
  return sum;
}

/**
 * Calculate the magnitude (L2 norm) of a vector
 * @param vec - The vector
 * @returns The magnitude (square root of sum of squares)
 */
export function magnitude(vec: number[]): number {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) {
    sum += vec[i] * vec[i];
  }
  return Math.sqrt(sum);
}

/**
 * Normalize a vector to unit length
 * @param vec - The vector to normalize
 * @returns A new normalized vector (length 1)
 */
export function normalize(vec: number[]): number[] {
  const mag = magnitude(vec);
  if (mag === 0) {
    return vec.slice(); // Return copy of zero vector
  }
  return vec.map(v => v / mag);
}

/**
 * Calculate cosine similarity between two vectors
 * Returns a value between -1 and 1, where:
 * - 1 means vectors point in the same direction (identical)
 * - 0 means vectors are orthogonal (unrelated)
 * - -1 means vectors point in opposite directions
 *
 * @param vecA - First vector
 * @param vecB - Second vector
 * @returns Cosine similarity score
 * @throws Error if vectors have different lengths
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error(`Vectors must have the same length. Got ${vecA.length} and ${vecB.length}`);
  }

  const dot = dotProduct(vecA, vecB);
  const magA = magnitude(vecA);
  const magB = magnitude(vecB);

  // Handle zero vectors
  if (magA === 0 || magB === 0) {
    return 0;
  }

  return dot / (magA * magB);
}

/**
 * Calculate cosine similarity between one query vector and multiple vectors
 * This is more efficient than calling cosineSimilarity multiple times
 *
 * @param query - Query vector
 * @param vectors - Array of vectors to compare against
 * @returns Array of similarity scores
 */
export function cosineSimilarityBatch(
  query: number[],
  vectors: number[][]
): number[] {
  const queryMag = magnitude(query);

  // Handle zero query vector
  if (queryMag === 0) {
    return vectors.map(() => 0);
  }

  return vectors.map(vec => {
    if (vec.length !== query.length) {
      throw new Error(`All vectors must have the same length as query. Query: ${query.length}, Vector: ${vec.length}`);
    }

    const dot = dotProduct(query, vec);
    const vecMag = magnitude(vec);

    // Handle zero vector
    if (vecMag === 0) {
      return 0;
    }

    return dot / (queryMag * vecMag);
  });
}

/**
 * Calculate cosine similarity between normalized vectors
 * Much faster than regular cosineSimilarity since magnitudes are already 1
 * IMPORTANT: Both vectors must be pre-normalized (unit length)
 *
 * @param vecA - First normalized vector
 * @param vecB - Second normalized vector
 * @returns Cosine similarity score (just the dot product)
 * @throws Error if vectors have different lengths
 */
export function cosineSimilarityNormalized(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error(`Vectors must have the same length. Got ${vecA.length} and ${vecB.length}`);
  }

  // For normalized vectors, cosine similarity is just the dot product
  return dotProduct(vecA, vecB);
}

/**
 * Calculate cosine similarity between one normalized query vector and multiple normalized vectors
 * Optimized version that assumes all vectors are pre-normalized to unit length
 *
 * @param query - Normalized query vector
 * @param vectors - Array of normalized vectors to compare against
 * @returns Array of similarity scores
 */
export function cosineSimilarityBatchNormalized(
  query: number[],
  vectors: number[][]
): number[] {
  return vectors.map(vec => {
    if (vec.length !== query.length) {
      throw new Error(`All vectors must have the same length as query. Query: ${query.length}, Vector: ${vec.length}`);
    }

    // For normalized vectors, cosine similarity is just the dot product
    return dotProduct(query, vec);
  });
}
