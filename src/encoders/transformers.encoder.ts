import { BaseEncoder } from './base.encoder.js';
import { EncodingError, ValidationError } from '../errors/index.js';

/**
 * Configuration for Transformers.js encoder
 */
export interface TransformersEncoderConfig {
  /** Model name from Hugging Face (default: 'Xenova/all-MiniLM-L6-v2') */
  modelName?: string;

  /** Use quantized model for smaller size and faster inference (default: true) */
  quantized?: boolean;

  /** Custom cache directory for model storage */
  cacheDir?: string;

  /** Computation device - 'cpu' or 'gpu' (default: 'cpu', GPU auto-detected if available) */
  device?: 'cpu' | 'gpu';

  /** Score threshold for route matching (default: 0.5) */
  scoreThreshold?: number;
}

/**
 * Transformers.js encoder implementation
 * Uses Hugging Face's Transformers.js for local, offline embeddings
 * Requires @huggingface/transformers peer dependency
 */
export class TransformersEncoder extends BaseEncoder {
  readonly name: string;
  readonly scoreThreshold: number;

  private modelName: string;
  private quantized: boolean;
  private cacheDir?: string;
  private extractor: any = null;
  private isInitialized: boolean = false;

  /**
   * Create a new Transformers.js encoder
   * Note: You must call initialize() before using encode()
   * @param config - Encoder configuration
   */
  constructor(config: TransformersEncoderConfig = {}) {
    super();

    this.modelName = config.modelName || 'Xenova/all-MiniLM-L6-v2';
    this.quantized = config.quantized ?? true;
    this.cacheDir = config.cacheDir;
    this.scoreThreshold = config.scoreThreshold ?? 0.5;
    this.name = `transformers-${this.modelName.replace('/', '-')}`;

    // Note: device config is accepted but transformers.js handles device selection automatically
  }

  /**
   * Initialize the encoder by loading the model
   * This must be called before using encode()
   * Model loading can take 1-10 seconds depending on model size and whether it needs to be downloaded
   * @throws EncodingError if model loading fails
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return; // Already initialized
    }

    try {
      // Dynamically import transformers.js
      const transformers = await this.loadTransformers();
      const { pipeline, env } = transformers;

      // Configure cache directory if provided
      if (this.cacheDir) {
        env.cacheDir = this.cacheDir;
      }

      // Load the model using pipeline API
      this.extractor = await pipeline('feature-extraction', this.modelName, {
        quantized: this.quantized,
      });

      this.isInitialized = true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      // Check if error is due to missing dependency
      if (errorMessage.includes('Cannot find module') || errorMessage.includes('@huggingface/transformers')) {
        throw new EncodingError(
          'Transformers.js is not installed. Install it with: npm install @huggingface/transformers',
          'transformers',
          error instanceof Error ? error : undefined
        );
      }

      throw new EncodingError(
        `Failed to initialize Transformers.js model: ${errorMessage}`,
        'transformers',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Dynamically import @huggingface/transformers
   * This allows the package to work even if the peer dependency is not installed
   * @private
   */
  private async loadTransformers(): Promise<any> {
    try {
      // @ts-expect-error - Optional peer dependency, may not be installed
      return await import('@huggingface/transformers');
    } catch (error) {
      throw new EncodingError(
        'Transformers.js is not installed. Install it with: npm install @huggingface/transformers',
        'transformers',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Encode one or more texts into embedding vectors
   * Note: You must call initialize() before using this method
   * @param texts - Single text string or array of texts
   * @returns Promise resolving to 2D array of embeddings
   * @throws EncodingError if encoder is not initialized or encoding fails
   * @throws ValidationError if all input texts are empty
   */
  async encode(texts: string | string[]): Promise<number[][]> {
    if (!this.isInitialized || !this.extractor) {
      throw new EncodingError(
        'TransformersEncoder must be initialized before use. Call await encoder.initialize() first.',
        'transformers'
      );
    }

    const textsArray = Array.isArray(texts) ? texts : [texts];

    if (textsArray.length === 0) {
      return [];
    }

    // Filter out empty texts
    const validTexts = textsArray.filter(t => t && t.trim().length > 0);

    if (validTexts.length === 0) {
      throw new ValidationError('All input texts are empty');
    }

    try {
      // Process each text through the model
      const embeddings: number[][] = [];

      for (const text of validTexts) {
        const output = await this.extractor(text, { pooling: 'mean', normalize: true });

        // Extract the embedding array from the tensor
        const embedding = this.extractEmbedding(output);
        embeddings.push(embedding);
      }

      return embeddings;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new EncodingError(
        `Transformers.js encoding failed: ${errorMessage}`,
        'transformers',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Extract embedding array from Transformers.js output tensor
   * Handles different output formats from the pipeline
   * @param output - Pipeline output (can be tensor or array)
   * @returns Embedding vector as number array
   * @private
   */
  private extractEmbedding(output: any): number[] {
    // Handle different output formats
    if (output && typeof output === 'object') {
      // If it's a tensor with .data property
      if (output.data) {
        return Array.from(output.data);
      }

      // If it's a tensor with .tolist() method
      if (typeof output.tolist === 'function') {
        const list = output.tolist();
        // Handle 2D array output (batch size 1)
        return Array.isArray(list[0]) ? list[0] : list;
      }

      // If it's already an array
      if (Array.isArray(output)) {
        return Array.isArray(output[0]) ? output[0] : output;
      }
    }

    // Fallback: try to convert to array
    return Array.from(output);
  }

  /**
   * Check if the encoder has been initialized
   * @returns true if initialized, false otherwise
   */
  isReady(): boolean {
    return this.isInitialized;
  }
}
