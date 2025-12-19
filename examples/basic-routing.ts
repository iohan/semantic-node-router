/**
 * Basic routing example using MockEncoder
 * This demonstrates the core routing functionality without requiring API keys
 */

import { Router, Route } from '../src/index.js';
import { MockEncoder } from '../tests/fixtures/mock-encoder.js';

async function main() {
  console.log('=== Basic Semantic Routing Example ===\n');

  // Create encoder
  const encoder = new MockEncoder();

  // Define routes
  const routes = [
    new Route({
      name: 'greeting',
      utterances: [
        'hello',
        'hi there',
        'hey',
        'good morning',
        'greetings',
      ],
      description: 'Handles greetings and hellos',
    }),
    new Route({
      name: 'farewell',
      utterances: [
        'goodbye',
        'bye',
        'see you later',
        'farewell',
        'take care',
      ],
      description: 'Handles goodbyes and farewells',
    }),
    new Route({
      name: 'politics',
      utterances: [
        'what about the election',
        'tell me about the president',
        'who is the prime minister',
        'political news',
      ],
      description: 'Handles political queries',
    }),
    new Route({
      name: 'weather',
      utterances: [
        'what is the weather like',
        'will it rain today',
        'is it sunny',
        'temperature forecast',
      ],
      description: 'Handles weather queries',
    }),
  ];

  // Create router
  const router = new Router({
    routes,
    encoder,
    aggregationMethod: 'max', // Use max similarity across utterances
  });

  // Initialize (encode all utterances)
  console.log('Initializing router...');
  await router.initialize();
  console.log('Router initialized!\n');

  // Test queries
  const queries = [
    'hello there!',
    'goodbye friend',
    'what about the election results?',
    'will it rain tomorrow?',
    'hey how are you',
    'see you soon',
  ];

  console.log('Testing queries:\n');

  for (const query of queries) {
    const result = await router.route(query);

    console.log(`Query: "${query}"`);
    console.log(`  → Route: ${result.route || 'NO MATCH'}`);
    console.log(`  → Score: ${result.score.toFixed(3)}\n`);
  }

  // Demonstrate top-K routing
  console.log('\n=== Top-K Routing ===\n');
  const testQuery = 'hello';
  console.log(`Query: "${testQuery}"`);
  console.log('Top 3 matches:\n');

  const topMatches = await router.routeTopK(testQuery, 3);

  for (let i = 0; i < topMatches.length; i++) {
    const match = topMatches[i];
    console.log(`  ${i + 1}. ${match.route} (score: ${match.score.toFixed(3)})`);
  }
}

main().catch(console.error);
