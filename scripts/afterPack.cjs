// Applique build/icon.ico sur l'exécutable AVANT qu'electron-builder
// n'emballe la version portable. (postbuild-win le faisait trop tard,
// après que le .exe portable était déjà généré, donc l'icône restait
// celle par défaut d'Electron.)
const path = require('path');
const fs = require('fs');

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;

  const ResEdit = await import('resedit');
  const exePath = path.join(context.appOutDir, 'Jisho.exe');
  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');

  if (!fs.existsSync(exePath) || !fs.existsSync(iconPath)) {
    console.warn('[afterPack] exe ou icône introuvable, étape ignorée:', exePath, iconPath);
    return;
  }

  const exeData = fs.readFileSync(exePath);
  const exe = ResEdit.NtExecutable.from(exeData);
  const res = ResEdit.NtExecutableResource.from(exe);

  const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(iconPath));
  const iconGroups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);

  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    iconGroups[0].id,
    1033,
    iconFile.icons.map(i => i.data)
  );

  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('[afterPack] Icône appliquée sur', exePath);
};
