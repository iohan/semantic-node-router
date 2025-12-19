/**
 * Transformers.js encoder example
 * Demonstrates local, offline semantic routing with Hugging Face models
 *
 * Requirements:
 * - Install @huggingface/transformers: npm install @huggingface/transformers
 * - First run will download the model (~80MB)
 * - No API key required - runs completely offline!
 */

import { Router, Route, TransformersEncoder } from "../src/index.js";

async function main() {
  console.log("=== Transformers.js Local Semantic Routing Example ===\n");

  // Create Transformers.js encoder
  // This will use local models - no API calls!
  const encoder = new TransformersEncoder({
    modelName: "Xenova/all-MiniLM-L6-v2", // Fast, lightweight model
    quantized: true, // Use quantized version for smaller size
    scoreThreshold: 0.5,
  });

  console.log(`Using encoder: ${encoder.name}`);
  console.log("Model: Xenova/all-MiniLM-L6-v2 (384-dim embeddings)\n");

  // Initialize encoder (load model)
  console.log("Initializing encoder (loading model)...");
  console.log("⚠️  First run will download model (~80MB), please wait...");

  const initStart = Date.now();
  await encoder.initialize();
  const initDuration = Date.now() - initStart;

  console.log(`✓ Encoder initialized in ${initDuration}ms!\n`);

  // Define routes for a customer support chatbot
  const routes = [
    new Route({
      name: "technical_support",
      utterances: [
        "my app is crashing",
        "I got an error message",
        "the software is not working",
        "technical problem",
        "bug report",
      ],
      description: "Technical issues and bugs",
    }),
    new Route({
      name: "billing",
      utterances: [
        "I was charged twice",
        "billing question",
        "invoice problem",
        "subscription cost",
        "payment issue",
      ],
      description: "Billing and payment inquiries",
    }),
    new Route({
      name: "account_management",
      utterances: [
        "how do I reset my password",
        "change email address",
        "delete my account",
        "update profile",
        "login problem",
      ],
      description: "Account settings and access",
    }),
    new Route({
      name: "general_inquiry",
      utterances: [
        "what features do you offer",
        "how does this work",
        "general question",
        "tell me more about your service",
      ],
      description: "General information requests",
    }),
  ];

  // Create router
  const router = new Router({
    routes,
    encoder,
    aggregationMethod: "max",
  });

  // Initialize router (encode all utterances)
  console.log("Initializing router (encoding utterances)...");
  const routerInitStart = Date.now();
  await router.initialize();
  const routerInitDuration = Date.now() - routerInitStart;
  console.log(`✓ Router initialized in ${routerInitDuration}ms!\n`);

  // Test queries
  const queries = [
    "The app keeps freezing on my phone",
    "Why was I billed $50?",
    "I forgot my password and need to reset it",
    "What integrations are available?",
    "I received an error code 500",
  ];

  console.log("Routing customer queries:\n");
  console.log("─".repeat(60));

  // Track total routing time
  let totalRoutingTime = 0;

  for (const query of queries) {
    const routeStart = Date.now();
    const result = await router.route(query);
    const routeDuration = Date.now() - routeStart;
    totalRoutingTime += routeDuration;

    console.log(`\nQuery: "${query}"`);
    console.log(`Route: ${result.route || "NO MATCH"}`);
    console.log(`Score: ${result.score.toFixed(3)}`);
    console.log(`Latency: ${routeDuration}ms`);
    console.log("─".repeat(60));
  }

  console.log(`\nAverage routing latency: ${(totalRoutingTime / queries.length).toFixed(1)}ms`);
  console.log("✨ All operations run completely offline!\n");

  // Demonstrate top-K routing
  console.log("=== Top-K Routing Example ===\n");

  const ambiguousQuery = "I have a problem with my subscription";
  console.log(`Ambiguous query: "${ambiguousQuery}"\n`);

  const topKResults = await router.routeTopK(ambiguousQuery, 3);

  console.log("Top 3 matches:");
  topKResults.forEach((result, index) => {
    console.log(`  ${index + 1}. ${result.route} (score: ${result.score.toFixed(3)})`);
  });

  // Performance comparison
  console.log("\n=== Performance Comparison ===\n");
  console.log("Transformers.js (Local):");
  console.log(`  - Latency: ~${(totalRoutingTime / queries.length).toFixed(0)}ms per query`);
  console.log("  - Cost: $0.00 (completely free!)");
  console.log("  - Offline: Yes ✓");
  console.log("  - Privacy: Data never leaves your machine ✓");
  console.log("\nOpenAI API (for comparison):");
  console.log("  - Latency: ~350ms per query");
  console.log("  - Cost: $0.002 per 1000 requests");
  console.log("  - Offline: No");
  console.log("  - Privacy: Data sent to OpenAI");

  // Dynamic route addition
  console.log("\n=== Dynamic Route Management ===\n");

  const newRoute = new Route({
    name: "refund_request",
    utterances: [
      "I want a refund",
      "money back guarantee",
      "cancel and refund",
      "return policy",
    ],
    description: "Refund and return requests",
  });

  console.log("Adding new route: refund_request");
  await router.addRoute(newRoute);

  const refundQuery = "I would like to get my money back";
  const refundResult = await router.route(refundQuery);

  console.log(`\nQuery: "${refundQuery}"`);
  console.log(`Route: ${refundResult.route}`);
  console.log(`Score: ${refundResult.score.toFixed(3)}`);

  console.log("\n✅ Example completed successfully!");
}

// Run example
main().catch((error) => {
  console.error("Error:", error.message);

  if (error.message.includes("@huggingface/transformers")) {
    console.log("\nTransformers.js is not installed. Install it with:");
    console.log("  npm install @huggingface/transformers");
  } else if (error.message.includes("must be initialized")) {
    console.log("\nMake sure to call await encoder.initialize() before using the router!");
  }

  process.exit(1);
});
