import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { load } from "cheerio";
import { writeFileEnsured, isNetsuiteImageZoomLink, isExternalWebLink } from "./lib.mjs";
import { countArticleArchives, archiveCountLabel } from "./archive-counts.mjs";
import { HOMEPAGE_META, HOMEPAGE_TOPICS, collectHomepagePosts, homepageCountText, homepageTopicCounts } from "./homepage.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const DOCS_ROOT = path.join(REPO_ROOT, "docs");
const REPORT_FILE = path.join(REPO_ROOT, "reports", "validation.json");
const URL_MIGRATION_REPORT = path.join(REPO_ROOT, "reports", "url-migration.json");
const EXPECTED_GTM = "GTM-WSG8N3Q";
const EXPECTED_GA4 = "G-YR986G8PX3";
const IMAGE_EXTENSIONS = new Set([".avif", ".gif", ".jpeg", ".jpg", ".png", ".svg", ".webp"]);
// Two coffee guides, NetSuite tutorials 01–02, the Chrome extension guide, Data Studio, Claude × SHOPLINE MCP, market basket analysis, and warehouse operations.
const ADDED_STATIC_POSTS = 9;
// Six coffee assets, nine NetSuite assets, one Chrome cover, five Data Studio assets, one SHOPLINE cover, and three market basket images.
// Two responsive homepage illustrations, four topic thumbnails and two social previews (the first stays for links already shared).
// Each of the 27 analytics covers has a full and a thumbnail image.
// Each of the eight additional visualization covers has two image sizes.
// Each of the 19 tracking articles has two cover sizes.
// 98 more programming covers, each with a full size and a thumbnail.
// 22 additional Data Monster article covers, each with a full size and a thumbnail.
// 11 remaining Data Monster article covers, each with a full size and a thumbnail.
// Each of the 185 articles has one optimized mobile illustration.
// One site-wide trend lens logo and the desktop article sidebar sprite.
// Warehouse operations adds the desktop, thumbnail and mobile covers.
// Transparent article category icons for analysis, visualization and the archive.
const ADDED_STATIC_IMAGES = 3 + 3 + 2 + 185 + 25 + 8 + 27 * 2 + 8 * 2 + 19 * 2 + 98 * 2 + 22 * 2 + 11 * 2;

async function filesBelow(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await filesBelow(absolute)));
    else files.push(absolute);
  }
  return files;
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

function plainText(value) {
  return value.replace(/\s+/g, " ").replace(/\u00a0/g, " ").trim();
}

function localTarget(reference, sourceFile) {
  if (!reference || reference.startsWith("data:")) return null;
  if (/^(mailto|tel|javascript):/i.test(reference)) return null;
  let url;
  try {
    const sourceRelative = path.relative(DOCS_ROOT, sourceFile).split(path.sep).join("/");
    url = new URL(reference, `https://www.maxlist.xyz/${sourceRelative}`);
  } catch {
    return null;
  }
  if (!new Set(["maxlist.xyz", "www.maxlist.xyz"]).has(url.hostname)) return null;
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = url.pathname;
  }
  const relative = pathname.replace(/^\/+/, "");
  if (!relative || pathname.endsWith("/")) return path.join(DOCS_ROOT, relative, "index.html");
  if (!path.extname(pathname)) return path.join(DOCS_ROOT, relative, "index.html");
  return path.join(DOCS_ROOT, relative);
}

const allFiles = await filesBelow(DOCS_ROOT);
const htmlFiles = allFiles.filter((file) => file.endsWith(".html"));
let urlMigrationPlan = null;
try {
  urlMigrationPlan = JSON.parse(await readFile(URL_MIGRATION_REPORT, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const knownLegacyPaths = new Set(
  urlMigrationPlan
    ? [...urlMigrationPlan.posts, ...urlMigrationPlan.articleAliases, ...urlMigrationPlan.images].map(
        ({ oldPath }) => decodeURIComponent(oldPath)
      )
    : []
);
const legacyReferencePattern =
  /\/(?:20\d{2}\/\d{2}\/\d{2}\/[^"'`<>\s\\),;}]+|wp-content\/uploads\/(?:20\d{2}\/\d{2}\/)?[^"'`<>\s\\),;}]+)/g;
const staleLegacyReferences = [];
const malformedStructuredData = [];
const missing = new Map();
const dynamicReferences = [];
const componentCoverage = { header: 0, brand: 0, sidebar: 0, footer: 0 };
const offlineCoverage = { runtime: 0, pagesWithoutPreloader: 0 };
const internalLinksOpeningNewTabs = [];
const missingArticleAuthorSections = [];
const articleDateErrors = [];
const articleMetadataErrors = [];
let articleDateHeadersChecked = 0;
const externalLinksMissingAttributes = [];
let externalLinksChecked = 0;
function checkExternalLinks($, file) {
  $("a[href]").each((_index, element) => {
    const link = $(element);
    const reference = link.attr("href") ?? "";
    if (!isExternalWebLink(reference)) return;
    externalLinksChecked += 1;
    const rel = new Set((link.attr("rel") ?? "").toLowerCase().split(/\s+/));
    if (link.attr("target") !== "_blank" || !rel.has("noopener") || !rel.has("noreferrer")) {
      externalLinksMissingAttributes.push({ file, reference, target: link.attr("target") ?? "", rel: link.attr("rel") ?? "" });
    }
  });
}
const netsuiteImagesWithoutNewTab = [];
let netsuiteImagesOpeningNewTabs = 0;
const offlineRootResourceReferences = [];
const offlineRootCssReferences = [];
const brokenInternalFragments = [];
const fragmentReferences = [];
const unexpectedForms = [];
const missingDescriptions = [];
const missingIndexableH1 = [];
const missingImageAlts = [];
const externalStatsScripts = [];
const backendScriptReferences = [];
const insecureSameSiteScriptReferences = [];
const indexableTitles = new Map();
let gtmPages = 0;
let canonicalPages = 0;

const $homepage = load(await readFile(path.join(DOCS_ROOT, "index.html"), "utf8"), { decodeEntities: false });
const homepageSections = {
  navigationMismatches: [],
  topicCountMismatches: [],
  metadataMismatches: []
};
const homeUrl = "https://www.maxlist.xyz/";
function navigationSignature($, page) {
  const header = $("#maxlist-home-header.monster-header");
  const urls = (selector, attr) => $(selector).toArray().map(el => new URL($(el).attr(attr), page).href);
  if (header.length !== 1 || header.find("#monster-nav a").length !== 6 ||
      header.find(".monster-tools button[aria-controls]").length !== 2 ||
      header.find("#monster-search input[name=q]").length !== 1 ||
      $("#maxlist-homepage-css, #maxlist-static-fixes").length !== 2 ||
      header.find('script[src*="assets/js/homepage.js"]').length !== 1) {
    homepageSections.navigationMismatches.push(page);
  }
  return JSON.stringify({
    titles: header.find("a").toArray().map(el => plainText($(el).text())),
    links: urls("#maxlist-home-header a", "href"),
    search: urls("#monster-search", "action"),
    script: urls("#maxlist-home-header script", "src"),
    styles: urls("#maxlist-homepage-css, #maxlist-static-fixes", "href")
  });
}
const homeNavigation = navigationSignature($homepage, homeUrl);

for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  const $ = load(html, { decodeEntities: false });
  const relativeFile = path.relative(REPO_ROOT, file);
  checkExternalLinks($, relativeFile);
  if ($("body.single-post").length && $("main article").length) {
    if (relativeFile !== "docs/post/author/index.html" && relativeFile.startsWith("docs/post/")) {
      const slug = path.basename(path.dirname(file));
      const script = $("#article-layout-js");
      const cover = $("main article .entry-thumb img");
      const coverSrc = cover.attr("src");
      const shareImage = $('meta[property="og:image"]').attr("content");
      if (script.length !== 1 || script.attr("data-slug") !== slug ||
          $("#article-layout-css, #article-frame-css").length !== 2 ||
          script.is("[data-cover]") || $("main article .entry-thumb source[data-portrait]").length ||
          cover.length !== 1 || !coverSrc || cover.attr("width") !== "1200" || cover.attr("height") !== "675" ||
          new URL(coverSrc, new URL("post/" + encodeURIComponent(slug) + "/", homeUrl)).href !== shareImage) {
        articleMetadataErrors.push(relativeFile);
      }
    }
    articleDateHeadersChecked += 1;
    const meta = $("main article").first().find(".entry-header .entry-meta");
    if (meta.find(".byline").length !== 1 ||
        plainText(meta.find(".byline").text()) !== "Made with ☕ by Max" ||
        meta.find(".cat-links").length) {
      articleMetadataErrors.push(relativeFile);
    }
    const dates = $("main article").first().find(".entry-header .maxlist-article-dates");
    const published = $('meta[property="article:published_time"]').attr("content");
    const modified = $('meta[property="article:modified_time"]').attr("content");
    if (dates.length !== 1 || !published || !modified ||
        dates.find("time.published-time").length !== 1 ||
        dates.find("time.updated-time").length !== 1 ||
        dates.find("time.published-time").attr("datetime") !== published ||
        dates.find("time.updated-time").attr("datetime") !== modified ||
        !dates.find(".published-on").text().includes("建立時間") ||
        !dates.find(".posted-on").text().includes("最後更新時間")) {
      articleDateErrors.push(relativeFile);
    }
  }
  if ($("body.single-post").length && $("main article").length && !$("main [data-maxlist-article-author]").length) {
    const legacyAuthorCanMount = $("main .navigation").length && $("script:not([src])").toArray().some((element) => {
      const script = $(element).html() ?? "";
      return script.includes("const newHtml =") && script.includes("關於作者") && script.includes(".navigation");
    });
    if (!legacyAuthorCanMount) missingArticleAuthorSections.push(relativeFile);
  }
  for (const match of html.matchAll(legacyReferencePattern)) {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(match[0], "https://www.maxlist.xyz").pathname);
    } catch {
      continue;
    }
    if (knownLegacyPaths.has(pathname) || knownLegacyPaths.has(pathname.endsWith("/") ? pathname : `${pathname}/`)) {
      staleLegacyReferences.push({ file: relativeFile, reference: match[0] });
    }
  }
  $('script[type="application/ld+json"]').each((_index, element) => {
    try {
      const schema = JSON.parse($(element).html() ?? "");
      const visit = (value, key = "") => {
        if (
          typeof value === "string" &&
          (/^\/20\d{2}\/\d{2}\/\d{2}\//.test(value) ||
            (new Set(["@type", "inLanguage"]).has(key) && value.startsWith("/")))
        ) {
          malformedStructuredData.push({ file: relativeFile, key, value: value.slice(0, 200) });
        } else if (Array.isArray(value)) {
          for (const child of value) visit(child, key);
        } else if (value && typeof value === "object") {
          for (const [childKey, child] of Object.entries(value)) visit(child, childKey);
        }
      };
      visit(schema);
    } catch (error) {
      malformedStructuredData.push({ file: relativeFile, key: "parse", value: error.message });
    }
  });
  const noindex = /(?:^|,)\s*noindex\b/i.test($('meta[name="robots"]').attr("content") ?? "");
  const references = [];
  const selectors = [
    ["a[href]", "href"],
    ["link[href]", "href"],
    ["script[src]", "src"],
    ["img[src]", "src"],
    ["source[src]", "src"],
    ["video[src]", "src"],
    ["video[poster]", "poster"],
    ["iframe[src]", "src"],
    ["form[action]", "action"]
  ];
  for (const [selector, attribute] of selectors) {
    $(selector).each((_index, element) => {
      const value = $(element).attr(attribute);
      if (value) references.push(value);
      if (
        value?.startsWith("/") &&
        !value.startsWith("//") &&
        !new Set(["a[href]", "form[action]"]).has(selector)
      ) {
        offlineRootResourceReferences.push({ file: path.relative(REPO_ROOT, file), reference: value });
      }
    });
  }
  for (const attribute of ["srcset", "data-srcset", "data-lazy-srcset"]) {
    $(`[${attribute}]`).each((_index, element) => {
      const value = $(element).attr(attribute) ?? "";
      for (const candidate of value.split(",")) {
        const reference = candidate.trim().split(/\s+/)[0];
        if (reference) references.push(reference);
        if (reference.startsWith("/") && !reference.startsWith("//")) {
          offlineRootResourceReferences.push({ file: path.relative(REPO_ROOT, file), reference });
        }
      }
    });
  }

  $('a[href*="#"]').each((_index, element) => {
    const reference = $(element).attr("href") ?? "";
    if (reference && reference !== "#") fragmentReferences.push({ file, reference });
  });
  $("form").each((_index, element) => {
    if ($(element).hasClass("search-form") || $(element).is("[data-static-search-form]")) return;
    unexpectedForms.push({ file: relativeFile, class: $(element).attr("class") ?? "" });
  });
  if (!$('meta[name="description"][content]').length) missingDescriptions.push(relativeFile);
  if (!noindex && !$("h1").length) missingIndexableH1.push(relativeFile);
  if (!noindex) {
    const title = $("title").text().replace(/\s+/g, " ").trim();
    if (title) indexableTitles.set(title, [...(indexableTitles.get(title) ?? []), relativeFile]);
  }
  $("img").each((_index, element) => {
    if ($(element).parents("noscript").length) return;
    if (!($(element).attr("alt") ?? "").trim()) missingImageAlts.push(relativeFile);
  });
  $('script[src*="stats.wp.com"]').each((_index, element) => {
    externalStatsScripts.push({ file: relativeFile, source: $(element).attr("src") ?? "" });
  });
  $("script").each((_index, element) => {
    const script = ($(element).html() ?? "").replaceAll("\\/", "/");
    if (/wp-admin|wc-ajax|comments-post\.php|xmlrpc\.php/i.test(script)) {
      backendScriptReferences.push(relativeFile);
    }
    if (/http:\/\/(?:www\.)?maxlist\.xyz/i.test(script)) {
      insecureSameSiteScriptReferences.push(relativeFile);
    }
  });

  for (const reference of references) {
    if (/\/wp-(admin|json|comments-post)|\/xmlrpc\.php|[?&]s=/.test(reference)) {
      dynamicReferences.push({ file: path.relative(REPO_ROOT, file), reference });
    }
    const target = localTarget(reference, file);
    if (target && !(await exists(target))) {
      const key = `${path.relative(REPO_ROOT, file)} -> ${reference}`;
      missing.set(key, path.relative(REPO_ROOT, target));
    }
  }

  $('a[target="_blank"][href]').each((_index, element) => {
    const reference = $(element).attr("href") ?? "";
    try {
      const sourceRelative = path.relative(DOCS_ROOT, file).split(path.sep).join("/");
      const url = new URL(reference, `https://www.maxlist.xyz/${sourceRelative}`);
      if (new Set(["maxlist.xyz", "www.maxlist.xyz"]).has(url.hostname) && !isNetsuiteImageZoomLink($, element, sourceRelative)) {
        internalLinksOpeningNewTabs.push({ file: path.relative(REPO_ROOT, file), reference });
      }
    } catch {
      // Invalid links are handled by the normal reference checks.
    }
  });

  if ($("body").hasClass("netsuite-post")) {
    $("main article img[src]").each((_index, element) => {
      const link = $(element).closest("a");
      const pagePath = path.relative(DOCS_ROOT, file).split(path.sep).join("/");
      const rel = new Set((link.attr("rel") ?? "").split(/\s+/));
      if (link.length && isNetsuiteImageZoomLink($, link.get(0), pagePath) &&
          link.attr("target") === "_blank" && rel.has("noopener") && rel.has("noreferrer")) {
        netsuiteImagesOpeningNewTabs += 1;
      } else {
        netsuiteImagesWithoutNewTab.push({ file: relativeFile, source: $(element).attr("src") });
      }
    });
  }

  const legacyHeader = $('script[src*="assets/js/components/header.js"]');
  if ($("#article-layout-js").length) {
    // The reader converts the Sydney header to a shadow DOM navigation.
    if (legacyHeader.length === 1 && !$("#maxlist-home-header").length) componentCoverage.header += 1;
  } else {
    const route = path.relative(DOCS_ROOT, file).split(path.sep).join("/").replace(/index\.html$/, "");
    if (legacyHeader.length || navigationSignature($, new URL(route, homeUrl)) !== homeNavigation) {
      homepageSections.navigationMismatches.push(relativeFile);
    } else {
      componentCoverage.header += 1;
    }
  }
  if ($('link#maxlist-brand-css[rel="stylesheet"][href*="assets/css/brand.css?v="]').length === 1 &&
      (!$("#maxlist-home-header").length || $("#maxlist-home-header .mx-brand .mx-wordmark").length === 1)) {
    componentCoverage.brand += 1;
  }
  if ($('script[src*="assets/js/components/sidebar.js"]').length) componentCoverage.sidebar += 1;
  if ($('script[src*="assets/js/components/footer.js"]').length) componentCoverage.footer += 1;
  if ($('script[data-maxlist-offline="true"][src*="assets/js/offline.js"]').length) {
    offlineCoverage.runtime += 1;
  }
  if (!$(".preloader").length) offlineCoverage.pagesWithoutPreloader += 1;
  if (html.includes(EXPECTED_GTM)) gtmPages += 1;
  if ($('link[rel="canonical"]').length) canonicalPages += 1;
}

const duplicateIndexableTitles = [...indexableTitles]
  .filter(([, files]) => files.length > 1)
  .map(([title, files]) => ({ title, files }));

const articleCounts = await countArticleArchives(DOCS_ROOT);
const archiveNavigation = { linksChecked: 0, yearMismatches: [], missingArchives: [], articleCounts, countMismatches: [] };
for (const component of ["sidebar", "footer"]) {
  const componentFile = path.join(REPO_ROOT, "components", `${component}.html`);
  const $component = load(await readFile(componentFile, "utf8"), { decodeEntities: false });
  $component("#menu-year-list a[href]").each((_index, element) => {
    const anchor = $component(element);
    const expected = archiveCountLabel(anchor.attr("href"), articleCounts);
    if (expected && plainText(anchor.text()) !== expected) archiveNavigation.countMismatches.push({ component, actual: plainText(anchor.text()), expected });
  });
  for (const element of $component('a[href]').toArray()) {
    const anchor = $component(element);
    const year = plainText(anchor.text()).match(/^(\d{4})\b/)?.[1];
    if (!year) continue;
    archiveNavigation.linksChecked += 1;
    const reference = anchor.attr("href") ?? "";
    let linkedYear = "";
    try {
      linkedYear = new URL(reference, "https://www.maxlist.xyz/").pathname.match(/^\/(\d{4})\/$/)?.[1] ?? "";
    } catch {
      linkedYear = "";
    }
    if (linkedYear !== year) {
      archiveNavigation.yearMismatches.push({ component, label: plainText(anchor.text()), reference });
      continue;
    }
    const target = localTarget(reference, path.join(DOCS_ROOT, "index.html"));
    if (!target || !(await exists(target))) {
      archiveNavigation.missingArchives.push({ component, label: plainText(anchor.text()), reference });
    }
  }
}

const homepageCounts = homepageTopicCounts(await collectHomepagePosts(DOCS_ROOT));
const shareImage = new URL(HOMEPAGE_META.image, homeUrl).href;
const expectedHomeTags = {
  "title": HOMEPAGE_META.title,
  "description": HOMEPAGE_META.description,
  "image": shareImage,
  "image:alt": HOMEPAGE_META.alt
};
for (const [field, value] of Object.entries(expectedHomeTags)) {
  for (const selector of [`meta[property="og:${field}"]`, `meta[name="twitter:${field}"]`]) {
    if ($homepage(selector).length !== 1 || $homepage(selector).attr("content") !== value) {
      homepageSections.metadataMismatches.push(selector);
    }
  }
}
if ($homepage("title").text() !== HOMEPAGE_META.title ||
    $homepage('meta[name="description"]').attr("content") !== HOMEPAGE_META.description ||
    $homepage('link[rel="canonical"]').attr("href") !== homeUrl ||
    $homepage('meta[property="og:url"]').attr("content") !== homeUrl ||
    $homepage('meta[property="og:type"]').attr("content") !== "website" ||
    $homepage('meta[name="twitter:card"]').attr("content") !== "summary_large_image") {
  homepageSections.metadataMismatches.push("homepage identity");
}
const homeGraph = JSON.parse($homepage("script[data-home-schema]").html() || "{}")["@graph"] ?? [];
const homePageNode = homeGraph.find(node => node["@type"] === "WebPage");
const homeSiteNode = homeGraph.find(node => node["@type"] === "WebSite");
const homeImageNode = homeGraph.find(node => node["@type"] === "ImageObject");
if (homePageNode?.name !== HOMEPAGE_META.title || homePageNode?.url !== homeUrl ||
    homePageNode?.description !== HOMEPAGE_META.description || homeSiteNode?.name !== HOMEPAGE_META.site ||
    homeSiteNode?.description !== HOMEPAGE_META.description || homeImageNode?.url !== shareImage ||
    homePageNode?.primaryImageOfPage?.["@id"] !== homeImageNode?.["@id"]) {
  homepageSections.metadataMismatches.push("homepage JSON-LD");
}
await access(path.join(DOCS_ROOT, HOMEPAGE_META.image));
for (const topic of HOMEPAGE_TOPICS) {
  const expected = homepageCountText(homepageCounts[topic.anchor]);
  const labels = $homepage(`[data-topic-count="${topic.anchor}"]`).toArray().map((element) => plainText($homepage(element).text()));
  if (!$homepage(`#${topic.anchor}`).length || !labels.length || labels.some((actual) => actual !== expected)) {
    homepageSections.topicCountMismatches.push({ anchor: topic.anchor, actual: labels, expected });
  }
}

const idsByFile = new Map();
async function idsFor(file) {
  if (idsByFile.has(file)) return idsByFile.get(file);
  const html = await readFile(file, "utf8");
  const $ = load(html, { decodeEntities: false });
  const ids = new Set();
  $("[id]").each((_index, element) => {
    const id = $(element).attr("id") ?? "";
    ids.add(id);
    try {
      ids.add(decodeURIComponent(id));
    } catch {
      // Preserve malformed legacy identifiers.
    }
  });
  idsByFile.set(file, ids);
  return ids;
}

for (const { file, reference } of fragmentReferences) {
  const target = localTarget(reference, file);
  if (!target || !(await exists(target))) continue;
  let fragment;
  try {
    const sourceRelative = path.relative(DOCS_ROOT, file).split(path.sep).join("/");
    fragment = decodeURIComponent(new URL(reference, `https://www.maxlist.xyz/${sourceRelative}`).hash.slice(1));
  } catch {
    fragment = reference.split("#").at(-1) ?? "";
  }
  if (fragment && !(await idsFor(target)).has(fragment)) {
    brokenInternalFragments.push({ file: path.relative(REPO_ROOT, file), reference });
  }
}

for (const file of allFiles.filter((candidate) => candidate.endsWith(".css"))) {
  const css = await readFile(file, "utf8");
  const references = css.match(/url\(\s*["']?\/(?!\/)[^"')]+/g) ?? [];
  for (const reference of references) {
    offlineRootCssReferences.push({ file: path.relative(REPO_ROOT, file), reference });
  }
}

const headerComponentSource = await readFile(
  path.join(DOCS_ROOT, "assets", "js", "components", "header.js"),
  "utf8"
);
const searchIndexSource = await readFile(path.join(DOCS_ROOT, "assets", "js", "search-index.js"), "utf8");
const searchIndexPayload = searchIndexSource.match(/^window\.MAXLIST_SEARCH_INDEX=(.*);\s*$/s)?.[1];
let searchIndexDocuments = 0;
try {
  const parsed = JSON.parse(searchIndexPayload ?? "[]");
  if (Array.isArray(parsed)) searchIndexDocuments = parsed.length;
} catch {
  searchIndexDocuments = 0;
}
const cname = (await readFile(path.join(DOCS_ROOT, "CNAME"), "utf8")).trim();
const obsoleteCommercePaths = [];
for (const relative of ["cart", "checkout", "my-account", "shop"]) {
  if (await exists(path.join(DOCS_ROOT, relative))) obsoleteCommercePaths.push(relative);
}
const generatedFeatures = {
  sharedBrand: headerComponentSource.includes("mx-wordmark") &&
    (await exists(path.join(DOCS_ROOT, "image/data-monster/trend-lens.webp"))),
  staticFixesStylesheet:
    headerComponentSource.includes('../../css/static-fixes.css') &&
    (await exists(path.join(DOCS_ROOT, "assets", "css", "static-fixes.css"))),
  searchIndexDocuments,
  cname,
  obsoleteCommercePaths
};

const postFiles = allFiles.filter((file) => /^post\/[^/]+\/index\.html$/.test(path.relative(DOCS_ROOT, file).split(path.sep).join("/")));
const imageFiles = allFiles.filter(
  (file) =>
    path.relative(DOCS_ROOT, file).split(path.sep)[0] === "image" &&
    IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase())
);
const legacyDatedPostFiles = allFiles.filter((file) =>
  /^20\d{2}\/\d{2}\/\d{2}\/[^/]+\/index\.html$/.test(
    path.relative(DOCS_ROOT, file).split(path.sep).join("/")
  )
);
const legacyUploadImages = allFiles.filter((file) => {
  const relative = path.relative(DOCS_ROOT, file).split(path.sep).join("/");
  return relative.startsWith("wp-content/uploads/") && IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase());
});
const urlMigration = {
  migratedPosts: urlMigrationPlan?.postCount ?? 0,
  addedStaticPosts: ADDED_STATIC_POSTS,
  expectedPosts: (urlMigrationPlan?.postCount ?? 0) + ADDED_STATIC_POSTS,
  actualPosts: postFiles.length,
  migratedImages: urlMigrationPlan?.imageDestinationCount ?? 0,
  addedStaticImages: ADDED_STATIC_IMAGES,
  expectedImages: (urlMigrationPlan?.imageDestinationCount ?? 0) + ADDED_STATIC_IMAGES,
  actualImages: imageFiles.length,
  legacyDatedPostFiles: legacyDatedPostFiles.map((file) => path.relative(REPO_ROOT, file)),
  legacyUploadImages: legacyUploadImages.map((file) => path.relative(REPO_ROOT, file)),
  staleLegacyReferences,
  malformedStructuredData
};

for (const name of ["header", "sidebar", "footer"]) {
  const relativeFile = `components/${name}.html`;
  checkExternalLinks(load(await readFile(path.join(REPO_ROOT, relativeFile), "utf8")), relativeFile);
}

const report = {
  generatedAt: new Date().toISOString(),
  files: { total: allFiles.length, html: htmlFiles.length, assets: allFiles.length - htmlFiles.length },
  componentCoverage,
  offlineCoverage,
  analytics: {
    pagesWithGtm: gtmPages,
    gtmContainer: EXPECTED_GTM,
    ga4Delivery: "via-gtm",
    ga4MeasurementId: EXPECTED_GA4
  },
  seo: {
    pagesWithCanonical: canonicalPages,
    missingDescriptions,
    missingIndexableH1,
    missingImageAlts: [...new Set(missingImageAlts)],
    duplicateIndexableTitles,
    brokenInternalFragments
  },
  generatedFeatures,
  urlMigration,
  archiveNavigation,
  homepageSections,
  security: {
    unexpectedForms,
    externalStatsScripts,
    backendScriptReferences,
    insecureSameSiteScriptReferences
  },
  internalLinksOpeningNewTabs,
  articleEndMatter: { missingAuthorSections: missingArticleAuthorSections },
  articleDates: { headersChecked: articleDateHeadersChecked, errors: articleDateErrors },
  articleMetadata: { headersChecked: articleDateHeadersChecked, errors: articleMetadataErrors },
  externalLinkNavigation: { linksChecked: externalLinksChecked, linksMissingAttributes: externalLinksMissingAttributes },
  netsuiteImageNavigation: { imagesOpeningNewTabs: netsuiteImagesOpeningNewTabs, imagesWithoutNewTab: netsuiteImagesWithoutNewTab },
  offlineRootResourceReferences,
  offlineRootCssReferences,
  missingLocalReferences: [...missing].map(([source, expected]) => ({ source, expected })),
  dynamicWordPressReferences: dynamicReferences
};
await writeFileEnsured(REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
if (
  missing.size > 0 ||
  brokenInternalFragments.length > 0 ||
  unexpectedForms.length > 0 ||
  missingDescriptions.length > 0 ||
  missingIndexableH1.length > 0 ||
  missingImageAlts.length > 0 ||
  duplicateIndexableTitles.length > 0 ||
  externalStatsScripts.length > 0 ||
  backendScriptReferences.length > 0 ||
  insecureSameSiteScriptReferences.length > 0 ||
  internalLinksOpeningNewTabs.length > 0 ||
  missingArticleAuthorSections.length > 0 ||
  articleDateErrors.length > 0 ||
  articleMetadataErrors.length > 0 ||
  externalLinksMissingAttributes.length > 0 ||
  netsuiteImagesWithoutNewTab.length > 0 ||
  offlineRootResourceReferences.length > 0 ||
  offlineRootCssReferences.length > 0 ||
  componentCoverage.header !== htmlFiles.length ||
  componentCoverage.brand !== htmlFiles.length ||
  componentCoverage.footer !== htmlFiles.length ||
  gtmPages !== htmlFiles.length ||
  canonicalPages !== htmlFiles.length - 1 ||
  !generatedFeatures.staticFixesStylesheet ||
  !generatedFeatures.sharedBrand ||
  generatedFeatures.searchIndexDocuments < 1 ||
  generatedFeatures.cname !== "www.maxlist.xyz" ||
  generatedFeatures.obsoleteCommercePaths.length > 0 ||
  offlineCoverage.runtime !== htmlFiles.length ||
  offlineCoverage.pagesWithoutPreloader !== htmlFiles.length
  || urlMigration.migratedPosts !== 178
  || urlMigration.actualPosts !== urlMigration.expectedPosts
  || urlMigration.migratedImages !== 9418
  || urlMigration.actualImages !== urlMigration.expectedImages
  || urlMigration.legacyDatedPostFiles.length > 0
  || urlMigration.legacyUploadImages.length > 0
  || urlMigration.staleLegacyReferences.length > 0
  || urlMigration.malformedStructuredData.length > 0
  || archiveNavigation.yearMismatches.length > 0
  || archiveNavigation.missingArchives.length > 0
  || archiveNavigation.countMismatches.length > 0
  || homepageSections.navigationMismatches.length > 0
  || homepageSections.topicCountMismatches.length > 0
  || homepageSections.metadataMismatches.length > 0
) {
  process.exitCode = 1;
}
