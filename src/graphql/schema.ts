import { createSchema } from 'graphql-yoga';
import { createServer } from 'node:http';

export const schema = createSchema({
  typeDefs: /* GraphQL */ `
    type Query {
      hello: String!
    }
  `,
  resolvers: {
    Query: {
      hello: () => 'Hello from Duck GraphQL!',
    },
  },
});

// Example server (for custom server setups)
// const server = createServer(
//   createYoga({ schema })
// );
// server.listen(4000, () => {
//   console.log('GraphQL Yoga running on http://localhost:4000/graphql');
// }); 