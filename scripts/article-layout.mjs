import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const read = name => readFile(new URL("../"+name, import.meta.url));
const version = async file => createHash("sha256").update(await read("docs/"+file)).digest("hex").slice(0,12);
const resource = async file => "/"+file+"?v="+await version(file);
const [style, frame, script] = await Promise.all([
  resource("assets/css/posts/article-layout.css"),
  resource("assets/css/posts/article-frame.css"),
  resource("assets/js/posts/article-layout.js")
]);

// Keep the original article and desktop featured image usable without JavaScript.
export async function installArticleLayout($, slug) {
  const image = $("main article .entry-thumb img").first();
  if (slug === "author" || !image.length) return;
  // Rebuilds also process previously generated pages. Remove the old mobile
  // source before the browser can request it, keeping any outer zoom link.
  const picture = image.parent("picture");
  picture.children("source[data-portrait]").remove();
  if (picture.length && !picture.children("source").length) picture.replaceWith(image);

  $("#article-frame-css, #article-layout-css, #article-layout-js, #article-layout-preload").remove();
  $("head").append(
    $("<link>").attr({id:"article-layout-css",rel:"stylesheet",href:style}),
    $("<link>").attr({id:"article-frame-css",rel:"preload",as:"style",href:frame}),
    $("<link>").attr({id:"article-layout-preload",rel:"preload",as:"script",href:script})
  );
  const js = $("<script></script>").attr({id:"article-layout-js",src:script,"data-slug":slug});
  const footer = $('script[src*="assets/js/components/footer.js"]');
  if (footer.length !== 1) throw new Error("Missing article footer: "+slug);
  footer.after(js);
}
