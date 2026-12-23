import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';

const config = [
  ...next,
  ...ts,
  {
    // Pages link with plain <a>, not next/link: the soft page fade comes from the
    // CSS rule @view-transition, which needs whole-document navigation.
    rules: { '@next/next/no-html-link-for-pages': 'off' },
  },
  {
    // .maister holds other projects (scratch); studio/ is the Sanity Studio, a package of its own
    // with its own typecheck; the rest is build output.
    ignores: ['.next/**', '.open-next/**', '.wrangler/**', '.maister/**', 'studio/**', 'next-env.d.ts', 'coverage/**', 'playwright-report/**', 'test-results/**'],
  },
];

export default config;
