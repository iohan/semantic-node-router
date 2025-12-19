/**
 * OpenAI encoder example
 * Demonstrates semantic routing with OpenAI embeddings
 *
 * Requirements:
 * - Set OPENAI_API_KEY environment variable
 * - Or pass apiKey in config
 */

import { Router, Route, OpenAIEncoder } from "../src/index.js";

async function main() {
  console.log("=== OpenAI Semantic Routing Example ===\n");

  // Create OpenAI encoder
  // API key will be read from OPENAI_API_KEY environment variable
  const encoder = new OpenAIEncoder({
    model: "text-embedding-3-small", // or 'text-embedding-3-large'
    scoreThreshold: 0.5,
  });

  console.log(`Using encoder: ${encoder.name}\n`);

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

  // Create router with custom settings
  const router = new Router({
    routes,
    encoder,
    aggregationMethod: "max",
  });

  // Initialize
  console.log("Initializing router (encoding utterances)...");
  await router.initialize();
  console.log("✓ Router initialized!\n");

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

  for (const query of queries) {
    const result = await router.route(query);

    console.log(`\nQuery: "${query}"`);
    console.log(`Route: ${result.route || "NO MATCH"}`);
    console.log(`Score: ${result.score.toFixed(3)}`);
    console.log("─".repeat(60));
  }

  // Demonstrate dynamic route addition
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
}

// Run example
main().catch((error) => {
  console.error("Error:", error.message);
  if (error.message.includes("API key")) {
    console.log("\nMake sure to set your OPENAI_API_KEY environment variable:");
    console.log('export OPENAI_API_KEY="your-api-key-here"');
  }
  process.exit(1);
});
