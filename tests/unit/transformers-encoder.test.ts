import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TransformersEncoder } from '../../src/encoders/transformers.encoder.js';
import { EncodingError, ValidationError } from '../../src/errors/index.js';

// Mock the @huggingface/transformers module
vi.mock('@huggingface/transformers', () => {
  const mockPipeline = vi.fn(async () => {
    return async (text: string, options?: any) => {
      // Return a simple mock embedding based on text length
      const embedding = new Array(384).fill(0).map((_, i) => (text.length * i) / 1000);
      return {
        data: embedding,
        tolist: () => embedding,
      };
    };
  });

  return {
    pipeline: mockPipeline,
    env: {
      cacheDir: '',
    },
  };
});

describe('TransformersEncoder', () => {
  describe('constructor', () => {
    it('should create encoder with default config', () => {
      const encoder = new TransformersEncoder();

      expect(encoder.name).toContain('transformers');
      expect(encoder.scoreThreshold).toBe(0.5);
      expect(encoder.isReady()).toBe(false);
    });

    it('should create encoder with custom config', () => {
      const encoder = new TransformersEncoder({
        modelName: 'Xenova/all-mpnet-base-v2',
        quantized: false,
        scoreThreshold: 0.7,
        device: 'cpu',
      });

      expect(encoder.name).toContain('all-mpnet-base-v2');
      expect(encoder.scoreThreshold).toBe(0.7);
    });

    it('should use default model name', () => {
      const encoder = new TransformersEncoder();
      expect(encoder.name).toContain('all-MiniLM-L6-v2');
    });

    it('should sanitize model name in encoder name', () => {
      const encoder = new TransformersEncoder({
        modelName: 'Xenova/test-model',
      });

      expect(encoder.name).toBe('transformers-Xenova-test-model');
    });
  });

  describe('initialize', () => {
    it('should initialize successfully', async () => {
      const encoder = new TransformersEncoder();
      expect(encoder.isReady()).toBe(false);

      await encoder.initialize();

      expect(encoder.isReady()).toBe(true);
    });

    it('should not reinitialize if already initialized', async () => {
      const encoder = new TransformersEncoder();

      await encoder.initialize();
      const firstInit = encoder.isReady();

      await encoder.initialize(); // Call again
      const secondInit = encoder.isReady();

      expect(firstInit).toBe(true);
      expect(secondInit).toBe(true);
    });

    it('should accept custom cache directory', async () => {
      const encoder = new TransformersEncoder({
        cacheDir: '/tmp/transformers-cache',
      });

      await encoder.initialize();

      expect(encoder.isReady()).toBe(true);
    });
  });

  describe('encode', () => {
    let encoder: TransformersEncoder;

    beforeEach(async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();
    });

    it('should throw error if not initialized', async () => {
      const uninitializedEncoder = new TransformersEncoder();

      await expect(uninitializedEncoder.encode('test')).rejects.toThrow(EncodingError);
      await expect(uninitializedEncoder.encode('test')).rejects.toThrow('must be initialized');
    });

    it('should encode single text', async () => {
      const result = await encoder.encode('hello world');

      expect(result).toBeInstanceOf(Array);
      expect(result.length).toBe(1);
      expect(result[0]).toBeInstanceOf(Array);
      expect(result[0].length).toBeGreaterThan(0);
    });

    it('should encode multiple texts', async () => {
      const texts = ['hello', 'world', 'test'];
      const result = await encoder.encode(texts);

      expect(result).toBeInstanceOf(Array);
      expect(result.length).toBe(3);
      result.forEach(embedding => {
        expect(embedding).toBeInstanceOf(Array);
        expect(embedding.length).toBeGreaterThan(0);
      });
    });

    it('should return empty array for empty input array', async () => {
      const result = await encoder.encode([]);

      expect(result).toEqual([]);
    });

    it('should filter out empty texts', async () => {
      const texts = ['hello', '', '  ', 'world'];
      const result = await encoder.encode(texts);

      expect(result.length).toBe(2); // Only 'hello' and 'world'
    });

    it('should throw ValidationError if all texts are empty', async () => {
      await expect(encoder.encode('')).rejects.toThrow(ValidationError);
      await expect(encoder.encode('   ')).rejects.toThrow(ValidationError);
      await expect(encoder.encode(['', '  ', '   '])).rejects.toThrow(ValidationError);
    });

    it('should return numeric embeddings', async () => {
      const result = await encoder.encode('test');

      expect(result[0].every(val => typeof val === 'number')).toBe(true);
    });

    it('should handle different text lengths', async () => {
      const short = await encoder.encode('hi');
      const long = await encoder.encode('this is a much longer sentence with many more words');

      expect(short[0]).toBeInstanceOf(Array);
      expect(long[0]).toBeInstanceOf(Array);
      expect(short[0].length).toBe(long[0].length); // Same embedding dimension
    });
  });

  describe('encodeBatch', () => {
    let encoder: TransformersEncoder;

    beforeEach(async () => {
      encoder = new TransformersEncoder();
      await encoder.initialize();
    });

    it('should encode texts in batches', async () => {
      const texts = Array.from({ length: 10 }, (_, i) => `text ${i}`);
      const result = await encoder.encodeBatch(texts, 3);

      expect(result.length).toBe(10);
      result.forEach(embedding => {
        expect(embedding).toBeInstanceOf(Array);
        expect(embedding.length).toBeGreaterThan(0);
      });
    });

    it('should handle empty batch', async () => {
      const result = await encoder.encodeBatch([]);

      expect(result).toEqual([]);
    });
  });

  describe('isReady', () => {
    it('should return false before initialization', () => {
      const encoder = new TransformersEncoder();

      expect(encoder.isReady()).toBe(false);
    });

    it('should return true after initialization', async () => {
      const encoder = new TransformersEncoder();

      await encoder.initialize();

      expect(encoder.isReady()).toBe(true);
    });
  });

  describe('configuration options', () => {
    it('should accept quantized option', async () => {
      const encoder = new TransformersEncoder({
        quantized: true,
      });

      await encoder.initialize();

      expect(encoder.isReady()).toBe(true);
    });

    it('should accept device option', async () => {
      const encoder = new TransformersEncoder({
        device: 'cpu',
      });

      await encoder.initialize();

      expect(encoder.isReady()).toBe(true);
    });

    it('should accept custom model name', async () => {
      const encoder = new TransformersEncoder({
        modelName: 'Xenova/all-mpnet-base-v2',
      });

      expect(encoder.name).toContain('all-mpnet-base-v2');
    });
  });
});
