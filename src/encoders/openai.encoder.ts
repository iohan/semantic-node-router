import { BaseEncoder } from './base.encoder.js';
import { retryWithBackoff } from '../utils/retry.js';
import {
  AuthenticationError,
  EncodingError,
  RateLimitError,
  ValidationError,
} from '../errors/index.js';

/**
 * OpenAI embedding response data item
 */
interface OpenAIEmbeddingData {
  embedding: number[];
  index: number;
  object: string;
}

/**
 * OpenAI embeddings API response
 */
interface OpenAIEmbeddingsResponse {
  data: OpenAIEmbeddingData[];
  model: string;
  object: string;
  usage: {
    prompt_tokens: number;
    total_tokens: number;
  };
}

/**
 * Configuration for OpenAI encoder
 */
export interface OpenAIEncoderConfig {
  /** OpenAI API key (falls back to OPENAI_API_KEY env var) */
  apiKey?: string;

  /** Embedding model to use (default: 'text-embedding-3-small') */
  model?: string;

  /** Score threshold for route matching (default: 0.3) */
  scoreThreshold?: number;

  /** Dimensions for embedding (optional, only for embedding-3 models) */
  dimensions?: number;

  /** Maximum number of retry attempts (default: 3) */
  maxRetries?: number;
}

/**
 * OpenAI encoder implementation
 * Uses OpenAI's embedding models to convert text to vectors
 * Requires openai peer dependency
 */
export class OpenAIEncoder extends BaseEncoder {
  readonly name: string;
  readonly scoreThreshold: number;

  private client: any = null;
  private model: string;
  private dimensions?: number;
  private maxRetries: number;
  private apiKey: string;

  /**
   * Create a new OpenAI encoder
   * @param config - Encoder configuration
   * @throws AuthenticationError if API key is not provided and not in environment
   */
  constructor(config: OpenAIEncoderConfig = {}) {
    super();

    const apiKey = config.apiKey || process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new AuthenticationError(
        'OpenAI API key is required. Provide it via config.apiKey or OPENAI_API_KEY environment variable.',
        'openai'
      );
    }

    this.apiKey = apiKey;
    this.model = config.model || 'text-embedding-3-small';
    this.scoreThreshold = config.scoreThreshold ?? 0.3;
    this.dimensions = config.dimensions;
    this.maxRetries = config.maxRetries ?? 3;
    this.name = `openai-${this.model}`;
  }

  /**
   * Dynamically import openai package
   * This allows the package to work even if the peer dependency is not installed
   * @private
   */
  private async loadOpenAI(): Promise<any> {
    try {
      const openaiModule = await import('openai');
      return openaiModule.default;
    } catch (error) {
      throw new EncodingError(
        'OpenAI package is not installed. Install it with: npm install openai',
        'openai',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Ensure OpenAI client is initialized
   * @private
   */
  private async ensureClient(): Promise<void> {
    if (!this.client) {
      const OpenAI = await this.loadOpenAI();
      this.client = new OpenAI({ apiKey: this.apiKey });
    }
  }

  /**
   * Encode one or more texts into embedding vectors
   * @param texts - Single text string or array of texts
   * @returns Promise resolving to 2D array of embeddings
   * @throws ValidationError if all input texts are empty
   * @throws EncodingError if encoding fails or openai package is not installed
   * @throws AuthenticationError if API authentication fails
   * @throws RateLimitError if rate limit is exceeded
   */
  async encode(texts: string | string[]): Promise<number[][]> {
    // Ensure client is loaded
    await this.ensureClient();

    const textsArray = Array.isArray(texts) ? texts : [texts];

    if (textsArray.length === 0) {
      return [];
    }

    // Filter out empty texts
    const validTexts = textsArray.filter(t => t && t.trim().length > 0);

    if (validTexts.length === 0) {
      throw new ValidationError('All input texts are empty');
    }

    return await this.encodeWithRetry(validTexts);
  }

  /**
   * Encode texts with retry logic
   * @param texts - Array of texts to encode
   * @returns Promise resolving to 2D array of embeddings
   * @private
   */
  private async encodeWithRetry(texts: string[]): Promise<number[][]> {
    return retryWithBackoff(
      async () => {
        try {
          const response = await this.client.embeddings.create({
            model: this.model,
            input: texts,
            ...(this.dimensions && { dimensions: this.dimensions }),
          }) as OpenAIEmbeddingsResponse;

          return response.data.map((item: OpenAIEmbeddingData) => item.embedding);
        } catch (error) {
          // Classify and throw appropriate error type
          const errorMessage = error instanceof Error ? error.message : String(error);
          const messageLower = errorMessage.toLowerCase();

          // Check for rate limit errors
          if (messageLower.includes('rate limit') || messageLower.includes('429')) {
            throw new RateLimitError(
              `OpenAI rate limit exceeded: ${errorMessage}`,
              'openai',
              undefined,
              error instanceof Error ? error : undefined
            );
          }

          // Check for authentication errors
          if (
            messageLower.includes('unauthorized') ||
            messageLower.includes('invalid api key') ||
            messageLower.includes('401')
          ) {
            throw new AuthenticationError(
              `OpenAI authentication failed: ${errorMessage}`,
              'openai',
              error instanceof Error ? error : undefined
            );
          }

          // All other errors are generic encoding errors
          throw new EncodingError(
            `OpenAI encoding failed: ${errorMessage}`,
            'openai',
            error instanceof Error ? error : undefined
          );
        }
      },
      {
        maxRetries: this.maxRetries,
        initialDelay: 1000,
        isRetryable: (error) => {
          // Only retry on rate limit and server errors
          // Don't retry on auth or validation errors
          if (error instanceof AuthenticationError) {
            return false;
          }
          if (error instanceof RateLimitError) {
            return true;
          }
          if (error instanceof EncodingError) {
            const message = error.message.toLowerCase();
            return (
              message.includes('timeout') ||
              message.includes('server error') ||
              message.includes('503')
            );
          }
          return false;
        },
      }
    );
  }
}
