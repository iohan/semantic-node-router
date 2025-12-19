import type { Route } from '../core/route.js';
import type { BaseEncoder } from './encoder.types.js';
import type { RouteMatch } from './route.types.js';

/**
 * Aggregation method for combining multiple similarity scores
 */
export type AggregationMethod = 'max' | 'mean' | 'sum';

/**
 * Configuration for creating a Router
 */
export interface RouterConfig {
  /** Array of routes to match against */
  routes: Route[];

  /** Encoder to use for generating embeddings */
  encoder: BaseEncoder;

  /** Method for aggregating similarity scores (default: 'max') */
  aggregationMethod?: AggregationMethod;

  /** Return top K matches instead of just best match (default: 1) */
  topK?: number;

  /** Enable embedding cache for queries (default: true) */
  enableCache?: boolean;

  /** Maximum number of cached embeddings (default: 1000) */
  cacheSize?: number;
}

/**
 * Extended route match with additional debugging information
 */
export interface RouterMatch extends RouteMatch {
  /** All route scores for debugging purposes */
  allScores?: Array<{ route: string; score: number }>;
}
