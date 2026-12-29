// Assembles dist/app, then zips it as an unsigned .wgt. Apps2Samsung signs it for each TV.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url)), out = join(root, 'dist/app'), nm = p => join(root, 'node_modules', p);
const { version } = JSON.parse(readFileSync(join(root, 'package.json')));
rmSync(join(root, 'dist'), { recursive: true, force: true });
cpSync(join(root, 'app'), out, { recursive: true, filter: s => !/\.DS_Store$/.test(s) });
mkdirSync(join(out, 'js/vendor'), { recursive: true }); mkdirSync(join(out, 'fonts'), { recursive: true });
copyFileSync(nm('hls.js/dist/hls.min.js'), join(out, 'js/vendor/hls.min.js'));
copyFileSync(nm('amazon-cognito-identity-js/dist/amazon-cognito-identity.min.js'), join(out, 'js/vendor/amazon-cognito-identity.min.js'));
for (const [pkg, w, n] of [['barlow-condensed', 600, 'bc600'], ['barlow', 500, 'b500']]) for (const [set, x] of [['latin', ''], ['latin-ext', 'x']])
  copyFileSync(nm(`@fontsource/${pkg}/files/${pkg}-${set}-${w}-normal.woff2`), join(out, `fonts/${n}${x}.woff2`));
const lic = [['hls.js', 'LICENSE'], ['amazon-cognito-identity-js', 'LICENSE.txt'], ['@fontsource/barlow', 'LICENSE'], ['@fontsource/barlow-condensed', 'LICENSE']]
  .map(([p, f]) => { const q = nm(`${p}/${f}`); return `== ${p} ==\n\n` + (existsSync(q) ? readFileSync(q, 'utf8') : `License: ${JSON.parse(readFileSync(nm(p + '/package.json'))).license}\n`); }).join('\n\n');
writeFileSync(join(out, 'THIRD-PARTY.txt'), lic);
const edit = (f, fn) => writeFileSync(join(out, f), fn(readFileSync(join(out, f), 'utf8')));
edit('config.xml', s => s.replace('version="0.0.0"', `version="${version}"`));
edit('js/app.js', s => s.replace('0.0.0-dev', version));
const wgt = join(root, `dist/OcheTV-${version}.wgt`);
execFileSync('zip', ['-q', '-r', '-X', wgt, '.'], { cwd: out });
const sum = createHash('sha256').update(readFileSync(wgt)).digest('hex');
writeFileSync(wgt + '.sha256', `${sum}  OcheTV-${version}.wgt\n`);
console.log(`dist/OcheTV-${version}.wgt  ${(readFileSync(wgt).length / 1024).toFixed(0)} KB`);
