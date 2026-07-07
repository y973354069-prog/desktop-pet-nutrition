import { protocol, net } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getUserPetsDir, getBuiltinPetsDir } from './paths';
import fs from 'node:fs';

/**
 * 注册 pet-asset:// 自定义协议，用于安全地加载宠物素材图片。
 * URL 形式：pet-asset://<folderId>/<fileName>
 * 会依次在"用户宠物目录"和"内置宠物目录"中查找对应文件夹。
 */
export function registerPetAssetProtocol() {
  protocol.handle('pet-asset', (request) => {
    const url = new URL(request.url);
    const folderId = decodeURIComponent(url.hostname);
    const fileName = decodeURIComponent(url.pathname.replace(/^\//, ''));

    const userPath = path.join(getUserPetsDir(), folderId, fileName);
    const builtinPath = path.join(getBuiltinPetsDir(), folderId, fileName);

    const targetPath = fs.existsSync(userPath) ? userPath : builtinPath;

    if (!fs.existsSync(targetPath)) {
      return new Response('Not Found', { status: 404 });
    }

    return net.fetch(pathToFileURL(targetPath).toString());
  });
}
