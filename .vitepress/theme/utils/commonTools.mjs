/**
 * 从文件名生成数字 ID
 * @param {string} fileName - 文件名
 * @returns {number} - 生成的数字ID
 */
export const generateId = (fileName = "") => {
  // 将文件名转换为哈希值
  let hash = 0;
  for (let i = 0; i < fileName.length; i++) {
    hash = (hash << 5) - hash + fileName.charCodeAt(i);
  }
  // 将哈希值转换为正整数
  const numericId = Math.abs(hash % 10000000000);
  return numericId;
};

export const normalizePostSlug = (slug) =>
  typeof slug === "string"
    ? slug.trim().replace(/^\/+|\/+$/g, "").replace(/\/{2,}/g, "/")
    : "";

const pendingAssets = new Map();

// 脚本和样式共享去重、失败清理与重试逻辑。
const loadAsset = (tag, url, { async = false, reload = false } = {}) => {
  if (typeof document === "undefined" || !url) return false;

  const address = new URL(url, document.baseURI).href;
  const key = tag + ":" + address;
  const script = tag === "script";
  const urlAttribute = script ? "src" : "href";
  const pending = pendingAssets.get(key);
  if (!reload && pending) return pending;

  const selector = script ? "script[src]" : "link[rel=stylesheet][href]";
  const existing = [...document.querySelectorAll(selector)].find((item) => item[urlAttribute] === address);
  if (!reload && existing) return Promise.resolve(existing);
  if (reload) existing?.remove();

  const element = document.createElement(tag);
  element[urlAttribute] = address;
  if (script) element.async = async;
  else element.rel = "stylesheet";

  const result = new Promise((resolve, reject) => {
    element.addEventListener("load", () => resolve(element), { once: true });
    element.addEventListener("error", reject, { once: true });
    document.head.appendChild(element);
  });
  pendingAssets.set(key, result);
  void result.catch(() => {
    element.remove();
    if (pendingAssets.get(key) === result) pendingAssets.delete(key);
  });
  return result;
};

export const loadScript = (url, options) => loadAsset("script", url, options);
export const loadCSS = (url) => loadAsset("link", url);
