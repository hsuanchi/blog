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
          "電商經驗談：不斷奔跑",
          "page-optimize"
        ],
        [
          "蝦皮賣家競品分析",
          "shopee-crawler"
        ],
        [
          "如何預測商家銷售，降低顧客流失？",
          "google_business"
        ],
        [
          "如何更有效率的優化 Blog 舊文章?",
          "how-to-optimize-post-lastmodetime"
        ]
      ]
    },
    {
      "name": "數據視覺化",
      "asset": "visualization.webp",
      "path": "/post/quick-start-data-studio-category/",
      "articles": [
        [
          "5 分鐘打造「電商數據儀表板」",
          "cohort_analysis_part2"
        ],
        [
          "用 4 張圖表提升「部落格」流量",
          "analytics-blog-dashboard"
        ],
        [
          "雙 11 社群數據分析",
          "qsearch-trend"
        ],
        [
          "Data Studio 教學：入門學習指南",
          "quick-start-data-studio-category"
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
  const list = i => {
    const links = lists[i].map((a,j) => {
      let label = "<span>"+(i===1?compact(a):esc(text(a)))+"</span>";
      if (i===0) label += j===active ? right : arrow;
      const attr = i===0 && j===active ? ' class="related-category"' : "";
      return "<li>"+link(path(a),label,attr)+"</li>";
    }).join("");
    return `<ul class="rail-list ${keys[i]}"${i===1?' style="--archive-rows:'+rows+'"':""}>${links}</ul>`;
  };
  const outward = '<i class="outward" aria-hidden="true"></i>';
  const clusters = topics.map(t => {
    const art = `<img src="${root}image/data-monster/${t.asset}" alt="" width="64" height="43">`;
    const items = t.articles.map(([name,post]) => {
      const here = post===slug;
      return "<li>"+link("/post/"+post+"/","<span>"+esc(name)+"</span>",
        here?' class="match" aria-current="page"':"")+"</li>";
    }).join("");
    return `<section class="cluster"><h3>${link(t.path,art+"<span>"+t.name+"</span>"+outward)}</h3><ul class="rail-list topics">${items}</ul></section>`;
  }).join("");
  const archive = '<i class="ink telescope" aria-hidden="true"></i><span>歷年文章</span>'+outward;
  const rail = `<nav aria-label="文章索引"><section><h2>文章分類</h2>${clusters}
    <section class="cluster archive"><h3>${link(path(years[0]),archive)}</h3>${list(1)}</section></section></nav>`;
  const category = lists[3].find(a=>cats.includes(text(a)));
  const topic = cats.includes("Python 數據分析") || cats.includes("數據分析") ? topics[0] :
    cats.includes("Data Studio 教學") ? topics[1] : null;
  const tag = topic || (category && {path:path(category), name:text(category)});
  const index = `<details class="section-index"><summary>文章索引</summary><nav class="story-links" aria-label="文章索引"><section class="categories">${title(0)+list(0)}</section>${[1,2,3,4].map(i=>'<details class="extra-list"><summary>'+sections[i]+"</summary>"+list(i)+"</details>").join("")}</nav></details>`;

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
    ${tag?link(tag.path,esc(tag.name),' class="topic-name"'):""}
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

  // Keep canonical URLs (including on local previews), click reporting and the
  // existing service endpoints together with the matching monochrome mark.
  function summaryPanel() {
    const canonical = $('link[rel="canonical"]').href;
    const providers = [
      ["chat", "ChatGPT", "https://chatgpt.com/?q=", 17.2, 0, .08],
      ["claude", "Claude", "https://claude.ai/new?q=", 16.8, -.18, .25],
      ["grok", "Grok", "https://x.com/i/grok?text=", 19.5, -.45, .12],
      ["google", "Google AI", "https://www.google.com/search?udm=50&aep=11&q=", 16.8, .18, -.28],
      ["perplexity", "Perplexity", "https://www.perplexity.ai/?q=", 16.5, 0, .08]
    ];
    /* Lobe Icons 1.107.0 — https://github.com/lobehub/lobe-icons
MIT License

Copyright (c) 2023 LobeHub

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
    const marks = {
      chat: ["M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"],
      perplexity: ["M19.785 0v7.272H22.5V17.62h-2.935V24l-7.037-6.194v6.145h-1.091v-6.152L4.392 24v-6.465H1.5V7.188h2.884V0l7.053 6.494V.19h1.09v6.49L19.786 0zm-7.257 9.044v7.319l5.946 5.234V14.44l-5.946-5.397zm-1.099-.08l-5.946 5.398v7.235l5.946-5.234V8.965zm8.136 7.58h1.844V8.349H13.46l6.105 5.54v2.655zm-8.982-8.28H2.59v8.195h1.8v-2.576l6.192-5.62zM5.475 2.476v4.71h5.115l-5.115-4.71zm13.219 0l-5.115 4.71h5.115v-4.71z"],
      google: ["M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z","M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z","M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z","M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"],
      grok: ["M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"],
      claude: ["M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z"]
    };
    const panel = document.createElement("div");
    panel.className = "reading-tools";
    const buttons = providers.map(([key, name, base, size, x, y]) => {
      const url = base + "總結這篇文章: " + encodeURIComponent(canonical);
      const transform = "translate(" + (17.5+x) + " " + (17.5+y) + ") scale(" + (size/24) + ") translate(-12 -12)";
      return `<a href="${esc(url)}" data-brand="${key}" aria-label="${name} 總結文章（新分頁）" target="_blank" rel="noopener noreferrer">
        <span class="brand" aria-hidden="true"><svg viewBox="0 0 35 35" fill="currentColor" fill-rule="evenodd" focusable="false">
          <g transform="${transform}">${marks[key].map(d=>'<path d="'+d+'"/>').join("")}</g></svg></span><span class="app-name">${name}</span></a>`;
    }).join("");
    panel.innerHTML = `<section class="summary-tools" aria-labelledby="summary-heading">
      <h3 id="summary-heading">快速總結</h3><div class="providers">${buttons}</div></section>
      <a class="preferred-source" href="https://www.google.com/preferences/source?q=www.maxlist.xyz" target="_blank" rel="noopener noreferrer" aria-label="加入為 Google 偏好來源（新分頁）">
        <img src="${root}image/Gemini-icon.png" alt="" width="17" height="17"><span>加入為 Google 偏好來源</span></a>`;
    panel.querySelector(".providers").addEventListener("click", event => {
      const button = event.target.closest("a[data-brand]");
      if (button) (window.dataLayer ||= []).push({
        event:"cusevent", eventCategory:"AIButton", eventAction:"click", eventLabel:text(button)
      });
    });
    return panel;
  }

  // Link to the actual anchor, including nested headings and older EZ-TOC spans.
  // Posts without an index use their existing sections, never a placeholder.
  function chapters() {
    const entries = [];
    const fromToc = toc?.querySelectorAll('a[href^="#"]');
    if (fromToc?.length) {
      for (const a of fromToc) {
        let id = a.hash.slice(1);
        try { id = decodeURIComponent(id); } catch { /* A literal percent sign can be part of an anchor. */ }
        const anchor = document.getElementById(id);
        if (!anchor || !article.contains(anchor)) continue;
        const target = anchor.closest("h1,h2,h3,h4,h5,h6") || anchor;
        const label = text(a) || text(target);
        if (label) entries.push({target, hash:a.hash, label});
      }
    } else {
      const content = article.querySelector(".entry-content");
      if (!content) return entries;
      let headings = content.querySelectorAll("h2");
      if (!headings.length) headings = content.querySelectorAll("h3");
      for (const target of headings) {
        if (target.closest("nav,details,[hidden],[aria-hidden=true]") || !text(target)) continue;
        if (!target.id) target.id = "story-chapter-" + (entries.length+1);
        entries.push({target, hash:"#"+encodeURIComponent(target.id), label:text(target)});
      }
    }
    return entries;
  }

  // The same chapter links and summary tools move between the sidebar and
  // the mobile reader. Older browsers keep the original inline index.
  function mobileReader(panel, guide, index, count) {
    const sheet = document.createElement("dialog");
    if (typeof sheet.showModal !== "function") return;
    const caption = english ? "Contents" : "文章目錄";
    const title = '<span class="m-word">'+caption+'</span><span class="m-count">'+
      (english ? count+" section"+(count===1?"":"s") : count+" 節")+'</span>';
    const control = 'type="button" aria-haspopup="dialog" aria-controls="reader-sheet"';
    const upButton = '<button type="button" class="m-up" aria-label="'+(english?"Back to top":"回到頂端")+'">'+
      svg("M5 4h14M6 13l6-6 6 6M12 8v13")+'</button>';
    const reader = document.createElement("section");
    reader.id = "mobile-index";
    reader.className = "mobile-reader";
    reader.setAttribute("aria-label", caption);
    reader.innerHTML = `<button ${control} class="m-opener"><i class="m-mascot lens" aria-hidden="true"></i>
      ${title}${svg("m9 5 7 7-7 7","more")}</button>`;
    const opener = reader.querySelector("button");
    if (toc) toc.before(reader);
    else article.querySelector(".entry-content").prepend(reader);
    let jump = layout.querySelector(".toc-jump");
    if (!jump) {
      jump = document.createElement("a");
      jump.className = "toc-jump";
      jump.innerHTML = caption+down;
      layout.querySelector("#story-body").append(jump);
    }
    jump.href = "#mobile-index";

    const floating = document.createElement("div");
    floating.className = "m-float";
    floating.hidden = true;
    floating.innerHTML = `<button ${control} class="m-menu">
      ${svg("M8 6h13M8 12h13M8 18h9M3 6h.1M3 12h.1M3 18h.1")}
      <span>${english?"Contents":"目錄"}</span><small></small></button>${upButton}`;
    const menu = floating.querySelector(".m-menu");
    const position = menu.querySelector("small");
    const toggle = guide.querySelector("button");
    const footerTop = end.shadowRoot.querySelector(".to-top");
    const up = floating.querySelector(".m-up");
    const providers = panel.querySelector(".providers");
    const preference = panel.querySelector(".preferred-source");
    sheet.id = "reader-sheet";
    sheet.className = "mobile-reader m-sheet";
    sheet.setAttribute("aria-label",caption);
    sheet.innerHTML = `<div class="m-sheet-h"><i class="m-mascot writer" aria-hidden="true"></i>${title}
      <button class="m-close" type="button" aria-label="${english?"Close":"關閉文章目錄"}">${svg("M5 5 19 19M5 19 19 5")}</button></div>
      <div class="m-sheet-foot"><button class="m-resume" type="button">${english?"Continue reading":"繼續閱讀"}</button>${upButton}</div>`;
    document.body.append(floating, sheet);
    let trigger;
    function dismiss(restore = true) {
      if (!sheet.open) return;
      sheet.close();
      document.documentElement.classList.remove("sheet-shown");
      if (restore) trigger.focus({preventScroll:true});
    }
    function openSheet(event) {
      trigger = event.currentTarget;
      document.documentElement.classList.add("sheet-shown");
      sheet.showModal();
      const current = index.querySelector("[aria-current]");
      index.scrollTop = current ?
        index.scrollTop + current.getBoundingClientRect().top - index.getBoundingClientRect().top - index.clientHeight*.35 : 0;
    }
    opener.onclick = menu.onclick = openSheet;
    sheet.querySelector(".m-close").onclick = sheet.querySelector(".m-resume").onclick = () => dismiss();
    sheet.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
    sheet.addEventListener("click", event => {
      if (event.target !== sheet) return;
      const rect = sheet.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientX < rect.left || event.clientX > rect.right) dismiss();
    });
    up.onclick = sheet.querySelector(".m-up").onclick = () => {
      dismiss(false);
      brand.focus({preventScroll:true});
      scrollTo({top:0, behavior:reduced.matches?"instant":"smooth"});
    };

    function adapt() {
      // Keep a single return control and leave the copyright line clear.
      footerTop.style.visibility = wide.matches ? "" : "hidden";
      if (wide.matches) {
        dismiss(false);
        floating.hidden = true;
        toggle.after(index);
        index.hidden = toggle.getAttribute("aria-expanded")==="false";
        panel.prepend(guide);
        sidebar.append(panel);
      } else {
        guide.remove();
        sheet.querySelector(".m-sheet-h").after(index);
        index.hidden = false;
        reader.append(panel);
      }
    }
    function update(current) {
      if (sheet.open) return;
      const atTop = scrollY <= Math.min(310,innerHeight*.5);
      if (floating.hidden !== atTop) floating.hidden = atTop;
      if (floating.hidden) return;
      const reading = reader.getBoundingClientRect().bottom <= top.offsetHeight+16 &&
        end.getBoundingClientRect().top > innerHeight-70;
      if (menu.hidden === reading) menu.hidden = !reading;
      const label = current ? current.querySelector("b").textContent+" / "+count : "";
      if (position.textContent !== label) position.textContent = label;
      const max = Math.max(1,document.documentElement.scrollHeight-innerHeight);
      up.style.setProperty("--progress",Math.min(1,scrollY/max)*360+"deg");
      // Keep the rightmost provider and Google link tappable on short screens.
      const box = floating.getBoundingClientRect();
      const icons = providers.getBoundingClientRect();
      const pref = preference.getBoundingClientRect();
      const overlaps = rect => rect.right>box.right-51 && rect.bottom>box.top-5 && rect.top<box.bottom+5;
      const lift = overlaps(icons)||overlaps(pref) ? Math.ceil(box.bottom-icons.top+12) : 0;
      up.style.setProperty("--lift",lift+"px");
    }
    return {adapt, dismiss, update};
  }

  function installReadingTools() {
    const entries = chapters();
    const panel = summaryPanel();
    sidebar.append(panel);
    // A long index scrolls with the page, so every item remains reachable.
    function fitPanel() {
      panel.classList.toggle("pinned", wide.matches &&
        innerHeight >= panel.offsetHeight + top.offsetHeight + 36);
    }
    const observer = new ResizeObserver(fitPanel);
    observer.observe(panel);
    observer.observe(top);
    addEventListener("resize", fitPanel);
    fitPanel();
    if (!entries.length) return;
    toc?.classList.add("inline-article-index");
    const guide = document.createElement("section");
    guide.className = "guide";
    guide.innerHTML = `<button type="button" class="guide-head" aria-controls="chapter-links" aria-expanded="true">文章目錄</button>
      <nav class="guide-index" id="chapter-links" aria-label="本篇文章目錄"></nav><i class="ink writer" aria-hidden="true"></i>`;
    panel.prepend(guide);
    const button = guide.querySelector("button");
    const nav = guide.querySelector("nav");
    button.addEventListener("click", () => {
      nav.hidden = !nav.hidden;
      button.setAttribute("aria-expanded", String(!nav.hidden));
    });
    const reader = mobileReader(panel, guide, nav, entries.length);
    const prefix = /^([一二三四五六七八九十]+、|\d+[.、] +)\s*/;
    const links = entries.map(({target, hash, label}, i) => {
      const number = String(i+1).padStart(2,"0");
      const a = document.createElement("a");
      a.href = hash;
      a.className = "guide-link";
      a.innerHTML = `<b>${number}</b><span>${esc(label.replace(prefix,"").replace(/：$/,""))}</span>`;
      nav.append(a);
      // Only restyle an existing, matching chapter number. The source text
      // stays in the DOM for mobile, screen readers and external anchors.
      if (target.matches(".entry-content > h2")) {
        const node = [...target.childNodes].find(n=>n.nodeType===3 && n.textContent.trim());
        const match = node?.textContent.match(/^([一二三四五六七八九十]+)、/);
        if (match && match[1] === "一二三四五六七八九十"[i]) {
          const marker = document.createElement("span");
          marker.className = "chapter-number";
          marker.dataset.n = number;
          node.splitText(match[0].length);
          node.before(marker);
          marker.append(node);
        }
      }
      a.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.stopPropagation();
        reader?.dismiss(false);
        for (let d = target.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
        if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus({preventScroll:true});
        window.scrollBy({top:target.getBoundingClientRect().top-top.offsetHeight-24,behavior:"instant"});
      });
      return a;
    });
    let current, queued = false;
    function mark() {
      queued = false;
      const threshold = top.offsetHeight + (wide.matches ? 64 : 46);
      let next;
      for (let i=0; i<entries.length; i++) {
        if (entries[i].target.getBoundingClientRect().top > threshold) break;
        next = links[i];
      }
      if (!wide.matches) reader?.update(next);
      if (next === current) return;
      current?.removeAttribute("aria-current");
      next?.setAttribute("aria-current","location");
      current = next;
    }
    function scheduleMark() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(mark);
    }
    addEventListener("scroll", scheduleMark, {passive:true});
    addEventListener("resize", scheduleMark);
    addEventListener("load", scheduleMark);
    function arrange() {
      reader?.adapt();
      fitPanel();
      mark();
    }
    wide.addEventListener("change", arrange);
    arrange();
  }
  const wide = matchMedia("(min-width:992px)");
  installReadingTools();

  for (const a of document.querySelectorAll(".start-reading,.toc-jump")) {
    a.addEventListener("click",e=>{
      const target=document.getElementById(a.hash.slice(1));
      if(!target)return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if(target.matches("details"))target.open=true;
      (target.querySelector(".m-opener") || target).focus({preventScroll:true});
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
    document.querySelectorAll("#secondary .ez-toc-section,.mobile-reader .ez-toc-section,.section-index .ez-toc-section,#story-hero .ez-toc-section")
      .forEach(anchor => anchor.remove());
  }, {once:true});
  fit();
  new ResizeObserver(fit).observe(banner);
  document.fonts.ready.then(fit);
})();
