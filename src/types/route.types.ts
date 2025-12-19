/**
 * Configuration for creating a Route
 */
export interface RouteConfig {
  /** Unique name identifier for the route */
  name: string;

  /** Example phrases/utterances that match this route */
  utterances: string[];

  /** Optional description of what this route handles */
  description?: string;

  /** Optional custom threshold for this route (overrides encoder default) */
  scoreThreshold?: number;

  /** Optional metadata for custom use cases */
  metadata?: Record<string, unknown>;
}

/**
 * Result of a route matching operation
 */
export interface RouteMatch {
  /** Name of the matched route, or null if no match found */
  route: string | null;

  /** Similarity score for the match (0-1 range) */
  score: number;

  /** The specific utterance that matched (if any) */
  utterance?: string;
}
