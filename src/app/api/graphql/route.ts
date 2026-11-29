import { createYoga } from 'graphql-yoga';
import { useDisableIntrospection } from '@graphql-yoga/plugin-disable-introspection';
import { schema } from '@/graphql/schema';

const isProduction = process.env.NODE_ENV === 'production';

const { handleRequest } = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql',
  graphiql: !isProduction,
  plugins: isProduction ? [useDisableIntrospection()] : [],
});

// Next 15 type-checks route handler signatures; Yoga's own (request, serverContext) signature fails it.
const handler = (request: Request) => handleRequest(request, {});

export { handler as GET, handler as POST, handler as OPTIONS };
