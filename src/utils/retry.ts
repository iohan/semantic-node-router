/**
 * Retry utility with exponential backoff for handling transient errors
 */

export interface RetryOptions {
  /** Maximum number of retry attempts (default: 3) */
  maxRetries?: number;

  /** Initial delay in milliseconds (default: 1000) */
  initialDelay?: number;

  /** Multiplier for exponential backoff (default: 2) */
  backoffMultiplier?: number;

  /** Maximum delay in milliseconds (default: 10000) */
  maxDelay?: number;

  /** Function to determine if error is retryable (default: all errors are retryable) */
  isRetryable?: (error: Error) => boolean;
}

/**
 * Execute a function with retry logic and exponential backoff
 * @param fn - Async function to execute
 * @param options - Retry options
 * @returns Promise resolving to function result
 * @throws Last error if all retries are exhausted
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    backoffMultiplier = 2,
    maxDelay = 10000,
    isRetryable = () => true,
  } = options;

  let lastError: Error | undefined;
  let delay = initialDelay;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // If it's the last attempt or error is not retryable, throw
      if (attempt === maxRetries || !isRetryable(lastError)) {
        throw lastError;
      }

      // Wait with exponential backoff
      await sleep(delay);

      // Increase delay for next attempt, but cap at maxDelay
      delay = Math.min(delay * backoffMultiplier, maxDelay);
    }
  }

  // Should never reach here, but TypeScript requires it
  throw lastError || new Error('Retry failed with unknown error');
}

/**
 * Sleep for specified milliseconds
 * @param ms - Milliseconds to sleep
 * @returns Promise that resolves after delay
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
