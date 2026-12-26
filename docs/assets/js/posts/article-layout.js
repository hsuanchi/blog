// Shared article navigation and reading layout. Content and metadata remain in the static post.
(() => {
  const script = document.currentScript;
  const root = new URL("../../../", script.src).href;
  const bar = `<header class="monster-header" id="maxlist-home-header">
<div class="monster-bar">
  <nav id="monster-nav" aria-label="文章主題">
    <a href="${root}#data-analyst">數據分析</a>
    <a href="${root}#data-visualization">數據視覺化</a>
    <a href="${root}#data-tracking">數據追蹤學</a>
    <a href="${root}#data-skill">程式大補帖</a>
    <a href="${root}#cases">實戰案例</a>
    <a class="monster-extra" href="${root}category/%E6%89%80%E6%9C%89%E6%96%87%E7%AB%A0/">所有文章</a>
  </nav>
  <div class="monster-tools">
    <button type="button" aria-label="搜尋文章" aria-expanded="false" aria-controls="monster-search"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="7.4"></circle><path d="m16 16 5 5"></path></svg></button>
    <a href="${root}post/author/">關於 Max <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M6 5h13v13"></path></svg></a>
    <button type="button" aria-label="網站選單" aria-expanded="false" aria-controls="monster-nav"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M3 12h18M3 18h18"></path></svg></button>
  </div>
  <form id="monster-search" action="${root}search/" method="get" role="search">
    <label class="screen-reader-text" for="mh-search-input">搜尋文章</label>
    <input id="mh-search-input" type="search" name="q" placeholder="搜尋文章，例如 GA4、Python" required="">
    <button type="submit" aria-label="送出搜尋"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="7.4"></circle><path d="m16 16 5 5"></path></svg></button>
  </form>
</div>

</header>`;
  const topics = [
  {
    "name": "數據分析",
    "asset": "analyst.webp",
    "path": "/post/categories/",
    "articles": [
      [
        "蝦皮賣家競品分析",
        "shopee-crawler"
      ],
      [
        "電商數據儀表板",
        "cohort_analysis_part2"
      ],
      [
        "雙 11 社群數據分析",
        "qsearch-trend"
      ]
    ]
  },
  {
    "name": "數據視覺化",
    "asset": "visualization.webp",
    "path": "/post/quick-start-data-studio-category/",
    "articles": [
      [
        "Data Studio 四個基本概念",
        "data-studio-class"
      ],
      [
        "用 CASE 自訂欄位分組",
        "datastudio-case-statement"
      ],
      [
        "部落格流量儀表板",
        "analytics-blog-dashboard"
      ]
    ]
  },
  {
    "name": "數據追蹤學",
    "asset": "tracking.webp",
    "path": "/post/gtm-tutorial-roadmap/",
    "articles": [
      [
        "GTM 埋設教學",
        "gtm-step1-deploy"
      ],
      [
        "GA4 全站點擊追蹤",
        "gtm-ga4-all-click-tracking"
      ],
      [
        "GA4 表單送出追蹤",
        "gtm-form-submit-autotrack"
      ]
    ]
  }
];
  const $ = selector => document.querySelector(selector);
  const article = $("main article");
  const content = $("#content");
  const sidebar = $("#secondary");
  const head = $("main article .entry-header");
  const thumb = $("main article .entry-thumb");
  const photo = "image/Max-Su-400x400-1.png";
  const slug = script.dataset.slug;
  const english = slug.startsWith("en-");
  const mobile = matchMedia("(max-width:767px)");
  const author = $("[data-maxlist-article-author]");
  const groups = ["nav_menu-8","nav_menu-19","nav_menu-17","categories-2","nav_menu-20"];
  const sections = ["文章分類","歷年文章","熱門文章","文章標籤","關於作者"];
  const lists = groups.map(id => [...document.querySelectorAll("#secondary #"+id+" a")]);
  const columns = [...document.querySelectorAll("#sidebar-footer .sidebar-column")];
  // Leave the original article intact if shared components are unavailable.
  if (!head || !thumb || !author || !sidebar || !$("#masthead") ||
      lists.some(links => !links.length) || columns.length !== 3) return;

  const esc = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const svg = (d,key="") => `<svg class="ico i-${key}" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const down = svg("M12 3v17m-7-7 7 7 7-7","down");
  const arrow = svg("M5 19 19 5M5 5h14v14","arrow");
  const right = svg("M4 12h16M13 5l7 7-7 7","right");
  const path = a => a.getAttribute("href");
  const text = a => a.textContent.trim();
  const pageLink = url => {
    const local = new URL(url.replace(/^\//,""),root);
    if (local.protocol==="file:" && local.pathname.endsWith("/")) local.pathname+="index.html";
    return local.href;
  };
  const link = (url,label,attrs="") => `<a href="${esc(pageLink(url))}"${attrs}>${label}</a>`;
  const compact = a => esc(text(a).replace(/^All posts/,"所有文章").replace(/(\d+)\s+篇\)/,"$1篇)"));
  const years = lists[1];
  const rows = Math.ceil((years.length-1)/2);
  const keys = ["topics","years","popular","tags","author"];
  const cats = JSON.parse(article.dataset.categoryNames || "[]");
  const active = [/Python (基礎|資料庫|機器學習|Django|數據分析)/,/Git 教學/,/Python Flask/,
    /Python 爬蟲/,/數據分析/,/Data Studio/,/Google Tag Manager/,/咖啡地圖/,/NetSuite/]
    .findIndex(re => cats.some(c=>re.test(c)));
  const title = i => `<h2>${sections[i]}<small lang="en">${["CATEGORY","ARCHIVES","POPULAR","TAGS","ABOUT"][i]}</small></h2>`;
  const list = (i,phone=false) => {
    const links = lists[i].map((a,j) => {
      if (!phone && i===0 && topics.some(t => t.path===path(a))) return "";
      let label = "<span>"+(i===1?compact(a):esc(text(a)))+"</span>";
      if (i===0) label += j===active ? right : arrow;
      if (!phone && i===2) label = '<i aria-hidden="true">'+String(j+1).padStart(2,"0")+"</i>"+label;
      if (!phone && i===4) label = `<img src="${root+photo}" loading="lazy" alt="">`+label+arrow;
      const attr = i===0 && j===active ? (phone?' class="related-category"':' class="match"') : "";
      return "<li>"+link(path(a),label,attr)+"</li>";
    }).join("");
    return `<ul class="rail-list ${keys[i]}"${i===1?' style="--archive-rows:'+rows+'"':""}>${links}</ul>`;
  };
  const clusters = topics.map(t => {
    const art = `<img src="${root}image/data-monster/${t.asset}" alt="" width="64" height="43">`;
    const items = t.articles.map(([name,post]) => {
      const here = post===slug;
      return "<li>"+link("/post/"+post+"/","<span>"+esc(name)+"</span>"+(here?right:arrow),
        here?' class="match" aria-current="page"':"")+"</li>";
    }).join("");
    return `<section class="cluster"><h3>${link(t.path,art+"<span>"+t.name+"</span>")}</h3><ul class="rail-list topics">${items}</ul></section>`;
  }).join("");
  const other = `<details class="more-categories"><summary>其他分類${svg("m7 10 5 5 5-5","down")}</summary>${list(0)}</details>`;
  const rail = `<nav aria-label="文章索引"><section>${title(0)+clusters+other}</section>${[1,2,3,4].map(i=>"<section>"+title(i)+list(i)+"</section>").join("")}</nav>`;
  const index = `<details class="section-index"><summary>文章索引</summary><nav class="story-links" aria-label="文章索引"><section class="categories">${title(0)+list(0,true)}</section>${[1,2,3,4].map(i=>'<details class="extra-list"><summary>'+sections[i]+"</summary>"+list(i,true)+"</details>").join("")}</nav></details>`;

  // Reuse the full title, original image and publication dates. Only the narrow cover has a short display title.
  const heading = head.querySelector("h1");
  const fullTitle = text(heading);
  const cover = thumb.querySelector("img");
  const series = article.querySelector(".netsuite-series a");
  const details = JSON.parse(script.dataset.cover || "null");
  const stamp = details ? esc(details.tag) : "";
  const banner = document.createElement("header");
  banner.id = "story-hero";
  banner.innerHTML = `<a class="view-print" target="_blank" rel="noopener noreferrer" aria-label="在新分頁查看原版文章封面"></a>
    <div class="story-copy"><div class="stamp">${series ? link(path(series),stamp) : stamp}</div>
    ${details?.sub?'<p class="deck">'+esc(details.sub)+'</p>':""}
    <a class="start-reading" href="#story-body">${english?"Read article":"開始閱讀"}${down}</a></div>`;
  const print = banner.querySelector(".view-print");
  print.href=cover.src;
  cover.className="cover-image";
  print.append(cover.closest("picture") || cover);
  heading.className="story-title";
  heading.setAttribute("aria-label",fullTitle);
  banner.querySelector(".stamp").after(heading);
  banner.style.setProperty("--focus",(details?.focus??50)+"%");
  if (!details) banner.classList.add("plain-cover");
  const toc = article.querySelector('details.netsuite-toc,.entry-content #toc_container,.entry-content .ez-toc-container,.entry-content #ez-toc-container,.entry-content .table-of-contents,.entry-content details[class*="toc"]');
  if (toc && !toc.id) toc.id="story-index";
  const dates = [...head.querySelectorAll(".maxlist-article-dates time")].map((time,i)=>{
    const word = english ? ["Published","Updated"] : ["發布","更新"];
    time.textContent=time.dateTime.slice(0,10).replaceAll("-",".");
    return "<span>"+word[i]+" "+time.outerHTML+"</span>";
  }).join("");
  const layout=document.createElement("div");
  layout.className="story-layout";
  layout.innerHTML=`<div class="story-column"><div id="story-body" tabindex="-1">
    ${link("/post/author/",'<img width="44" height="44" alt="" src="'+root+photo+'">Max',' class="story-by"')}
    <div class="story-dates">${dates}</div>
    ${toc?'<a class="toc-jump" href="#'+esc(toc.id)+'">'+(english?"Contents":"文章目錄")+down+"</a>":""}
    </div></div>${index}`;

  // The header and footer are isolated from the legacy WordPress theme and post-specific styles.
  function frame(id,html){
    const host=document.createElement("div");
    host.id=id;
    const shadow=host.attachShadow({mode:"open"});
    const style=document.createElement("link");
    style.rel="stylesheet";
    style.href=$("#article-frame-css").href;
    const inside=document.createElement("div");
    inside.className="frame";
    inside.innerHTML=html;
    shadow.append(style,inside);
    return host;
  }
  const top=frame("mxHead",bar);
  const groupsHTML=columns.map((column,i)=>{
    const links=[...column.querySelectorAll("a")].map(a=>link(path(a),esc(text(a)))).join("");
    return '<section><h2>'+["About","Archives","Explore"][i]+'</h2><div class="list">'+links+"</div></section>";
  }).join("");
  const bio=author.querySelector("p:last-of-type").textContent.trim();
  const end=frame("mxEnd",`<section class="writer wrap" aria-label="作者介紹">
    <img class="portrait" alt="Max Su" width="108" height="108" loading="lazy" src="${root+photo}">
    <p>${esc(bio)}</p>${link("/post/author/","關於 Max "+right,' class="about"')}</section>
    <footer><div class="wrap"><div class="columns">${groupsHTML}</div>
    <div class="baseLine"><small>© ${new Date().getFullYear()} Max行銷誌</small>
    <button class="to-top" type="button">回到頂部 ${svg("M12 20V4m-7 7 7-7 7 7")}</button></div></div></footer>`);
  const nav=top.shadowRoot.querySelector(".monster-bar");
  // Reuse the shared home link before the legacy header is removed.
  const brand = $("#masthead .site-title a") || document.createElement("a");
  brand.classList.add("monster-logo");
  brand.href = root;
  if (!brand.textContent) brand.textContent = "Max行銷誌";
  nav.prepend(brand);
  const brandStyle = $("#maxlist-brand-css");
  if (brandStyle) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = brandStyle.href;
    top.shadowRoot.append(link);
  }
  if (location.protocol==="file:"){
    nav.querySelectorAll("a").forEach(a=>a.href=pageLink(a.href));
    nav.querySelector("form").action=pageLink("/search/");
  }
  let openButton;
  function close(){
    openButton?.setAttribute("aria-expanded","false");
    openButton=null;
    delete nav.dataset.show;
  }
  nav.querySelectorAll("button[aria-controls]").forEach(button=>{
    button.addEventListener("click",()=>{
      const show=button!==openButton;
      close();
      if(!show)return;
      openButton=button;
      button.setAttribute("aria-expanded","true");
      nav.dataset.show=button.getAttribute("aria-controls");
      nav.querySelector("#"+nav.dataset.show+" :is(input,a)").focus();
    });
  });
  nav.addEventListener("keydown",e=>{
    if(e.key==="Escape"){const prev=openButton; close(); prev?.focus();}
  });
  document.addEventListener("click",e=>{if(e.target!==top)close();});
  window.addEventListener("resize",close);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  end.shadowRoot.querySelector(".to-top").onclick=()=>scrollTo({top:0,behavior:reduced.matches?"instant":"smooth"});

  document.body.classList.add("monster-story");
  $("#masthead").before(top);
  document.querySelectorAll("#masthead,#masthead-mobile,.header-clone,#sydney-mobile-menu,#colophon").forEach(n=>n.remove());
  $("#sidebar-footer").replaceWith(end);
  end.dataset.maxlistArticleAuthor="";
  author.remove();
  head.remove();
  thumb.remove();
  content.before(banner,layout);
  layout.querySelector(".story-column").append(content);
  sidebar.dataset.rail="d-plus";
  sidebar.innerHTML=rail;
  layout.append(sidebar);
  for (const a of document.querySelectorAll(".start-reading,.toc-jump")) {
    a.addEventListener("click",e=>{
      const target=document.getElementById(a.hash.slice(1));
      if(!target)return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if(target.matches("details"))target.open=true;
      target.focus({preventScroll:true});
      target.scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"});
    });
  }

  function fit(){
    heading.textContent=mobile.matches && details ? details.line : fullTitle;
    if (!mobile.matches || !details) return;
    const copy=banner.querySelector(".story-copy");
    const tag=copy.querySelector(".stamp");
    const w=copy.clientWidth;
    if (!w) return;
    const width=el=>{const range=new Range();range.selectNodeContents(el);return range.getBoundingClientRect().width};
    tag.style.fontSize="";
    const tagWidth=width(tag);
    if(tagWidth>w*.88)tag.style.fontSize=parseFloat(getComputedStyle(tag).fontSize)*w*.88/tagWidth+"px";
    const max=banner.clientWidth*.135;
    heading.style.fontSize=max+"px";
    heading.style.whiteSpace="nowrap";
    const ideal=max*w/Math.max(width(heading),1);
    heading.style.whiteSpace="";
    let size=ideal>max*.57?Math.min(max,ideal*.98):Math.min(max*.81,ideal*1.78);
    heading.style.fontSize=size+"px";
    const limit=banner.clientHeight*.65;
    while(size>=18 && (copy.offsetHeight>limit || heading.scrollWidth>w+1)){
      size*=.954;
      heading.style.fontSize=size+"px";
    }
  }
  // The old TOC plugin counts all headings in the document. Its fallback can
  // duplicate a real section anchor in the new sidebar or the mobile directory.
  window.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("#secondary .ez-toc-section,.section-index .ez-toc-section,#story-hero .ez-toc-section")
      .forEach(anchor => anchor.remove());
  }, {once:true});
  fit();
  new ResizeObserver(fit).observe(banner);
  document.fonts.ready.then(fit);
})();
