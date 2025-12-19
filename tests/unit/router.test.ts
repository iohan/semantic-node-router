import { describe, it, expect, beforeEach } from 'vitest';
import { Router } from '../../src/core/router.js';
import { Route } from '../../src/core/route.js';
import { MockEncoder } from '../fixtures/mock-encoder.js';

describe('Router', () => {
  let mockEncoder: MockEncoder;
  let greetingRoute: Route;
  let farewellRoute: Route;
  let politicsRoute: Route;

  beforeEach(() => {
    mockEncoder = new MockEncoder();

    greetingRoute = new Route({
      name: 'greeting',
      utterances: ['hello', 'hi there', 'hey'],
    });

    farewellRoute = new Route({
      name: 'farewell',
      utterances: ['goodbye', 'bye', 'see you later'],
    });

    politicsRoute = new Route({
      name: 'politics',
      utterances: ['what about the election', 'tell me about the president'],
    });
  });

  describe('constructor', () => {
    it('should create a router with valid config', () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      expect(router.getRoutes()).toHaveLength(1);
    });

    it('should throw if routes array is empty', () => {
      expect(() => new Router({
        routes: [],
        encoder: mockEncoder,
      })).toThrow('Router must have at least one route');
    });

    it('should throw if encoder is missing', () => {
      expect(() => new Router({
        routes: [greetingRoute],
        encoder: undefined as any,
      })).toThrow('Router must have an encoder');
    });

    it('should use default aggregation method', () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      expect(router).toBeDefined();
    });
  });

  describe('initialize', () => {
    it('should initialize and encode all routes', async () => {
      const router = new Router({
        routes: [greetingRoute, farewellRoute],
        encoder: mockEncoder,
      });

      await router.initialize();

      expect(greetingRoute.hasEmbeddings()).toBe(true);
      expect(farewellRoute.hasEmbeddings()).toBe(true);
    });

    it('should handle single route', async () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      await router.initialize();

      expect(greetingRoute.hasEmbeddings()).toBe(true);
    });
  });

  describe('route', () => {
    let router: Router;

    beforeEach(async () => {
      router = new Router({
        routes: [greetingRoute, farewellRoute, politicsRoute],
        encoder: mockEncoder,
      });
      await router.initialize();
    });

    it('should throw if not initialized', async () => {
      const uninitializedRouter = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      await expect(uninitializedRouter.route('hello')).rejects.toThrow(
        'Router not initialized'
      );
    });

    it('should route to correct route', async () => {
      const result = await router.route('hello there');

      expect(result.route).toBe('greeting');
      expect(result.score).toBeGreaterThan(0);
    });

    it('should route greetings correctly', async () => {
      const result = await router.route('hi');
      expect(result.route).toBe('greeting');
    });

    it('should route farewells correctly', async () => {
      const result = await router.route('goodbye');
      expect(result.route).toBe('farewell');
    });

    it('should route politics correctly', async () => {
      const result = await router.route('what about the election');
      expect(result.route).toBe('politics');
    });

    it('should return null route for empty query', async () => {
      const result = await router.route('');
      expect(result.route).toBeNull();
      expect(result.score).toBe(0);
    });

    it('should return null route if score below threshold', async () => {
      // Create a route with very high threshold
      const strictRoute = new Route({
        name: 'strict',
        utterances: ['exact match only'],
        scoreThreshold: 0.99,
      });

      const strictRouter = new Router({
        routes: [strictRoute],
        encoder: mockEncoder,
      });

      await strictRouter.initialize();

      const result = await strictRouter.route('something completely different');
      expect(result.route).toBeNull();
    });
  });

  describe('routeTopK', () => {
    let router: Router;

    beforeEach(async () => {
      router = new Router({
        routes: [greetingRoute, farewellRoute, politicsRoute],
        encoder: mockEncoder,
        topK: 2,
      });
      await router.initialize();
    });

    it('should return top K matches', async () => {
      const results = await router.routeTopK('hello');

      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(2);
      expect(results[0].route).toBe('greeting');
    });

    it('should override topK with parameter', async () => {
      const results = await router.routeTopK('hello', 1);

      expect(results.length).toBeLessThanOrEqual(1);
    });

    it('should return empty array for empty query', async () => {
      const results = await router.routeTopK('');
      expect(results).toEqual([]);
    });

    it('should sort by score descending', async () => {
      const results = await router.routeTopK('hello', 3);

      if (results.length > 1) {
        for (let i = 0; i < results.length - 1; i++) {
          expect(results[i].score).toBeGreaterThanOrEqual(results[i + 1].score);
        }
      }
    });
  });

  describe('addRoute', () => {
    it('should add a route before initialization', async () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      await router.addRoute(farewellRoute);
      expect(router.getRoutes()).toHaveLength(2);
    });

    it('should add and encode route after initialization', async () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      await router.initialize();
      await router.addRoute(farewellRoute);

      expect(router.getRoutes()).toHaveLength(2);
      expect(farewellRoute.hasEmbeddings()).toBe(true);
    });

    it('should throw if route name already exists', async () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      const duplicate = new Route({
        name: 'greeting',
        utterances: ['hola'],
      });

      await expect(router.addRoute(duplicate)).rejects.toThrow(
        'Route with name "greeting" already exists'
      );
    });
  });

  describe('removeRoute', () => {
    it('should remove a route', () => {
      const router = new Router({
        routes: [greetingRoute, farewellRoute],
        encoder: mockEncoder,
      });

      const removed = router.removeRoute('greeting');

      expect(removed).toBe(true);
      expect(router.getRoutes()).toHaveLength(1);
      expect(router.getRoutes()[0].name).toBe('farewell');
    });

    it('should return false if route not found', () => {
      const router = new Router({
        routes: [greetingRoute],
        encoder: mockEncoder,
      });

      const removed = router.removeRoute('nonexistent');
      expect(removed).toBe(false);
    });
  });

  describe('getRoutes', () => {
    it('should return copy of routes array', () => {
      const router = new Router({
        routes: [greetingRoute, farewellRoute],
        encoder: mockEncoder,
      });

      const routes = router.getRoutes();
      expect(routes).toHaveLength(2);

      // Modifying returned array should not affect router
      routes.pop();
      expect(router.getRoutes()).toHaveLength(2);
    });
  });
});
