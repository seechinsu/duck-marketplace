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

export { handleRequest as GET, handleRequest as POST, handleRequest as OPTIONS };
