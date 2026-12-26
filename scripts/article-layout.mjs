import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const read = name => readFile(new URL("../"+name, import.meta.url));
const version = async file => createHash("sha256").update(await read("docs/"+file)).digest("hex").slice(0,12);
const resource = async file => "/"+file+"?v="+await version(file);
const [style, frame, script, covers] = await Promise.all([
  resource("assets/css/posts/article-layout.css"),
  resource("assets/css/posts/article-frame.css"),
  resource("assets/js/posts/article-layout.js"),
  read("components/article-covers.json").then(JSON.parse)
]);

// Keep the original article and desktop featured image usable without JavaScript.
// A new post without portrait artwork uses its original cover at both breakpoints.
export async function installArticleLayout($, slug) {
  const image = $("main article .entry-thumb img").first();
  if (slug === "author" || !image.length) return;
  const cover = covers[slug];
  $("#article-frame-css, #article-layout-css, #article-layout-js, #article-layout-preload").remove();
  $("head").append(
    $("<link>").attr({id:"article-layout-css",rel:"stylesheet",href:style}),
    $("<link>").attr({id:"article-frame-css",rel:"preload",as:"style",href:frame}),
    $("<link>").attr({id:"article-layout-preload",rel:"preload",as:"script",href:script})
  );
  if (cover) {
    const srcset = await resource("image/data-monster/mobile/"+slug+".webp");
    if (!image.parent().is("picture")) image.wrap("<picture></picture>");
    image.siblings("source[data-portrait]").remove();
    image.before($("<source>").attr({"data-portrait":"",media:"(max-width:767px)",type:"image/webp",srcset}));
  }
  const js = $("<script></script>").attr({id:"article-layout-js",src:script,"data-slug":slug});
  if (cover) js.attr("data-cover", JSON.stringify(cover));
  const footer = $('script[src*="assets/js/components/footer.js"]');
  if (footer.length !== 1) throw new Error("Missing article footer: "+slug);
  footer.after(js);
}
