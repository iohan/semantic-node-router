import { describe, it, expect, beforeAll } from 'vitest';
import { Router } from '../../src/core/router.js';
import { Route } from '../../src/core/route.js';
import { TransformersEncoder } from '../../src/encoders/transformers.encoder.js';

/**
 * Integration tests for TransformersEncoder with Router
 *
 * These tests require @huggingface/transformers to be installed.
 * They will be skipped if the package is not available.
 *
 * To run these tests:
 * 1. Install the peer dependency: npm install @huggingface/transformers
 * 2. Run: npm test
 *
 * Note: First run will download the model (~80MB) which may take time
 */
describe('TransformersEncoder Integration', () => {
  let encoder: TransformersEncoder;
  let hasTransformers = false;

  // Check if transformers is available
  beforeAll(async () => {
    try {
      await import('@huggingface/transformers');
      hasTransformers = true;
    } catch (error) {
      console.log('⚠️  Skipping Transformers.js integration tests - @huggingface/transformers not installed');
      hasTransformers = false;
    }
  });

  describe('Basic workflow', () => {
    it.skipIf(!hasTransformers)('should complete full routing workflow', async () => {
      // Create encoder
      encoder = new TransformersEncoder({
        modelName: 'Xenova/all-MiniLM-L6-v2',
        quantized: true,
      });

      // Initialize encoder (load model)
      await encoder.initialize();
      expect(encoder.isReady()).toBe(true);

      // Create routes
      const greetingRoute = new Route({
        name: 'greeting',
        utterances: [
          'hello',
          'hi there',
          'hey',
          'good morning',
          'greetings',
        ],
      });

      const farewellRoute = new Route({
        name: 'farewell',
        utterances: [
          'goodbye',
          'bye',
          'see you later',
          'farewell',
          'take care',
        ],
      });

      const helpRoute = new Route({
        name: 'help',
        utterances: [
          'I need help',
          'can you help me',
          'assistance needed',
          'support',
          'help me please',
        ],
      });

      // Create and initialize router
      const router = new Router({
        routes: [greetingRoute, farewellRoute, helpRoute],
        encoder,
      });

      await router.initialize();

      // Test routing with similar queries
      const greetingResult = await router.route('hi how are you');
      expect(greetingResult.route).toBe('greeting');
      expect(greetingResult.score).toBeGreaterThan(0.5);

      const farewellResult = await router.route('I have to go now, bye');
      expect(farewellResult.route).toBe('farewell');
      expect(farewellResult.score).toBeGreaterThan(0.5);

      const helpResult = await router.route('I need some assistance');
      expect(helpResult.route).toBe('help');
      expect(helpResult.score).toBeGreaterThan(0.5);
    });

    it.skipIf(!hasTransformers)('should handle semantic similarity', async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();

      const technicalRoute = new Route({
        name: 'technical',
        utterances: [
          'my computer is not working',
          'software bug',
          'application crashed',
        ],
      });

      const billingRoute = new Route({
        name: 'billing',
        utterances: [
          'I was charged incorrectly',
          'refund request',
          'invoice question',
        ],
      });

      const router = new Router({
        routes: [technicalRoute, billingRoute],
        encoder,
      });

      await router.initialize();

      // Test semantic similarity (not exact keyword match)
      const techResult = await router.route('my app keeps freezing');
      expect(techResult.route).toBe('technical');

      const billResult = await router.route('I need to dispute a charge');
      expect(billResult.route).toBe('billing');
    });

    it.skipIf(!hasTransformers)('should work with top-K routing', async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();

      const route1 = new Route({
        name: 'general_inquiry',
        utterances: ['I have a question', 'tell me more', 'what is this'],
      });

      const route2 = new Route({
        name: 'specific_inquiry',
        utterances: ['I need specific information', 'detailed question'],
      });

      const router = new Router({
        routes: [route1, route2],
        encoder,
        topK: 2,
      });

      await router.initialize();

      const results = await router.routeTopK('I have a detailed question');

      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(2);
      results.forEach(result => {
        expect(result.route).toBeDefined();
        expect(result.score).toBeGreaterThan(0);
      });
    });
  });

  describe('Performance', () => {
    it.skipIf(!hasTransformers)('should have fast inference after initialization', async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();

      const route = new Route({
        name: 'test',
        utterances: ['test utterance'],
      });

      const router = new Router({
        routes: [route],
        encoder,
      });

      await router.initialize();

      // Measure routing time (should be < 100ms after model is loaded)
      const start = Date.now();
      await router.route('test query');
      const duration = Date.now() - start;

      // Should be fast (much faster than OpenAI's ~350ms)
      expect(duration).toBeLessThan(200);
    });

    it.skipIf(!hasTransformers)('should handle batch encoding efficiently', async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();

      const texts = Array.from({ length: 20 }, (_, i) => `test sentence number ${i}`);

      const start = Date.now();
      const embeddings = await encoder.encodeBatch(texts, 5);
      const duration = Date.now() - start;

      expect(embeddings.length).toBe(20);
      expect(duration).toBeLessThan(2000); // Should process 20 texts in < 2 seconds
    });
  });

  describe('Error handling', () => {
    it.skipIf(!hasTransformers)('should throw error if encode called before initialize', async () => {
      const uninitializedEncoder = new TransformersEncoder();

      await expect(uninitializedEncoder.encode('test')).rejects.toThrow('must be initialized');
    });

    it.skipIf(!hasTransformers)('should handle empty queries gracefully', async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();

      const route = new Route({
        name: 'test',
        utterances: ['test'],
      });

      const router = new Router({
        routes: [route],
        encoder,
      });

      await router.initialize();

      const result = await router.route('');
      expect(result.route).toBeNull();
      expect(result.score).toBe(0);
    });
  });

  describe('Model configuration', () => {
    it.skipIf(!hasTransformers)('should work with quantized models', async () => {
      const quantizedEncoder = new TransformersEncoder({
        quantized: true,
      });

      await quantizedEncoder.initialize();

      const result = await quantizedEncoder.encode('test');
      expect(result).toBeInstanceOf(Array);
      expect(result[0].length).toBeGreaterThan(0);
    });

    it.skipIf(!hasTransformers)('should return consistent embedding dimensions', async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();

      const result1 = await encoder.encode('short');
      const result2 = await encoder.encode('this is a much longer sentence');

      // Both should have same dimension (384 for MiniLM-L6-v2)
      expect(result1[0].length).toBe(result2[0].length);
      expect(result1[0].length).toBeGreaterThan(300); // Should be ~384
    });
  });
});
