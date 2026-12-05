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
    // Anything without a scheme (https:, mailto:) or a protocol-relative prefix is internal.
    const internal = hrefs.filter((h) => !/^([a-z][a-z\d+.-]*:|\/\/)/i.test(h));
    expect(internal.length).toBeGreaterThan(0);
    for (const href of internal) {
      // Relative hrefs ('about', '#top', '') resolve against the current page, so require
      // root-relative links instead of letting them bypass the route check below.
      expect(href, `Internal link ${JSON.stringify(href)} must be root-relative`).toMatch(/^\//);
      const route = href.split(/[?#]/)[0].replace(/^\/+/, '');
      expect(
        existsSync(join(process.cwd(), 'src', 'app', route, 'page.tsx')),
        `Missing ${href}`,
      ).toBe(true);
    }
    expect(hrefs).not.toEqual(expect.arrayContaining(['/blog']));
    expect(hrefs).not.toEqual(expect.arrayContaining(['/newsletter']));
    expect(hrefs).not.toEqual(expect.arrayContaining(['/social']));
  });
});
