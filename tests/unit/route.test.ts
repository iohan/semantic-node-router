import { describe, it, expect } from 'vitest';
import { Route } from '../../src/core/route.js';

describe('Route', () => {
  describe('constructor', () => {
    it('should create a route with valid config', () => {
      const route = new Route({
        name: 'test-route',
        utterances: ['hello', 'hi'],
      });

      expect(route.name).toBe('test-route');
      expect(route.utterances).toEqual(['hello', 'hi']);
      expect(route.description).toBeUndefined();
      expect(route.scoreThreshold).toBeUndefined();
      expect(route.metadata).toEqual({});
    });

    it('should create a route with all options', () => {
      const route = new Route({
        name: 'test-route',
        utterances: ['hello'],
        description: 'A test route',
        scoreThreshold: 0.7,
        metadata: { category: 'greetings' },
      });

      expect(route.description).toBe('A test route');
      expect(route.scoreThreshold).toBe(0.7);
      expect(route.metadata).toEqual({ category: 'greetings' });
    });

    it('should throw if name is empty', () => {
      expect(() => new Route({
        name: '',
        utterances: ['hello'],
      })).toThrow('Route name cannot be empty');
    });

    it('should throw if utterances array is empty', () => {
      expect(() => new Route({
        name: 'test',
        utterances: [],
      })).toThrow('Route must have at least one utterance');
    });

    it('should throw if utterance is empty string', () => {
      expect(() => new Route({
        name: 'test',
        utterances: ['hello', ''],
      })).toThrow('Route utterances cannot be empty strings');
    });

    it('should throw if scoreThreshold is out of range', () => {
      expect(() => new Route({
        name: 'test',
        utterances: ['hello'],
        scoreThreshold: 1.5,
      })).toThrow('Score threshold must be between 0 and 1');

      expect(() => new Route({
        name: 'test',
        utterances: ['hello'],
        scoreThreshold: -0.1,
      })).toThrow('Score threshold must be between 0 and 1');
    });
  });

  describe('embeddings', () => {
    it('should set and get embeddings', () => {
      const route = new Route({
        name: 'test',
        utterances: ['hello', 'hi'],
      });

      const embeddings = [[1, 2, 3], [4, 5, 6]];
      route.setEmbeddings(embeddings);

      expect(route.getEmbeddings()).toEqual(embeddings);
      expect(route.hasEmbeddings()).toBe(true);
    });

    it('should throw if embeddings count mismatch', () => {
      const route = new Route({
        name: 'test',
        utterances: ['hello', 'hi'],
      });

      expect(() => route.setEmbeddings([[1, 2, 3]])).toThrow(
        'Number of embeddings (1) must match number of utterances (2)'
      );
    });

    it('should throw if embeddings have different dimensions', () => {
      const route = new Route({
        name: 'test',
        utterances: ['hello', 'hi'],
      });

      expect(() => route.setEmbeddings([[1, 2, 3], [4, 5]])).toThrow(
        'All embeddings must have the same dimension'
      );
    });

    it('should throw when getting embeddings before setting', () => {
      const route = new Route({
        name: 'test',
        utterances: ['hello'],
      });

      expect(() => route.getEmbeddings()).toThrow(
        'Embeddings not set for route "test"'
      );
    });

    it('should return false for hasEmbeddings before setting', () => {
      const route = new Route({
        name: 'test',
        utterances: ['hello'],
      });

      expect(route.hasEmbeddings()).toBe(false);
    });
  });

  describe('serialization', () => {
    it('should serialize to JSON', () => {
      const config = {
        name: 'test-route',
        utterances: ['hello', 'hi'],
        description: 'Test description',
        scoreThreshold: 0.7,
        metadata: { key: 'value' },
      };

      const route = new Route(config);
      const json = route.toJSON();

      expect(json).toEqual(config);
    });

    it('should deserialize from JSON', () => {
      const config = {
        name: 'test-route',
        utterances: ['hello', 'hi'],
        description: 'Test description',
      };

      const route = Route.fromJSON(config);

      expect(route.name).toBe(config.name);
      expect(route.utterances).toEqual(config.utterances);
      expect(route.description).toBe(config.description);
    });
  });
});
