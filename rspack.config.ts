import path from 'node:path';
import { existsSync } from 'node:fs';
import { rspack, type Configuration } from '@rspack/core';
import { production } from './scripts/production';

const entryDirectories = {
  module: 'modules',
  script: 'scripts',
  game: 'game',
  preload: 'preload',
  earlyload: 'earlyload',
  inject_early: 'inject_early'
};

const rootDir = __dirname;

export default (_env: unknown, argv: { mode?: string }): Configuration => {
  const isProduction = argv.mode === 'production';
  const entry: Record<string, string> = {};
  for (const [name, directory] of Object.entries(entryDirectories)) {
    const file = path.join(rootDir, 'src', directory, 'main.ts');
    if (existsSync(file)) entry[name] = file;
  }
  if (Object.keys(entry).length === 0)
    throw new Error('No rspack entries found. Add one of src/modules/main.ts, src/scripts/main.ts, src/game/main.ts, src/preload/main.ts, src/earlyload/main.ts, or src/inject_early/main.ts.');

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
