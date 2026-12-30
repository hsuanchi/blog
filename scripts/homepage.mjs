import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { load } from "cheerio";

// The site, the homepage and the older /首頁/ alias share one public identity.
export const HOMEPAGE_META = {
  title: "Max行銷誌｜行銷、數據與自動化",
  description: "跟著 Max 從真實電商案例學數據分析。用 GTM 和 GA4 追蹤點擊與表單，用 Data Studio 製作儀表板，再用 Python 自動整理資料、分析競品。",
  site: "Max行銷誌",
  modified: "2026-12-30T14:43:19+08:00",
  // Chat apps crop link previews to the centre square, so everything that matters sits in the middle 630px.
  image: "/image/home/share-5fe1a5222d87.jpg",
  alt: "橘色底鋪滿文章標題，上面是米白色大字「Max行銷誌」",
  width: 1200,
  height: 630
};

export function homepageSchema(origin) {
  const { title, description, site, image, alt, width, height, modified } = HOMEPAGE_META;
  const url = origin + "/";
  const website = { "@id": url + "#website" };
  const primary = { "@id": url + "#primaryimage" };
  const author = { "@id": url + "#/schema/person/e66635bb66154fb8e67d40281a5de5aa" };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage", "@id": url, url, name: title, description, inLanguage: "zh-TW",
        isPartOf: website, author, primaryImageOfPage: primary, image: primary, thumbnailUrl: origin + image,
        datePublished: "2025-08-25T04:42:26+00:00", dateModified: modified
      },
      {
        "@type": "WebSite", ...website, url, name: site,
        description, inLanguage: "zh-TW", publisher: author, image: primary,
        potentialAction: [{
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: url + "search/?q={search_term_string}" },
          "query-input": "required name=search_term_string"
        }]
      },
      {
        "@type": "ImageObject", ...primary, url: origin + image, contentUrl: origin + image,
        width, height, caption: alt, inLanguage: "zh-TW"
      },
      {
        "@type": "Person", ...author, name: "Max", url: url + "post/author/",
        image: url + "image/Max-Su-400x400-1.png"
      }
    ]
  };
}

// Entry cards at the top of the homepage, counted from each post's category classes.
export const HOMEPAGE_TOPICS = [
  { anchor: "data-analyst", label: "數據分析", categories: ["analytics"] },
  { anchor: "data-visualization", label: "數據視覺化", categories: ["looker-studio-"] },
  { anchor: "data-tracking", label: "數據追蹤學", categories: ["gtm"] },
  {
    anchor: "data-skill",
    label: "程式大補帖",
    categories: ["python-base", "python-crawler", "python-flask", "python-sql", "python-ml", "python-django", "git-"]
  }
];

export async function collectHomepagePosts(docsRoot) {
  const posts = [];
  const seen = new Set();
  for (const entry of await readdir(path.join(docsRoot, "post"), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const $ = load(await readFile(path.join(docsRoot, "post", entry.name, "index.html"), "utf8"));
    if (!$("body.single-post").length || $("article.status-draft").length || /\bnoindex\b/i.test($('meta[name="robots"]').attr("content") ?? "")) continue;
    const canonical = $('link[rel="canonical"]').attr("href") || `/post/${entry.name}/`;
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    const categories = ($("article").first().attr("class") ?? "").split(/\s+/)
      .filter((name) => name.startsWith("category-"))
      .map((name) => name.slice("category-".length));
    // Same year rule as the yearly archives (scripts/archive-counts.mjs).
    const published = $('meta[property="article:published_time"]').attr("content") || $("time.entry-date").first().attr("datetime") || "";
    const title = ($("h1.entry-title").first().text() || $('meta[property="og:title"]').attr("content") || entry.name)
      .replace(/\s*-\s*Max行銷誌\s*$/, "").trim();
    const categoryLinks = $("main article").first().find(".entry-header .cat-links");
    const categoryNames = categoryLinks.length
      ? categoryLinks.find("a").toArray().map((element) => $(element).text().trim())
        .filter((name) => name && !["All posts", "所有文章"].includes(name))
      : JSON.parse($("main article").first().attr("data-category-names") ?? "[]");
    posts.push({ slug: entry.name, categories, published, title, categoryNames });
  }
  return posts;
}

export function homepageTopicCounts(posts) {
  return Object.fromEntries(HOMEPAGE_TOPICS.map((topic) => [
    topic.anchor,
    posts.filter((post) => post.categories.some((category) => topic.categories.includes(category))).length
  ]));
}

export function homepageCountText(count) {
  return `${count} 篇`;
}

// The hero is papered with every article title, newest first. The newest ones run once more at the end
// so that the text reaches the bottom edge in every layout; what doesn't fit is cut off by the hero.
const HERO_TITLE_REPEATS = 24;

function fillHeroTitles($, posts) {
  const wall = $("[data-article-titles]").empty();
  const articles = posts.filter((post) => post.slug !== "author")
    .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
  for (const [index, post] of [...articles, ...articles.slice(0, HERO_TITLE_REPEATS)].entries()) {
    if (index) wall.append("／");
    wall.append($("<a>").attr({ tabindex: "-1", href: `/post/${encodeURI(post.slug)}/` }).text(post.title.replace(/\s+/g, " ")));
  }
}

// Every element tagged data-topic-count (learning-path steps, "看全部" buttons) shows its topic's count.
export function enhanceHomepage($, { counts, posts }) {
  for (const topic of HOMEPAGE_TOPICS) {
    $(`[data-topic-count="${topic.anchor}"]`).text(homepageCountText(counts[topic.anchor]));
  }
  if ($("[data-article-titles]").length) fillHeroTitles($, posts);
}
