import type { RouteConfig } from '../types/route.types.js';

/**
 * Route class represents a routing path with example utterances
 * Routes are used to match incoming queries to semantic categories
 */
export class Route {
  /** Unique name identifier for this route */
  readonly name: string;

  /** Example phrases/utterances that match this route */
  readonly utterances: string[];

  /** Optional description of what this route handles */
  readonly description?: string;

  /** Optional custom threshold for this route */
  readonly scoreThreshold?: number;

  /** Optional metadata for custom use cases */
  readonly metadata: Record<string, unknown>;

  /** Pre-computed embeddings for utterances (set after encoding) */
  private _embeddings?: number[][];

  /**
   * Create a new Route
   * @param config - Route configuration
   * @throws Error if name is empty or utterances array is empty
   */
  constructor(config: RouteConfig) {
    // Validation
    if (!config.name || config.name.trim().length === 0) {
      throw new Error('Route name cannot be empty');
    }

    if (!config.utterances || config.utterances.length === 0) {
      throw new Error('Route must have at least one utterance');
    }

    // Check for empty utterances
    const emptyUtterances = config.utterances.filter(u => !u || u.trim().length === 0);
    if (emptyUtterances.length > 0) {
      throw new Error('Route utterances cannot be empty strings');
    }

    if (config.scoreThreshold !== undefined) {
      if (config.scoreThreshold < 0 || config.scoreThreshold > 1) {
        throw new Error('Score threshold must be between 0 and 1');
      }
    }

    this.name = config.name;
    this.utterances = [...config.utterances]; // Copy array
    this.description = config.description;
    this.scoreThreshold = config.scoreThreshold;
    this.metadata = config.metadata ? { ...config.metadata } : {};
  }

  /**
   * Set the embeddings for this route's utterances
   * @param embeddings - 2D array of embedding vectors
   * @throws Error if number of embeddings doesn't match number of utterances
   */
  setEmbeddings(embeddings: number[][]): void {
    if (embeddings.length !== this.utterances.length) {
      throw new Error(
        `Number of embeddings (${embeddings.length}) must match number of utterances (${this.utterances.length})`
      );
    }

    // Validate that all embeddings have the same dimension
    if (embeddings.length > 0) {
      const dimension = embeddings[0].length;
      for (let i = 1; i < embeddings.length; i++) {
        if (embeddings[i].length !== dimension) {
          throw new Error('All embeddings must have the same dimension');
        }
      }
    }

    this._embeddings = embeddings.map(emb => [...emb]); // Deep copy
  }

  /**
   * Get the embeddings for this route
   * @returns 2D array of embedding vectors
   * @throws Error if embeddings haven't been set yet
   */
  getEmbeddings(): number[][] {
    if (!this._embeddings) {
      throw new Error(`Embeddings not set for route "${this.name}". Call setEmbeddings() first.`);
    }
    return this._embeddings;
  }

  /**
   * Check if embeddings have been computed for this route
   * @returns true if embeddings are available
   */
  hasEmbeddings(): boolean {
    return this._embeddings !== undefined && this._embeddings.length > 0;
  }

  /**
   * Serialize route to JSON
   * @returns Route configuration object (without embeddings)
   */
  toJSON(): RouteConfig {
    return {
      name: this.name,
      utterances: [...this.utterances],
      description: this.description,
      scoreThreshold: this.scoreThreshold,
      metadata: { ...this.metadata },
    };
  }

  /**
   * Deserialize route from JSON
   * @param json - Route configuration object
   * @returns New Route instance
   */
  static fromJSON(json: RouteConfig): Route {
    return new Route(json);
  }
}
