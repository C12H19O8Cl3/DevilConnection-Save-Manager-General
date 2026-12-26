/** 变量编辑所属的存档文件名 */
export const VARIABLE_SAVE_FILES = Object.freeze({
  sf: 'DevilConnection_sf.sav',
  f: 'DevilConnection_tyrano_data.sav'
});

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * 判断两份由 JSON 解析得到的存档数据是否一致。
 * 对象键的顺序不影响结果，数组元素顺序参与比较。
 */
export function isSameSaveData(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;

  const aIsArray = Array.isArray(a);
  if (aIsArray !== Array.isArray(b)) return false;

  if (aIsArray) {
    if (a.length !== b.length) return false;
    return a.every((item, index) => isSameSaveData(item, b[index]));
  }

  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every(key =>
    Object.prototype.hasOwnProperty.call(b, key) && isSameSaveData(a[key], b[key])
  );
}

/**
 * 把编辑后的变量写入给定的存档数据结构（不会改动页面内存中的对象）。
 * @param {object} root 存档文件的完整数据
 * @param {'sf'|'f'} source 变量来源
 * @param {{slotIndex?: number, name: string, value: unknown}} edit 本次修改
 */
export function setEditedVariable(root, source, { slotIndex, name, value }) {
  if (source === 'sf') {
    if (!isPlainObject(root)) {
      throw new Error('全局系统变量存档格式异常，无法保存。');
    }
    root[name] = value;
    return;
  }

  if (source === 'f') {
    const target = root?.data?.[slotIndex]?.stat?.f;
    if (!isPlainObject(target)) {
      throw new Error('磁盘存档中不存在当前编辑的魔法书存档，无法保存。');
    }
    target[name] = value;
    return;
  }

  throw new Error(`未知的变量来源：${source}`);
}

export function decodeSaveData(raw) {
  return JSON.parse(decodeURIComponent(raw));
}

export function encodeSaveData(data) {
  return encodeURIComponent(JSON.stringify(data));
}
