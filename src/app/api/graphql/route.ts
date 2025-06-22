import { createYoga } from 'graphql-yoga';
import { schema } from '@/graphql/schema';
import type { NextRequest } from 'next/server';

const yoga = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql',
  fetchAPI: { Request, Response },
});

export async function GET(request: NextRequest) {
  return yoga(request);
}

export async function POST(request: NextRequest) {
  return yoga(request);
} 