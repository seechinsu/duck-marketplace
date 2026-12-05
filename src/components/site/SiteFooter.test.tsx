// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SiteFooter } from './SiteFooter';

afterEach(cleanup);

describe('SiteFooter', () => {
  it('maps every internal href to an existing App Router page and omits removed dead links', () => {
    render(<SiteFooter />);
    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    // No scheme (https:, mailto:) and no `//` prefix means internal, which must be root-relative.
    const internal = hrefs.filter((h) => !/^([a-z][a-z\d+.-]*:|\/\/)/i.test(h));
    expect(internal.length).toBeGreaterThan(0);
    for (const href of internal) {
      expect(href, `Internal link ${JSON.stringify(href)} must be root-relative`).toMatch(/^\//);
      const page = join(process.cwd(), 'src', 'app', href.split(/[?#]/)[0], 'page.tsx');
      expect(existsSync(page), `Missing ${href}`).toBe(true);
    }
    expect(hrefs.filter((h) => ['/blog', '/newsletter', '/social'].includes(h))).toEqual([]);
  });
});
