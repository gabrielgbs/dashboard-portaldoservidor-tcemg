const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const coreDir = path.join(srcDir, 'core');
const stylesDir = path.join(srcDir, 'styles');
const extSrcDir = path.join(srcDir, 'extension');
const iconsSrcDir = path.join(root, 'assets', 'icons');
const distDir = path.join(root, 'dist');
const extOutDir = path.join(distDir, 'edge-extension');
const extIconsOutDir = path.join(extOutDir, 'icons');

// Ordem explícita de concatenação dentro da IIFE única (sem dependências externas / npm)
const CORE_MODULES = [
  '01-config.js',
  '02-themes.js',
  '03-anti-fouc.js',
  '04-runtime-state-utils.js',
  '05-portal-client.js',
  '06-parsers.js',
  '07-domain-rules.js',
  '08-avisos-externos.js',
  '09-calendario-home.js',
  '10-notifier-m365.js',
  '11-sisorg.js',
  '12-shell-navbar.js',
  '13-notification-center.js',
  '14-home-render.js',
  '15-home-controller.js',
  '16-subpages-slim.js',
  '17-login.js',
  '18-frequencia-anual.js',
  '18b-curriculum-vitae.js',
  '19-bootstrap.js'
];

// Valida que todos os arquivos .js de src/core/ estão listados em CORE_MODULES
const actualCoreFiles = fs
  .readdirSync(coreDir)
  .filter((f) => f.endsWith('.js'))
  .sort();
const listedCoreSet = new Set(CORE_MODULES);
for (const file of actualCoreFiles) {
  if (!listedCoreSet.has(file)) {
    throw new Error(`Módulo não registrado em CORE_MODULES (scripts/build.cjs): src/core/${file}`);
  }
}

const usedStyles = new Set();
function inlineCssPlaceholders(jsSource, moduleName) {
  return jsSource.replace(/\/\*__CSS:([a-z0-9._-]+\.css)__\*\//gi, (_match, cssFile) => {
    const cssPath = path.join(stylesDir, cssFile);
    if (!fs.existsSync(cssPath)) {
      throw new Error(`Arquivo CSS ausente referenciado em src/core/${moduleName}: src/styles/${cssFile}`);
    }
    usedStyles.add(cssFile);
    const cssText = fs.readFileSync(cssPath, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
    if (cssText.includes('`')) {
      throw new Error(`Crase (\`) não suportada dentro de src/styles/${cssFile}`);
    }
    return `\n${cssText}\n`;
  });
}

const assembledModules = CORE_MODULES.map((file) => {
  const fullPath = path.join(coreDir, file);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Módulo listado em CORE_MODULES não encontrado: src/core/${file}`);
  }
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
  return inlineCssPlaceholders(raw, file);
});

// Valida que nenhum arquivo em src/styles/ ficou órfão
const actualStyleFiles = fs
  .readdirSync(stylesDir)
  .filter((f) => f.endsWith('.css'))
  .sort();
for (const cssFile of actualStyleFiles) {
  if (!usedStyles.has(cssFile)) {
    throw new Error(`Arquivo CSS não referenciado por nenhum módulo: src/styles/${cssFile}`);
  }
}

const core = `(function () {\n    'use strict';\n\n${assembledModules.join('\n')}\n})();\n`;

const manifestPath = path.join(extSrcDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const version = manifest.version;

const header = fs.readFileSync(path.join(srcDir, 'userscript-header.txt'), 'utf8').trimEnd();

// Garante sincronia de versão no cabeçalho do userscript e na constante APP_VERSION do core
const syncedHeader = header.replace(/^(\/\/\s*@version\s+).+$/m, `$1${version}`);
const syncedCore = core.replace(/^(\s*const APP_VERSION = ')[^']+(';)/m, `$1${version}$2`);

// 1. Gera o userscript autocontido na raiz
const userscriptOut = path.join(root, 'dashboard-portal-tcemg.user.js');
fs.writeFileSync(userscriptOut, `${syncedHeader}\n\n${syncedCore}`, 'utf8');

// 2. Monta a pasta dist/edge-extension/ (pronta para "Carregar sem pacote" no Edge)
fs.rmSync(extOutDir, { recursive: true, force: true });
fs.mkdirSync(extIconsOutDir, { recursive: true });

fs.copyFileSync(manifestPath, path.join(extOutDir, 'manifest.json'));
fs.copyFileSync(path.join(extSrcDir, 'background.js'), path.join(extOutDir, 'background.js'));
fs.writeFileSync(path.join(extOutDir, 'content.js'), syncedCore, 'utf8');

for (const size of [16, 32, 48, 128]) {
  const srcIcon = path.join(iconsSrcDir, `icon-${size}.png`);
  if (!fs.existsSync(srcIcon)) {
    throw new Error(`Ícone ausente: ${srcIcon}`);
  }
  fs.copyFileSync(srcIcon, path.join(extIconsOutDir, `icon-${size}.png`));
}

// 3. Gera o pacote .zip na raiz do manifest.json (formato exigido pelo Microsoft Partner Center)
const zipOut = path.join(distDir, `dashboard-portal-tcemg-edge-v${version}.zip`);
if (fs.existsSync(zipOut)) fs.unlinkSync(zipOut);

if (process.platform === 'win32') {
  // Usa ZipArchive diretamente com separador '/' (RFC ZIP), evitando '\' do Compress-Archive em validadores cloud
  const psScript = `
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $src = [System.IO.Path]::GetFullPath("${extOutDir}")
    $dst = [System.IO.Path]::GetFullPath("${zipOut}")
    if (Test-Path $dst) { Remove-Item $dst -Force }
    $zip = [System.IO.Compression.ZipFile]::Open($dst, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
      Get-ChildItem -Path $src -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($src.Length + 1).Replace('\\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      }
    } finally {
      $zip.Dispose()
    }
  `;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-r', zipOut, '.'], { cwd: extOutDir, stdio: 'inherit' });
}

// 4. Checa sintaxe JS de todos os artefatos gerados
for (const jsFile of [
  userscriptOut,
  path.join(extOutDir, 'content.js'),
  path.join(extOutDir, 'background.js')
]) {
  execFileSync(process.execPath, ['--check', jsFile], { stdio: 'inherit' });
}

console.log(`Build v${version} concluído com sucesso! (${CORE_MODULES.length} módulos JS + ${usedStyles.size} arquivos CSS)`);
console.log(`- Userscript: ${path.relative(root, userscriptOut)}`);
console.log(`- Extensão (unpacked): ${path.relative(root, extOutDir)}`);
console.log(`- Pacote Edge Store: ${path.relative(root, zipOut)}`);
