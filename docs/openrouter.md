# Using Extract LLMs Docs with OpenRouter

llm.energy (extract-llms-docs) extracts the llms.txt and llms-full.txt files that documentation sites publish and returns them in formats optimized for LLMs.

## What is OpenRouter?

[OpenRouter](https://openrouter.ai) provides unified access to 200+ AI models. The extracted docs can be passed as context to any model you call through OpenRouter.

## How It Works

1. **Extract** a documentation site's llms.txt or llms-full.txt
2. **Feed** the extracted docs to your OpenRouter-powered AI
3. **Get** accurate, context-aware responses

## Usage

```bash
# Download a site's llms-full.txt (or llms.txt) as markdown
curl "https://llm.energy/api/download?url=docs.stripe.com&format=markdown" -o llms.txt
```

## Using Extracted Docs with OpenRouter

```typescript
import OpenAI from 'openai';
import { readFileSync } from 'fs';

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

const docs = readFileSync('./llms.txt', 'utf-8');

const response = await client.chat.completions.create({
  model: 'anthropic/claude-sonnet-4',
  messages: [
    { role: 'system', content: `Project documentation:\n${docs}` },
    { role: 'user', content: 'How do I create a payment intent?' }
  ]
});
```

## Resources

- [GitHub](https://github.com/nirholas/extract-llms-docs)
- [OpenRouter Docs](https://openrouter.ai/docs)
