import { mkdirSync, readFileSync, copyFileSync, writeFileSync, existsSync } from 'node:fs';
import { build } from 'esbuild';

mkdirSync('public', { recursive: true });
const frontend = await build({
  entryPoints: ['web/app.js'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
});
const html = readFileSync('web/index.html', 'utf8');
const css = readFileSync('web/style.css', 'utf8');
const appJs = frontend.outputFiles[0].text;
const assets = {
  '/': html,
  '/style.css': css,
  '/app.js': appJs,
};
writeFileSync('public/index.html', html);
writeFileSync('public/style.css', css);
writeFileSync('public/app.js', appJs);
await build({
  entryPoints: ['worker/index.js'],
  outfile: 'dist/server/index.js',
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  banner: { js: 'const assets = ' + JSON.stringify(assets) + ';' },
});
if (existsSync('.openai/hosting.json')) {
  mkdirSync('dist/.openai', { recursive: true });
  copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json');
}
