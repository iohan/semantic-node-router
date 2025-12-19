import type { RouterConfig, RouterMatch, AggregationMethod } from '../types/router.types.js';
import type { BaseEncoder } from '../types/encoder.types.js';
import { Route } from './route.js';
import { cosineSimilarity } from './similarity.js';
import { RouterConfigurationError, RouterNotInitializedError } from '../errors/index.js';

/**
 * Router class for semantic routing based on embeddings
 * Routes incoming queries to the best matching route based on semantic similarity
 */
export class Router {
  private routes: Route[];
  private encoder: BaseEncoder;
  private aggregationMethod: AggregationMethod;
  private topK: number;
  private initialized: boolean = false;

  /**
   * Create a new Router
   * @param config - Router configuration
   * @throws RouterConfigurationError if routes array is empty or encoder is missing
   */
  constructor(config: RouterConfig) {
    if (!config.routes || config.routes.length === 0) {
      throw new RouterConfigurationError('Router must have at least one route');
    }

    if (!config.encoder) {
      throw new RouterConfigurationError('Router must have an encoder');
    }

    this.routes = config.routes;
    this.encoder = config.encoder;
    this.aggregationMethod = config.aggregationMethod || 'max';
    this.topK = config.topK || 1;
  }

  /**
   * Initialize the router by encoding all route utterances
   * This must be called before routing queries
   * @throws EncodingError if encoding fails (network issues, rate limits, etc.)
   * @throws AuthenticationError if API authentication fails
   * @throws RateLimitError if rate limit is exceeded and retries are exhausted
   */
  async initialize(): Promise<void> {
    // Collect all utterances from all routes
    const allUtterances: string[] = [];
    const routeUtteranceCounts: number[] = [];

    for (const route of this.routes) {
      allUtterances.push(...route.utterances);
      routeUtteranceCounts.push(route.utterances.length);
    }

    // Encode all utterances in batch
    const embeddings = await this.encoder.encode(allUtterances);

    // Distribute embeddings back to routes
    let currentIndex = 0;
    for (let i = 0; i < this.routes.length; i++) {
      const count = routeUtteranceCounts[i];
      const routeEmbeddings = embeddings.slice(currentIndex, currentIndex + count);
      this.routes[i].setEmbeddings(routeEmbeddings);
      currentIndex += count;
    }

    this.initialized = true;
  }

  /**
   * Route a query to the best matching route
   * @param query - The query text to route
   * @returns Promise resolving to RouterMatch with best route and score
   * @throws RouterNotInitializedError if router hasn't been initialized
   * @throws EncodingError if encoding the query fails
   */
  async route(query: string): Promise<RouterMatch> {
    if (!this.initialized) {
      throw new RouterNotInitializedError();
    }

    if (!query || query.trim().length === 0) {
      return {
        route: null,
        score: 0,
      };
    }

    // Encode the query
    const [queryEmbedding] = await this.encoder.encode(query);

    // Calculate similarities for all routes
    const routeScores = this.calculateSimilarities(queryEmbedding);

    // Find best route
    let bestRoute: string | null = null;
    let bestScore = -Infinity;

    for (const [routeName, score] of routeScores.entries()) {
      if (score > bestScore) {
        bestScore = score;
        bestRoute = routeName;
      }
    }

    // Apply threshold
    const route = this.routes.find(r => r.name === bestRoute);
    const threshold = route?.scoreThreshold ?? this.encoder.scoreThreshold;

    if (bestScore < threshold) {
      return {
        route: null,
        score: bestScore,
      };
    }

    return {
      route: bestRoute,
      score: bestScore,
    };
  }

  /**
   * Route a query and return top K matches
   * @param query - The query text to route
   * @param k - Number of top matches to return (optional, uses config.topK if not provided)
   * @returns Promise resolving to array of RouterMatch objects
   * @throws RouterNotInitializedError if router hasn't been initialized
   * @throws EncodingError if encoding the query fails
   */
  async routeTopK(query: string, k?: number): Promise<RouterMatch[]> {
    if (!this.initialized) {
      throw new RouterNotInitializedError();
    }

    const topKCount = k ?? this.topK;

    if (!query || query.trim().length === 0) {
      return [];
    }

    // Encode the query
    const [queryEmbedding] = await this.encoder.encode(query);

    // Calculate similarities for all routes
    const routeScores = this.calculateSimilarities(queryEmbedding);

    // Sort by score descending
    const sortedScores = Array.from(routeScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topKCount);

    // Apply thresholds and create results
    const results: RouterMatch[] = [];

    for (const [routeName, score] of sortedScores) {
      const route = this.routes.find(r => r.name === routeName);
      const threshold = route?.scoreThreshold ?? this.encoder.scoreThreshold;

      if (score >= threshold) {
        results.push({
          route: routeName,
          score: score,
        });
      } else {
        // Once we hit a score below threshold, all remaining will be below too
        break;
      }
    }

    // If no routes meet threshold, return no match
    if (results.length === 0 && sortedScores.length > 0) {
      return [{
        route: null,
        score: sortedScores[0][1],
      }];
    }

    return results;
  }

  /**
   * Add a new route dynamically
   * @param route - The route to add
   * @throws RouterConfigurationError if a route with the same name already exists
   * @throws EncodingError if encoding the new route fails (when router is initialized)
   */
  async addRoute(route: Route): Promise<void> {
    // Check for duplicate route names
    if (this.routes.some(r => r.name === route.name)) {
      throw new RouterConfigurationError(`Route with name "${route.name}" already exists`);
    }

    // If router is initialized, we need to encode the new route
    if (this.initialized) {
      const embeddings = await this.encoder.encode(route.utterances);
      route.setEmbeddings(embeddings);
    }

    this.routes.push(route);
  }

  /**
   * Remove a route by name
   * @param routeName - Name of the route to remove
   * @returns true if route was removed, false if not found
   */
  removeRoute(routeName: string): boolean {
    const initialLength = this.routes.length;
    this.routes = this.routes.filter(r => r.name !== routeName);
    return this.routes.length < initialLength;
  }

  /**
   * Get all routes
   * @returns Array of routes (copy)
   */
  getRoutes(): Route[] {
    return [...this.routes];
  }

  /**
   * Calculate similarity scores for each route
   * @param queryEmbedding - The query embedding vector
   * @returns Map of route names to aggregated scores
   * @private
   */
  private calculateSimilarities(queryEmbedding: number[]): Map<string, number> {
    const routeScores = new Map<string, number>();

    for (const route of this.routes) {
      const routeEmbeddings = route.getEmbeddings();

      // Calculate similarity with each utterance
      const similarities: number[] = routeEmbeddings.map(embedding =>
        cosineSimilarity(queryEmbedding, embedding)
      );

      // Aggregate scores based on strategy
      const aggregatedScore = this.aggregateScores(similarities);
      routeScores.set(route.name, aggregatedScore);
    }

    return routeScores;
  }

  /**
   * Aggregate multiple similarity scores into a single score
   * @param scores - Array of similarity scores
   * @returns Aggregated score
   * @private
   */
  private aggregateScores(scores: number[]): number {
    if (scores.length === 0) {
      return 0;
    }

    switch (this.aggregationMethod) {
      case 'max':
        return Math.max(...scores);

      case 'mean':
        return scores.reduce((sum, score) => sum + score, 0) / scores.length;

      case 'sum':
        return scores.reduce((sum, score) => sum + score, 0);

      default:
        return Math.max(...scores);
    }
  }
}
