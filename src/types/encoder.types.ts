/**
 * Configuration for encoder initialization
 */
export interface EncoderConfig {
  /** Name identifier for the encoder */
  name?: string;

  /** Default score threshold for route matching */
  scoreThreshold?: number;
}

/**
 * Represents an embedding vector with its source text
 */
export interface Embedding {
  /** The embedding vector (array of numbers) */
  vector: number[];

  /** The original text that was encoded */
  text: string;
}

/**
 * Abstract base class for all encoders
 * Encoders convert text into embedding vectors
 */
export abstract class BaseEncoder {
  /** Name identifier for this encoder */
  abstract name: string;

  /** Default score threshold (typically 0.3-0.5) */
  abstract scoreThreshold: number;

  /**
   * Encode one or more texts into embedding vectors
   * @param texts - Single text string or array of texts
   * @returns Promise resolving to 2D array of embeddings
   */
  abstract encode(texts: string | string[]): Promise<number[][]>;

  /**
   * Optional: Encode texts in batches for better performance
   * @param texts - Array of texts to encode
   * @param batchSize - Size of each batch (default: 100)
   * @returns Promise resolving to 2D array of embeddings
   */
  encodeBatch?(texts: string[], batchSize?: number): Promise<number[][]>;
}
