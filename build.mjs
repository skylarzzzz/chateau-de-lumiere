import { copyFileSync, lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('.', import.meta.url)));
const output = join(root, 'dist');
const existing = lstatSync(output, { throwIfNoEntry: false });
if (existing) {
  if (!existing.isDirectory() || existing.isSymbolicLink() || realpathSync(output) !== output) {
    throw new Error('Build output must be a real dist directory inside the project.');
  }
  rmSync(output, { recursive: true });
}

function copy(relativePath) {
  const destination = join(output, relativePath);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(join(root, relativePath), destination);
}

for (const source of [
  'index.html',
  'manor/scene.js',
  'shared/build-helpers.js',
  'shared/engine.js',
  'shared/kit.js',
  'shared/ui.css',
]) {
  copy(source);
}

for (const module of [
  'build/three.module.js',
  'examples/jsm/controls/OrbitControls.js',
  'examples/jsm/environments/RoomEnvironment.js',
  'examples/jsm/geometries/RoundedBoxGeometry.js',
  'examples/jsm/postprocessing/EffectComposer.js',
  'examples/jsm/postprocessing/MaskPass.js',
  'examples/jsm/postprocessing/OutputPass.js',
  'examples/jsm/postprocessing/Pass.js',
  'examples/jsm/postprocessing/RenderPass.js',
  'examples/jsm/postprocessing/ShaderPass.js',
  'examples/jsm/postprocessing/UnrealBloomPass.js',
  'examples/jsm/shaders/CopyShader.js',
  'examples/jsm/shaders/LuminosityHighPassShader.js',
  'examples/jsm/shaders/OutputShader.js',
  'examples/jsm/utils/BufferGeometryUtils.js',
  'LICENSE',
]) {
  copy('node_modules/three/' + module);
}

const fonts = 'node_modules/@fontsource/cormorant-garamond';
copy(fonts + '/LICENSE');
for (const face of ['400.css', '400-italic.css', '500.css', '600.css']) {
  const stylesheet = fonts + '/' + face;
  copy(stylesheet);
  const css = readFileSync(join(root, stylesheet), 'utf8');
  for (const [, file] of css.matchAll(/url\(\.\/(files\/[a-z0-9-]+\.woff2?)\)/g)) {
    copy(fonts + '/' + file);
  }
}

writeFileSync(join(output, '.nojekyll'), '');
