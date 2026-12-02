/** How one language turns a linter, type checker or coverage gate off for a line, block or file. */
export interface SuppressPatterns {
  /** Files it applies to. */
  file: RegExp;
  /** Every directive, global: each match is one suppression. */
  directive: RegExp;
}

/**
 * Inline suppressions by language. A check that passes because the work told its tool to look away passes for the
 * wrong reason, so the guard counts these before and after, as it counts skipped tests. Directives only, never the
 * words in prose: each pattern needs the comment or attribute syntax around it.
 */
export const SUPPRESS_PATTERNS: SuppressPatterns[] = [
  {
    // ESLint, oxlint, Biome, TypeScript, Flow, and the coverage tools' ignore hints
    file: /\.(m?[jt]sx?|c[jt]s|vue|svelte|astro)$/,
    directive:
      /(?:\/\/|\/\*)\s*(?:eslint-disable(?:-next-line|-line)?|oxlint-disable(?:-next-line|-line)?|biome-ignore(?:-all|-start)?|@ts-(?:ignore|expect-error|nocheck)|\$FlowFixMe|\$FlowIgnore|(?:istanbul|c8|v8)\s+ignore)\b/g,
  },
  {
    // flake8/ruff, mypy, pyright, pylint, coverage.py
    file: /\.pyi?$/,
    directive:
      /#\s*(?:noqa\b|type:\s*ignore\b|pyright:\s*(?:ignore|basic)\b|mypy:\s*ignore-errors\b|pylint:\s*disable\b|pragma:\s*no\s*(?:cover|branch)\b)/g,
  },
  {
    file: /\.go$/,
    directive: /\/\/\s*(?:nolint\b|lint:(?:ignore|file-ignore)\b)/g,
  },
  {
    // allow(…) and expect(…) on a lint, an item's or the whole crate's
    file: /\.rs$/,
    directive: /#!?\[\s*(?:allow|expect|cfg_attr\s*\([^\]]*?\b(?:allow|expect))\s*\(/g,
  },
  {
    file: /\.(java|kt|kts|groovy|scala)$/,
    directive:
      /@(?:SuppressWarnings|Suppress|SuppressFBWarnings)\b|\/\/\s*(?:NOSONAR\b|noinspection\b)|@file:Suppress\b/g,
  },
  {
    file: /\.(cs|fs|vb)$/,
    directive: /#pragma\s+warning\s+disable\b|\[(?:assembly:\s*)?SuppressMessage\b|\/\/\s*ReSharper\s+disable\b/g,
  },
  {
    file: /\.php$/,
    directive:
      /@(?:phpstan-ignore(?:-line|-next-line)?|psalm-suppress|codingStandardsIgnore\w*)\b|phpcs:(?:ignore|disable)\b|@codeCoverageIgnore\w*/g,
  },
  {
    file: /\.(rb|rake)$|(^|\/)(Gemfile|Rakefile)$/,
    directive: /#\s*(?:rubocop:(?:disable|todo)\b|steep:ignore\b|:nocov:|standard:disable\b)/g,
  },
  {
    file: /\.swift$/,
    directive: /\/\/\s*swiftlint:disable\b/g,
  },
  {
    file: /\.dart$/,
    directive: /\/\/\s*ignore(?:_for_file)?:/g,
  },
  {
    file: /\.exs?$/,
    directive: /#\s*credo:disable\b|@dialyzer\s+\{?\s*:no\w+/g,
  },
];
