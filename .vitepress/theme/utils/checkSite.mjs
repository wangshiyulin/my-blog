
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { themeConfig } from "../assets/themeConfig.mjs";
import { getAllPosts } from "./getPostData.mjs";

const site = new URL(themeConfig.siteMeta.site);
const dist = path.resolve(".vitepress/dist");
const files = new Set(readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => path.relative(dist, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/")));
const text = name => readFileSync(path.join(dist, name), "utf8");
const errors = new Set();
const external = new Set();
const decode = value => value.replace(/&(amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi, (_, entity) => {
  if (entity.startsWith("#")) return String.fromCodePoint(entity[1].toLowerCase() === "x"
    ? Number.parseInt(entity.slice(2), 16) : Number(entity.slice(1)));
  return { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" }[entity.toLowerCase()];
});
const attrs = tag => Object.fromEntries([...tag.matchAll(/\s([-\w:]+)=("([^"]*)"|'([^']*)')/g)]
  .map(([, name,, double, single]) => [name.toLowerCase(), decode(double ?? single)]));
const inspect = (html, element) => [...html.matchAll(new RegExp("<" + element + "\\b[^>]*>", "gi"))].map(match => attrs(match[0]));

const route = file => file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
const outputFor = url => {
  if (url.pathname === "/") return files.has("index.html") ? "index.html" : undefined;
  const relative = decodeURIComponent(url.pathname).slice(1);
  return [relative, relative.replace(/\/?$/, "/") + "index.html", relative + ".html"]
    .find(file => files.has(file));
};
const articles = new Set((await getAllPosts()).map(post => new URL(post.regularPath, site).href));
const canonicals = new Set();
const titles = new Set();
const descriptions = new Set();
const sitemap = text("sitemap.xml");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => decode(match[1]));

if (!sitemapUrls.length || new Set(sitemapUrls).size !== sitemapUrls.length) errors.add("Sitemap 缺失或 URL 重复");
if (!/^google\.com,\s*pub-\d{16},\s*DIRECT,\s*f08c47fec0942fa0\s*$/m.test(text("ads.txt"))) {
  errors.add("ads.txt 缺少 Google DIRECT 声明");
}
if (!text("robots.txt").includes("Sitemap: " + new URL("/sitemap.xml", site).href)) {
  errors.add("robots.txt 缺少 sitemap 地址");
}

for (const file of files) {
  if (!file.endsWith(".html")) continue;
  const html = text(file);
  const [head, body = ""] = html.split("</head>");
  const url = new URL("/" + route(file), site);
  const meta = inspect(head, "meta");
  const noindex = meta.some(item => /^(robots|googlebot)$/i.test(item.name) && /\b(noindex|none)\b/i.test(item.content));
  const adScripts = inspect(html, "script").filter(item => /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/.test(item.src));
  if (adScripts.length > 1 || (noindex && adScripts.length)) errors.add(file + " 广告脚本重复或进入 noindex 页面");
  if (!noindex) {
    const canonical = inspect(head, "link").filter(item => item.rel === "canonical");
    const title = head.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
    const description = meta.find(item => item.name === "description")?.content?.trim();
    if (canonical.length !== 1 || canonical[0].href !== url.href) errors.add(file + " canonical 与输出路径不一致");
    if (!title || titles.has(title)) errors.add(file + " 缺少独立标题");
    if (!description || descriptions.has(description)) errors.add(file + " 缺少独立描述");
    if (title) titles.add(title);
    if (description) descriptions.add(description);
    const og = Object.fromEntries(meta.filter(item => item.property?.startsWith("og:")).map(item => [item.property, item.content]));
    if (!og["og:title"] || !og["og:description"] || og["og:url"] !== url.href) errors.add(file + " Open Graph 缺失或不一致");
    if (!head.includes('lang="' + themeConfig.siteMeta.lang + '"')) errors.add(file + " 缺少页面语言");
    if (!/<h1(?:\s|>)/i.test(body)) errors.add(file + " 缺少静态主标题");
    if (articles.has(url.href) && (!body.includes('id="page-content"') || !body.includes('class="post-article'))) {
      errors.add(file + " 缺少静态文章正文");
    }
    canonicals.add(url.href);
  }

  for (const [element, attr] of [["a", "href"], ["img", "src"]]) {
    for (const item of inspect(body, element)) {
      if (element === "img" && !Object.hasOwn(item, "alt")) errors.add(file + " 图片缺少 alt 属性");
      const target = item[attr];
      if (!target || target.startsWith("#")) continue;
      let link;
      try {
        link = new URL(target, url);
        if (!/^https?:$/.test(link.protocol)) continue;
        if (link.hostname !== site.hostname) {
          link.hash = "";
          external.add(link.href);
          continue;
        }
        if (!outputFor(link)) errors.add(file + " → " + link.pathname);
      } catch {
        errors.add(file + " 路径无效 → " + target);
      }
    }
  }
}

for (const url of sitemapUrls) if (!canonicals.has(url)) errors.add("Sitemap 含不可索引或无效 URL → " + url);
for (const url of [...canonicals, ...articles]) if (!sitemapUrls.includes(url)) errors.add("Sitemap 缺少规范网址 → " + url);
if (process.argv.includes("--list-external")) {
  console.log([...external].sort().join("\n"));
} else if (errors.size) {
  console.error([...errors].join("\n"));
  process.exitCode = 1;
} else {
  console.log("站点检查通过：" + sitemapUrls.length + " 个规范 URL，" + articles.size + " 篇静态文章，" + external.size + " 个外部链接或资源。");
}
