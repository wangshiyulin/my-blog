
const noindex = /\b(?:noindex|none)\b/i;
const absoluteUrl = (path, site) => new URL(path, site).href;

export function authoredDate(value) {
  if (typeof value !== "string") return undefined;
  const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2}) (\d{1,2}):(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return undefined;
  const [, year, month, day, hour, minute, second] = match;
  const dateTime = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${hour.padStart(2, "0")}:${minute}:${second}`;
  const wallTime = new Date(dateTime + "Z");
  // Date may normalize invalid dates such as February 31 instead of rejecting them.
  if (!Number.isFinite(wallTime.getTime()) || wallTime.toISOString().slice(0, 19) !== dateTime) {
    return undefined;
  }
  return new Date(dateTime + "+08:00").toISOString();
}

export function createPageMetadata(site, posts) {
  const postsBySlug = new Map(posts.map(post => [post.slug, post]));
  const indexable = new Map();
  const robots = ["meta", { name: "robots", content: "noindex,follow" }];

  function transformPageData(pageData) {
    const { frontmatter, relativePath } = pageData;
    if (relativePath === "404.md") return;
    const slug = typeof frontmatter.slug === "string" ? frontmatter.slug.trim().replace(/^\/+|\/+$/g, "") : "";
    const post = postsBySlug.get(slug);
    const pagePath = relativePath.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "");
    const canonical = absoluteUrl(post?.regularPath ?? "/" + pagePath, site.site);
    const head = frontmatter.head ??= [];
    const hasNoindex = head.some(([tag, attrs]) =>
      tag === "meta" && /^(robots|googlebot)$/i.test(attrs?.name) && noindex.test(attrs?.content),
    );
    if (frontmatter.sitemap === false || hasNoindex) {
      if (!hasNoindex) head.push(robots);
      return;
    }

    const taxonomy = /^pages\/(categories|tags)\/(.+)\.md$/.exec(relativePath);
    const pagination = /^page\/(\d+)\.md$/.exec(relativePath);
    if (taxonomy) {
      const kind = taxonomy[1] === "categories" ? "分类" : "标签";
      const name = pageData.params?.name ?? taxonomy[2];
      pageData.title = frontmatter.title = kind + " · " + name;
      pageData.description = frontmatter.description = "浏览青鸾小栈中「" + name + "」" + kind + "下的文章。";
    }
    if (pagination) {
      const number = pagination[1];
      pageData.title = frontmatter.title = "文章列表 · 第 " + number + " 页";
      pageData.description = frontmatter.description = "浏览青鸾小栈文章列表第 " + number + " 页，继续查找教程、排障记录与经验分享。";
    }

    const title = pageData.title || site.title;
    const description = pageData.description || site.description;
    const pageType = post ? "article" : "website";
    const datePublished = post && frontmatter.date ? new Date(post.date).toISOString() : undefined;
    const dateModified = datePublished && post.lastModified != null
      ? new Date(post.lastModified).toISOString()
      : undefined;
    indexable.set(canonical, dateModified);
    head.push(["link", { rel: "canonical", href: canonical }]);
    for (const [property, content] of Object.entries({
      "og:type": pageType,
      "og:site_name": site.title,
      "og:title": title,
      "og:description": description,
      "og:url": canonical,
      "og:locale": site.lang.replace("-", "_"),
      ...(post ? {} : { "og:image": absoluteUrl(site.author.cover, site.site) }),
    })) {
      head.push(["meta", { property, content }]);
    }

    const about = absoluteUrl("/pages/about", site.site);
    const author = { "@type": "Person", "@id": about + "#author", name: site.author.name, url: about };
    let entity;
    if (post) {
      entity = {
        "@type": "BlogPosting",
        headline: title,
        description,
        mainEntityOfPage: canonical,
        inLanguage: site.lang,
        author,
        datePublished,
        dateModified,
        isPartOf: { "@id": site.site + "/#blog" },
      };
    } else if (pagePath === "") {
      entity = {
        "@graph": [
          { "@type": "WebSite", "@id": site.site + "/#website", name: site.title, url: canonical, inLanguage: site.lang },
          { "@type": "Blog", "@id": site.site + "/#blog", name: site.title, url: canonical, author,
            isPartOf: { "@id": site.site + "/#website" } },
        ],
      };
    } else if (canonical === about) {
      entity = author;
    }
    if (entity) {
      const json = JSON.stringify({ "@context": "https://schema.org", ...entity }).replaceAll("<", "\\u003c");
      head.push(["script", { type: "application/ld+json" }, json]);
    }
  }

  function sitemapItems(items) {
    const seen = new Set();
    return items.flatMap(({ url }) => {
      const canonical = absoluteUrl("/" + url.replace(/^\/+/, ""), site.site);
      if (!indexable.has(canonical) || seen.has(canonical)) return [];
      seen.add(canonical);
      return [{ url: canonical, lastmod: indexable.get(canonical) }];
    });
  }

  return { transformPageData, sitemapItems };
}
