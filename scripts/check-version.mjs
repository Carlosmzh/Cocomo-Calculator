import { readFileSync } from 'node:fs';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const cargoToml = readFileSync(new URL('../src-tauri/Cargo.toml', import.meta.url), 'utf8');
const tauriConfig = JSON.parse(readFileSync(new URL('../src-tauri/tauri.conf.json', import.meta.url), 'utf8'));
const cargoVersion = cargoToml.match(/^\[package\][\s\S]*?^version\s*=\s*"([^"]+)"/m)?.[1];

if (!cargoVersion) {
  console.error('Could not read the package version from src-tauri/Cargo.toml.');
  process.exit(1);
}

if (tauriConfig.version !== '../package.json') {
  console.error('src-tauri/tauri.conf.json must use ../package.json as its version source.');
  process.exit(1);
}

if (packageJson.version !== cargoVersion) {
  console.error(
    `Version mismatch: package.json is ${packageJson.version}, but src-tauri/Cargo.toml is ${cargoVersion}.`,
  );
  process.exit(1);
}

const releaseTag = process.env.GITHUB_REF_TYPE === 'tag'
  ? process.env.GITHUB_REF_NAME
  : undefined;
if (releaseTag && releaseTag !== `v${packageJson.version}`) {
  console.error(`Release tag ${releaseTag} does not match package version v${packageJson.version}.`);
  process.exit(1);
}

console.log(`Application version ${packageJson.version} is synchronized.`);
