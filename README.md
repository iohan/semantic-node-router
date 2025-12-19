# semantic-node-router

Superfast semantic routing for Node.js using vector embeddings.

## What is Semantic Routing?

Semantic routing uses vector embeddings to make fast routing decisions based on semantic meaning, rather than relying on slower LLM calls or brittle keyword matching. This enables you to quickly route user queries to the appropriate handler or function based on what the query *means*, not just what words it contains.

## Features

- **Fast Routing**: Uses vector similarity (cosine similarity) for instant route matching
- **Embedding Providers**: Currently supports OpenAI embeddings, with plans for additional providers in the future
- **Type-Safe**: Written in TypeScript with full type definitions
- **Flexible Aggregation**: Max, mean, or sum aggregation strategies
- **Dynamic Routes**: Add or remove routes at runtime
- **Top-K Routing**: Get multiple best matches
- **Custom Thresholds**: Set confidence thresholds per route or globally
- **Zero Dependencies** (for core): Embedding providers are optional peer dependencies

## Installation

```bash
npm install semantic-node-router
```

### Embedding Providers

Install the provider you want to use:

```bash
# For OpenAI
npm install openai
```

## Quick Start

```typescript
import { Router, Route, OpenAIEncoder } from 'semantic-node-router';

// 1. Create an encoder
const encoder = new OpenAIEncoder({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'text-embedding-3-small'
});

// 2. Define your routes
const routes = [
  new Route({
    name: 'greeting',
    utterances: ['hello', 'hi there', 'hey', 'good morning']
  }),
  new Route({
    name: 'farewell',
    utterances: ['goodbye', 'bye', 'see you later']
  }),
  new Route({
    name: 'technical_support',
    utterances: [
      'my app is crashing',
      'I got an error',
      'something is broken'
    ]
  })
];

// 3. Create and initialize router
const router = new Router({
  routes,
  encoder
});

await router.initialize(); // Encodes all utterances

// 4. Route queries
const result = await router.route('The app is not working');

console.log(result);
// {
//   route: 'technical_support',
//   score: 0.87
// }
```

## API Reference

### Encoders

#### OpenAIEncoder

```typescript
import { OpenAIEncoder } from 'semantic-node-router';

const encoder = new OpenAIEncoder({
  apiKey: 'your-api-key', // Or set OPENAI_API_KEY env var
  model: 'text-embedding-3-small', // Default
  scoreThreshold: 0.3, // Default
  dimensions: undefined, // Optional, for embedding-3 models
  maxRetries: 3 // Default
});
```

**Supported Models:**
- `text-embedding-3-small` (default) - Fast and efficient
- `text-embedding-3-large` - Higher accuracy
- `text-embedding-ada-002` - Legacy model

### Route

```typescript
import { Route } from 'semantic-node-router';

const route = new Route({
  name: 'route-name', // Required: unique identifier
  utterances: ['example 1', 'example 2'], // Required: example phrases
  description: 'What this route handles', // Optional
  scoreThreshold: 0.7, // Optional: override encoder default
  metadata: { custom: 'data' } // Optional: custom metadata
});
```

**Methods:**
- `setEmbeddings(embeddings: number[][])` - Set pre-computed embeddings
- `getEmbeddings()` - Get embeddings (throws if not set)
- `hasEmbeddings()` - Check if embeddings are available
- `toJSON()` - Serialize to JSON
- `Route.fromJSON(json)` - Deserialize from JSON

### Router

```typescript
import { Router } from 'semantic-node-router';

const router = new Router({
  routes: [route1, route2], // Required: array of routes
  encoder: encoder, // Required: encoder instance
  aggregationMethod: 'max', // Optional: 'max' | 'mean' | 'sum' (default: 'max')
  topK: 1 // Optional: default number of top matches to return
});
```

**Methods:**

#### `initialize()`

Initialize the router by encoding all route utterances. **Must be called before routing.**

```typescript
await router.initialize();
```

#### `route(query: string)`

Route a query to the best matching route.

```typescript
const result = await router.route('my query');
// {
//   route: 'route-name' | null,
//   score: 0.87
// }
```

Returns `null` route if no match exceeds the threshold.

#### `routeTopK(query: string, k?: number)`

Get top K matching routes.

```typescript
const matches = await router.routeTopK('my query', 3);
// [
//   { route: 'route1', score: 0.92 },
//   { route: 'route2', score: 0.78 },
//   { route: 'route3', score: 0.65 }
// ]
```

#### `addRoute(route: Route)`

Dynamically add a new route.

```typescript
await router.addRoute(new Route({
  name: 'new-route',
  utterances: ['example']
}));
```

#### `removeRoute(routeName: string)`

Remove a route by name.

```typescript
const removed = router.removeRoute('route-name'); // Returns boolean
```

#### `getRoutes()`

Get all routes (returns a copy).

```typescript
const routes = router.getRoutes();
```

## Configuration

### Aggregation Methods

When a route has multiple utterances, how should similarities be combined?

- **`max`** (default): Use the highest similarity score
  - Best for: Most use cases, routes with varied examples
  - Example: If utterances score 0.8, 0.6, 0.9 → route score is 0.9

- **`mean`**: Average all similarity scores
  - Best for: When you want consistent performance across all examples
  - Example: If utterances score 0.8, 0.6, 0.9 → route score is 0.77

- **`sum`**: Sum all similarity scores
  - Best for: Routes with many examples (rewards coverage)
  - Example: If utterances score 0.8, 0.6, 0.9 → route score is 2.3

```typescript
const router = new Router({
  routes,
  encoder,
  aggregationMethod: 'mean' // or 'max' or 'sum'
});
```

### Thresholds

Control routing confidence with thresholds:

```typescript
// Global threshold (applies to all routes)
const encoder = new OpenAIEncoder({
  scoreThreshold: 0.5 // Stricter matching
});

// Per-route threshold (overrides global)
const route = new Route({
  name: 'sensitive-action',
  utterances: ['delete my account'],
  scoreThreshold: 0.9 // Require very high confidence
});
```

**Threshold Guidelines:**
- `0.3` - Very loose matching, many false positives
- `0.5` - Balanced (good default)
- `0.7` - Stricter, fewer false positives
- `0.9` - Very strict, only near-exact semantic matches

**Note:** These threshold values are guidelines based on OpenAI's embedding models. Different embedding models and dimensions may produce different similarity score ranges. Always experiment with your specific use case and model to find the optimal threshold.

## Best Practices for Utterances

The quality of your utterances directly impacts routing accuracy. Follow these guidelines:

### Include Diverse Variations

Provide multiple ways users might express the same intent:

```typescript
new Route({
  name: 'check_balance',
  utterances: [
    // Formal
    'What is my account balance?',
    'Please show my current balance',

    // Informal
    'how much money do I have',
    'what's my balance',
    'check my balance',

    // Different phrasings
    'I want to see my balance',
    'Can you tell me my balance?',
    'balance inquiry'
  ]
})
```

### Use Synonyms and Alternative Terms

Include different terminology for the same concept:

```typescript
new Route({
  name: 'technical_support',
  utterances: [
    'my app is broken',
    'the application crashed',
    'software not working',
    'program has an error',
    'getting a bug',
    'experiencing a glitch',
    'system malfunction'
  ]
})
```

### Consider Common Misspellings and Typos

While embeddings handle some typos naturally, include common variations:

```typescript
new Route({
  name: 'password_reset',
  utterances: [
    'reset my password',
    'forgot password',
    'password recovery',
    'cant login',      // missing apostrophe
    'can\'t log in',
    'cannot sign in'
  ]
})
```

### Include Edge Cases and Fragments

Add short phrases and incomplete sentences users might type:

```typescript
new Route({
  name: 'help',
  utterances: [
    'help',
    'need help',
    'can you help me',
    'I need assistance',
    'support please',
    'stuck'
  ]
})
```

### Avoid Ambiguity Between Routes

Ensure utterances are semantically distinct from other routes:

```typescript
// ❌ BAD: Too similar across routes
new Route({
  name: 'order_status',
  utterances: ['check my order', 'order information']
}),
new Route({
  name: 'order_history',
  utterances: ['view my orders', 'order information'] // Duplicate!
})

// ✅ GOOD: Clear semantic differences
new Route({
  name: 'order_status',
  utterances: [
    'where is my order',
    'track my package',
    'order status',
    'has my order shipped'
  ]
}),
new Route({
  name: 'order_history',
  utterances: [
    'past orders',
    'previous purchases',
    'order history',
    'all my orders'
  ]
})
```

### Recommended Utterance Count

- **Minimum:** 3-5 utterances per route
- **Optimal:** 8-15 utterances per route
- **Maximum:** Consider splitting into multiple routes if you need more than 30

More utterances improve coverage but increase initialization time and memory usage.

## Examples

See the [`examples/`](./examples) directory for complete examples:

- [`basic-routing.ts`](./examples/basic-routing.ts) - Core functionality demonstration
- [`openai-example.ts`](./examples/openai-example.ts) - Customer support routing with OpenAI

## Use Cases

### Customer Support Routing

```typescript
const routes = [
  new Route({ name: 'billing', utterances: ['payment issue', 'charged twice'] }),
  new Route({ name: 'technical', utterances: ['app crashed', 'error message'] }),
  new Route({ name: 'account', utterances: ['reset password', 'login problem'] })
];
```

### Chatbot Intent Classification

```typescript
const routes = [
  new Route({ name: 'book_flight', utterances: ['book a flight to Paris'] }),
  new Route({ name: 'check_weather', utterances: ['what\'s the weather'] }),
  new Route({ name: 'set_reminder', utterances: ['remind me to call'] })
];
```

### Content Categorization

```typescript
const routes = [
  new Route({ name: 'tech', utterances: ['latest smartphone', 'AI news'] }),
  new Route({ name: 'sports', utterances: ['football match', 'Olympics'] }),
  new Route({ name: 'politics', utterances: ['election results', 'policy'] })
];
```

## Advanced Usage

### Custom Encoder

Implement your own encoder:

```typescript
import { BaseEncoder } from 'semantic-node-router';

class CustomEncoder extends BaseEncoder {
  name = 'my-encoder';
  scoreThreshold = 0.5;

  async encode(texts: string | string[]): Promise<number[][]> {
    // Your embedding logic
    return embeddings;
  }
}
```

### Batch Processing

Process many queries efficiently:

```typescript
await router.initialize();

const queries = ['query1', 'query2', /* ... */ 'query1000'];
const results = await Promise.all(
  queries.map(q => router.route(q))
);
```

### Route Metadata

Store custom data with routes:

```typescript
const route = new Route({
  name: 'support',
  utterances: ['help me'],
  metadata: {
    department: 'customer-service',
    priority: 'high',
    handlerFunction: 'handleSupport'
  }
});

// Access later
const match = await router.route('I need help');
const route = router.getRoutes().find(r => r.name === match.route);
console.log(route?.metadata);
```

## Error Handling

The library provides specific error types for different failure scenarios, allowing you to handle errors appropriately.

### Error Types

```typescript
import {
  SemanticRouterError,        // Base error class
  RouterConfigurationError,   // Invalid router configuration
  RouterNotInitializedError,  // Router used before initialization
  EncodingError,              // Generic encoding failure
  RateLimitError,             // API rate limit exceeded
  AuthenticationError,        // API authentication failed
  ValidationError             // Invalid input
} from 'semantic-node-router';
```

### Common Error Scenarios

#### 1. Router Configuration Errors

```typescript
import { Router, RouterConfigurationError } from 'semantic-node-router';

try {
  // Missing encoder
  const router = new Router({ routes: [], encoder: null });
} catch (error) {
  if (error instanceof RouterConfigurationError) {
    console.error('Configuration error:', error.message);
    // Handle: Check router configuration
  }
}
```

#### 2. Missing API Key

```typescript
import { OpenAIEncoder, AuthenticationError } from 'semantic-node-router';

try {
  const encoder = new OpenAIEncoder({ apiKey: '' });
} catch (error) {
  if (error instanceof AuthenticationError) {
    console.error('Authentication error:', error.message);
    console.error('Provider:', error.provider); // 'openai'
    // Handle: Set OPENAI_API_KEY environment variable
  }
}
```

#### 3. Initialization Failures

```typescript
import { Router, EncodingError, RateLimitError } from 'semantic-node-router';

try {
  await router.initialize();
} catch (error) {
  if (error instanceof RateLimitError) {
    console.error('Rate limit hit:', error.message);
    console.error('Retry after:', error.retryAfter, 'seconds');
    // Handle: Wait and retry
    await new Promise(resolve => setTimeout(resolve, error.retryAfter * 1000));
    await router.initialize();
  } else if (error instanceof EncodingError) {
    console.error('Encoding failed:', error.message);
    console.error('Provider:', error.provider);
    console.error('Original error:', error.cause);
    // Handle: Check network, API status, or retry
  }
}
```

#### 4. Router Not Initialized

```typescript
import { Router, RouterNotInitializedError } from 'semantic-node-router';

try {
  // Forgot to call initialize()
  const result = await router.route('my query');
} catch (error) {
  if (error instanceof RouterNotInitializedError) {
    console.error('Router not ready:', error.message);
    // Handle: Call initialize() first
    await router.initialize();
    const result = await router.route('my query');
  }
}
```

#### 5. Rate Limiting with Retry Logic

```typescript
async function initializeWithRetry(router: Router, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await router.initialize();
      console.log('Router initialized successfully');
      return;
    } catch (error) {
      if (error instanceof RateLimitError) {
        const delay = error.retryAfter || 5;
        console.log(`Rate limited. Retrying in ${delay}s... (attempt ${attempt}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, delay * 1000));
      } else if (error instanceof AuthenticationError) {
        // Don't retry auth errors
        console.error('Authentication failed:', error.message);
        throw error;
      } else {
        console.error('Initialization failed:', error);
        if (attempt === maxAttempts) throw error;
      }
    }
  }
}
```

### Built-in Retry Logic

The OpenAI encoder includes automatic retry with exponential backoff for:
- **Rate limit errors (429)**: Retries automatically
- **Server errors (503)**: Retries with backoff
- **Timeouts**: Retries up to `maxRetries` times

**Non-retryable errors:**
- Authentication errors (401)
- Invalid requests (400)
- Validation errors

Configure retry behavior:

```typescript
const encoder = new OpenAIEncoder({
  apiKey: process.env.OPENAI_API_KEY,
  maxRetries: 5,  // Default: 3
});
```

### Error Handling Best Practices

1. **Always handle initialization errors**: Network issues, rate limits, and auth failures can occur
2. **Check for specific error types**: Use `instanceof` to handle different errors appropriately
3. **Don't retry authentication errors**: Fix the API key instead
4. **Log error details**: The `cause` property contains the original error for debugging
5. **Use try-catch blocks**: Especially around `initialize()`, `route()`, and `addRoute()`

## Performance

Benchmark results comparing semantic routing against LLM-based routing
(gpt-4o-mini), both using OpenAI APIs:

| Metric | Semantic Router | LLM Router |
|--------|-----------------|------------|
| Avg Latency | ~350ms | ~480ms |
| Accuracy (overall) | 89% | 81% |
| Accuracy (easy/medium) | 98% | 85% |
| Accuracy (hard/ambiguous) | 64% | 71% |
| Cost per 1000 requests | $0.002 | $0.048 |

### Key Findings

- **~30% faster** average latency when using OpenAI embeddings
- **Higher accuracy** on clear-cut routing decisions
- **23x lower cost** per request
- **LLMs handle ambiguity better** - for edge cases requiring reasoning,
  LLM-based routing may be more accurate

### When to Use Semantic Routing

✅ **Good fit:**
- High-volume, cost-sensitive applications
- Well-defined categories with clear boundaries
- Latency-sensitive use cases

⚠️ **Consider LLM routing for:**
- Highly ambiguous queries requiring reasoning
- Complex multi-intent classification
- Cases where accuracy on edge cases is critical

### Unlocking Better Performance

The benchmarks above use OpenAI's embedding API, where network latency
dominates. For significantly faster routing:

- **Local embeddings**: Use models like `all-MiniLM-L6-v2` for ~10-50ms latency
- **Caching**: Cache frequent queries for <1ms response times
- **Batching**: Process multiple queries in single API calls

*Benchmarks run on [date] with text-embedding-3-small and gpt-4o-mini.
Your results may vary based on network conditions and query complexity.*

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with UI
npm run test:ui

# Type checking
npm run type-check
```

## Building

```bash
# Build the package
npm run build

# This creates:
# - dist/index.js (ESM)
# - dist/index.cjs (CommonJS)
# - dist/index.d.ts (TypeScript types)
```

## Contributing

Contributions are welcome! This is a community project to bring semantic routing to Node.js.

### Development Setup

```bash
git clone https://github.com/your-username/semantic-node-router.git
cd semantic-node-router
npm install
npm test
```

## License

MIT

## Roadmap

- [ ] Vector database integration (Pinecone, Qdrant, Weaviate)
- [ ] Dynamic routes with function calling
- [ ] Multi-modal support (text + images)
- [ ] Additional embedding providers (HuggingFace, local models)
- [ ] Caching layer for embeddings
- [ ] Automatic threshold optimization
- [ ] CLI tool for testing routes

## Support

- 📖 [Documentation](./README.md)
- 🐛 [Issue Tracker](https://github.com/your-username/semantic-node-router/issues)
- 💬 [Discussions](https://github.com/your-username/semantic-node-router/discussions)
