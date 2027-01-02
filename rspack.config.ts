import path from 'node:path';
import { existsSync } from 'node:fs';
import { rspack, type Configuration } from '@rspack/core';
import { production } from './scripts/production';

const entryNames = ['module', 'script', 'game', 'preload', 'earlyload', 'inject_early'] as const;
const rootDir = __dirname;

export default (_env: unknown, argv: { mode?: string }): Configuration => {
  const isProduction = argv.mode === 'production';
  const entry: Record<string, string | string[]> = {};
  for (const name of entryNames) {
    const file = path.join(rootDir, 'src', name, 'main.ts');
    if (!existsSync(file)) continue;
    const compat = path.join(rootDir, 'src/compat', name + '.ts');
    entry[name] = existsSync(compat) ? [file, compat] : file;
  }
  if (!entry.module) throw new Error('Required module entry is missing: src/module/main.ts');

  const config: Configuration = {
    entry,
    output: {
      path: path.resolve(rootDir, 'dist'),
      filename: '[name].js',
      clean: true
    },
    devtool: isProduction ? false : 'inline-source-map',
    resolve: {
      extensions: ['.ts', '.js', '.twee'],
      alias: {
        '@': path.resolve(rootDir, 'src')
      }
    },
    module: {
      rules: [
        {
          test: /\.(css|md|twee|ya?ml)$/,
          type: 'asset/source'
        },
        {
          test: /\.ts$/,
          exclude: /node_modules/,
          use: {
            loader: 'builtin:swc-loader',
            options: {
              jsc: { parser: { syntax: 'typescript' } },
              env: { targets: '> 0.5%, not dead, not ie 11' }
            }
          },
          type: 'javascript/auto'
        }
      ]
    },
    performance: { hints: false }
  };

  return isProduction ? { ...config, ...production(rspack) } : config;
};
