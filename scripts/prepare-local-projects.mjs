import { constants } from 'node:fs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const directory = path.resolve('public');
const targetPath = path.join(directory, 'local-projects.json');
const backupPath = path.resolve('.local-projects', 'local-projects.json');

await mkdir(directory, { recursive: true });
try {
  // 既存の追加作品や同時起動時の書き込みを上書きせず、非公開バックアップ原本があれば優先復元する。
  await copyFile(backupPath, targetPath, constants.COPYFILE_EXCL);
  console.log('非公開バックアップからローカル追加作品を復元しました');
} catch (copyError) {
  if (copyError.code === 'EEXIST') {
    process.exit(0);
  }
  if (copyError.code !== 'ENOENT') {
    throw copyError;
  }
  try {
    // 排他的に作成し、既存の追加作品や同時起動時の書き込みを上書きしない。
    await writeFile(targetPath, '[]\n', { flag: 'wx' });
    console.log('ローカル追加作品の空ファイルを作成しました');
  } catch (writeError) {
    if (writeError.code !== 'EEXIST') throw writeError;
  }
}
