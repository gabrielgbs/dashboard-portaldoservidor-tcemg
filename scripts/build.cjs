const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const extSrcDir = path.join(srcDir, 'extension');
const iconsSrcDir = path.join(root, 'assets', 'icons');
const distDir = path.join(root, 'dist');
const extOutDir = path.join(distDir, 'edge-extension');
const extIconsOutDir = path.join(extOutDir, 'icons');

const manifestPath = path.join(extSrcDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const version = manifest.version;

const header = fs.readFileSync(path.join(srcDir, 'userscript-header.txt'), 'utf8').trimEnd();
const core = fs.readFileSync(path.join(srcDir, 'dashboard-core.js'), 'utf8').trimStart();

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

console.log(`Build v${version} concluído com sucesso!`);
console.log(`- Userscript: ${path.relative(root, userscriptOut)}`);
console.log(`- Extensão (unpacked): ${path.relative(root, extOutDir)}`);
console.log(`- Pacote Edge Store: ${path.relative(root, zipOut)}`);
