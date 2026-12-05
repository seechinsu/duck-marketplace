import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json';

// S13 (docs/bun-pilot.md): Next.js and the Prisma CLI run on Bun. This keeps the required CI job
// red if a script loses `--bun`; `bun run check:bun-runtime` checks the running processes.
const { scripts } = packageJson;

describe('package.json runtime scripts', () => {
  it.each(['dev', 'build', 'start'] as const)('%s runs Next.js on Bun', (name) => {
    expect(scripts[name]).toMatch(new RegExp(`^bun --bun next ${name}( |$)`));
  });

  it.each(['db:generate', 'db:push', 'db:migrate', 'db:migrate:deploy', 'db:studio'] as const)(
    '%s runs the Prisma CLI on Bun',
    (name) => {
      expect(scripts[name]).toMatch(/^bunx --bun prisma /);
    },
  );
});
