import { BaseEncoder as BaseEncoderType } from '../types/encoder.types.js';

/**
 * Abstract base class for all encoders
 * Encoders convert text into embedding vectors for semantic comparison
 */
export abstract class BaseEncoder implements BaseEncoderType {
  abstract name: string;
  abstract scoreThreshold: number;

  /**
   * Encode one or more texts into embedding vectors
   * @param texts - Single text string or array of texts
   * @returns Promise resolving to 2D array of embeddings (one per input text)
   */
  abstract encode(texts: string | string[]): Promise<number[][]>;

  /**
   * Encode texts in batches for better performance with large datasets
   * Default implementation splits into batches and calls encode()
   *
   * @param texts - Array of texts to encode
   * @param batchSize - Size of each batch (default: 100)
   * @returns Promise resolving to 2D array of embeddings
   */
  async encodeBatch(texts: string[], batchSize: number = 100): Promise<number[][]> {
    if (texts.length === 0) {
      return [];
    }

    const results: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const embeddings = await this.encode(batch);
      results.push(...embeddings);
    }

    return results;
  }
}
