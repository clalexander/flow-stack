// @ts-check
import { fileURLToPath } from 'node:url';

import react from '@astrojs/react';
import starlight from '@astrojs/starlight';
import { defineConfig, fontProviders } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';
import starlightThemeNova from 'starlight-theme-nova';
import starlightTypeDoc, { typeDocSidebarGroup } from 'starlight-typedoc';

import { npmPackageUrl, repository } from './src/site.ts';

// GitHub Pages serves the project site under the repository name. The standalone examples are
// built with the same base and copied beside the docs (.github/scripts/build-pages-examples.ts).
const base = '/flow-stack';

// The pages that lived at these flat Jekyll URLs moved into sections; keep old links working.
const typeReferencePages = [
  'shared-and-state',
  'actions-and-controller',
  'routes-and-guards',
  'transitions',
  'react-and-callbacks',
];

// Astro does not add the base to redirect targets, so each target names it.
const apiOverview = `${base}/api/readme/`;
const redirects = {
  '/get-started': `${base}/getting-started/installation/`,
  '/installation': `${base}/getting-started/installation/`,
  '/quick-start': `${base}/getting-started/quick-start/`,
  '/concepts': `${base}/getting-started/concepts/`,
  '/guides': `${base}/guides/provider/`,
  '/provider': `${base}/guides/provider/`,
  '/viewport': `${base}/guides/viewport/`,
  '/accessibility': `${base}/guides/accessibility/`,
  '/guards-and-matchers': `${base}/guides/guards-and-matchers/`,
  '/api': apiOverview,
  '/reference': apiOverview,
  '/types': apiOverview,
  ...Object.fromEntries(
    typeReferencePages.map((page) => [`/types/${page}`, apiOverview]),
  ),
};

export default defineConfig({
  site: 'https://clalexander.github.io',
  base,
  redirects,
  // The display typeface of the home page title (src/components/Hero.astro). Astro downloads it
  // at build time and serves it with the site.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Bricolage Grotesque',
      cssVariable: '--font-display',
      weights: [800],
      styles: ['normal'],
    },
  ],
  integrations: [
    starlight({
      title: 'Flow Stack',
      description:
        'Container-native, stack-based navigation for React: push and pop flows inside any sidebar, sheet, modal, or panel.',
      // src/pages/favicon.svg.ts serves the logo at this path.
      favicon: '/favicon.svg',
      logo: { src: './src/assets/logo.svg' },
      social: [
        { icon: 'github', label: 'GitHub', href: repository },
        { icon: 'npm', label: 'npm', href: npmPackageUrl },
      ],
      editLink: { baseUrl: `${repository}/edit/dev/apps/docs/` },
      customCss: ['./src/styles/theme.css'],
      components: {
        // Shows the library version beside the title, on top of the Nova theme's own title.
        SiteTitle: './src/components/SiteTitle.astro',
        // Adds the copyright, license, issue link, and Starlight credit below Starlight's footer.
        Footer: './src/components/Footer.astro',
        // Adds a backdrop behind the home page hero and sets its title in the display typeface.
        Hero: './src/components/Hero.astro',
      },
      sidebar: [
        {
          label: 'Getting started',
          items: [{ autogenerate: { directory: 'getting-started' } }],
        },
        {
          label: 'Guides',
          items: [{ autogenerate: { directory: 'guides' } }],
        },
        {
          label: 'Examples',
          items: [{ autogenerate: { directory: 'examples' } }],
        },
        { label: 'Resources', items: ['changelog'] },
        typeDocSidebarGroup,
      ],
      plugins: [
        starlightThemeNova({
          nav: [
            { label: 'Docs', href: `${base}/getting-started/installation/` },
            { label: 'API', href: apiOverview },
            { label: 'Examples', href: `${base}/examples/` },
            { label: 'Changelog', href: `${base}/changelog/` },
          ],
        }),
        // Generates the API reference from the library's TSDoc on every build, so it always
        // matches the source being deployed.
        starlightTypeDoc({
          entryPoints: ['../../src/index.ts'],
          tsconfig: '../../tsconfig.build.json',
          output: 'api',
          sidebar: { label: 'API reference', collapsed: true },
          typeDoc: {
            excludeInternal: true,
            readme: 'none',
            // Runtime exports carry @group tags; everything else falls under its kind.
            groupOrder: ['Components', 'Hooks', 'Controller', '*'],
          },
        }),
        // Pages link to the standalone examples by their full URL: they are separate Vite apps
        // copied into the Pages site after the docs build, so a local preview cannot serve them.
        starlightLinksValidator(),
      ],
    }),
    react(),
  ],
  vite: {
    resolve: {
      // Demos run against the library source at the deployed commit, like the examples do.
      alias: {
        'flow-stack': fileURLToPath(
          new URL('../../src/index.ts', import.meta.url),
        ),
        // The Examples pages embed the standalone examples' own components.
        '@examples': fileURLToPath(new URL('../../examples', import.meta.url)),
      },
      // The library source resolves React from the repository root; one copy keeps hooks working.
      dedupe: ['react', 'react-dom'],
    },
  },
});
