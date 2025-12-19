import { BaseEncoder } from '../../src/encoders/base.encoder.js';

/**
 * Mock encoder for testing purposes
 * Creates simple deterministic embeddings based on keyword presence
 * This allows testing without making real API calls
 */
export class MockEncoder extends BaseEncoder {
  name = 'mock-encoder';
  scoreThreshold = 0.5;

  /**
   * Create simple 10-dimensional embeddings based on keyword presence
   * This creates deterministic embeddings for testing
   */
  async encode(texts: string | string[]): Promise<number[][]> {
    const textsArray = Array.isArray(texts) ? texts : [texts];

    return textsArray.map(text => {
      const lower = text.toLowerCase();
      const words = lower.split(/\s+/);

      // Create a 10-dimensional embedding
      const embedding = new Array(10).fill(0);

      // Set dimensions based on keyword presence (simple but deterministic)
      if (words.some(w => ['hello', 'hi', 'hey'].includes(w))) {
        embedding[0] = 1;
      }
      if (words.some(w => ['goodbye', 'bye', 'farewell'].includes(w))) {
        embedding[1] = 1;
      }
      if (words.some(w => ['politics', 'president', 'election', 'government'].includes(w))) {
        embedding[2] = 1;
      }
      if (words.some(w => ['weather', 'temperature', 'rain', 'sunny'].includes(w))) {
        embedding[3] = 1;
      }
      if (words.some(w => ['how', 'what', 'why', 'when', 'where', 'who'].includes(w))) {
        embedding[4] = 0.5; // Question indicator
      }
      if (words.some(w => ['the', 'is', 'are'].includes(w))) {
        embedding[5] = 0.3; // Common words
      }

      // Add some variation based on text length
      embedding[6] = Math.min(words.length / 10, 1);

      // Add some signal based on first character
      if (text.length > 0) {
        embedding[7] = text.charCodeAt(0) / 500;
      }

      // Add overall text length signal
      embedding[8] = Math.min(text.length / 100, 1);

      // Last dimension as a baseline
      embedding[9] = 0.1;

      return embedding;
    });
  }
}
