/**
 * semantic-node-router - Superfast semantic routing for Node.js
 *
 * Main entry point for the semantic-node-router package
 */

// Core classes
export { Route } from './core/route.js';
export { Router } from './core/router.js';

// Encoders
export { BaseEncoder } from './encoders/base.encoder.js';
export { OpenAIEncoder } from './encoders/openai.encoder.js';
export { TransformersEncoder } from './encoders/transformers.encoder.js';

// Errors
export {
  SemanticRouterError,
  RouterConfigurationError,
  RouterNotInitializedError,
  EncodingError,
  RateLimitError,
  AuthenticationError,
  ValidationError,
} from './errors/index.js';

// Types
export type {
  RouteConfig,
  RouteMatch,
  RouterConfig,
  RouterMatch,
  AggregationMethod,
  EncoderConfig,
  Embedding,
} from './types/index.js';
export type { OpenAIEncoderConfig } from './encoders/openai.encoder.js';
export type { TransformersEncoderConfig } from './encoders/transformers.encoder.js';

// Utilities (for advanced users)
export {
  cosineSimilarity,
  cosineSimilarityBatch,
  dotProduct,
  magnitude,
  normalize,
} from './core/similarity.js';
