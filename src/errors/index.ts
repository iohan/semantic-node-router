/**
 * Custom error classes for semantic-node-router
 */

/**
 * Base error class for all router errors
 */
export class SemanticRouterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SemanticRouterError';
    Object.setPrototypeOf(this, SemanticRouterError.prototype);
  }
}

/**
 * Error thrown when router configuration is invalid
 */
export class RouterConfigurationError extends SemanticRouterError {
  constructor(message: string) {
    super(message);
    this.name = 'RouterConfigurationError';
    Object.setPrototypeOf(this, RouterConfigurationError.prototype);
  }
}

/**
 * Error thrown when router is not initialized before use
 */
export class RouterNotInitializedError extends SemanticRouterError {
  constructor(message: string = 'Router not initialized. Call initialize() first.') {
    super(message);
    this.name = 'RouterNotInitializedError';
    Object.setPrototypeOf(this, RouterNotInitializedError.prototype);
  }
}

/**
 * Error thrown when encoding operation fails
 */
export class EncodingError extends SemanticRouterError {
  /** The underlying error that caused the encoding failure */
  public readonly cause?: Error;

  /** The provider name (e.g., 'openai') */
  public readonly provider: string;

  constructor(message: string, provider: string, cause?: Error) {
    super(message);
    this.name = 'EncodingError';
    this.provider = provider;
    this.cause = cause;
    Object.setPrototypeOf(this, EncodingError.prototype);
  }
}

/**
 * Error thrown when API rate limit is exceeded
 */
export class RateLimitError extends EncodingError {
  /** Number of seconds to wait before retrying (if available) */
  public readonly retryAfter?: number;

  constructor(message: string, provider: string, retryAfter?: number, cause?: Error) {
    super(message, provider, cause);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

/**
 * Error thrown when API authentication fails
 */
export class AuthenticationError extends EncodingError {
  constructor(message: string, provider: string, cause?: Error) {
    super(message, provider, cause);
    this.name = 'AuthenticationError';
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

/**
 * Error thrown when input validation fails
 */
export class ValidationError extends SemanticRouterError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}
