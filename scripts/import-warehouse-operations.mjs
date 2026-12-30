import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { load } from 'cheerio';
import assert from 'node:assert/strict';
import { countArticleArchives } from './archive-counts.mjs';

const slug = 'warehouse-operations';
const root = path.resolve(import.meta.dirname, '..');
const docs = path.join(root,'docs');
const template = path.join(root,'docs/post/chrome-extension-import/index.html');
const route = '/post/'+slug+'/';
const origin = 'https://www.maxlist.xyz';
const canonical = origin+route;
const headline = '從收到訂單，到寄出包裹';
const topic = '電商小細節';
const title = '【'+topic+'】'+headline;
const description = '同一批訂單的商品都撿齊了，包貨時為什麼還要調整出貨順序？分享怎麼把同類商品排在一起包、善用出貨單的空白版位、統一標籤格式、自動加總撿貨數量，以及怎麼看全通路銷售與即時庫存。';
const date = '2026-12-30T09:52:02+08:00';
const modified = '2026-12-30T16:36:36+08:00';
const id = '11013';
const classes = 'post-'+id+' post type-post status-publish format-standard has-post-thumbnail hentry category-220 category-analytics tag-215 tag-709';
const source = file => path.join(root,file);
const dest = file => path.join(docs,file);
const readPage = async file => load(await readFile(source('docs/'+file+'/index.html'),'utf8'));
const save = async (file,page) => {
  await mkdir(dest(file),{recursive:true});
  await writeFile(dest(file+'/index.html'), page.html());
};
const hash = data => createHash('sha256').update(data).digest('hex').slice(0,12);
async function addCover(name, suffix) {
  const file = source('artwork/'+slug+'/'+name+'.jpg');
  const output = 'image/data-monster/analytics/'+slug+suffix+'-'+hash(await readFile(file))+'.jpg';
  await copyFile(file,dest(output));
  return '/'+output;
}
const versioned = async file => '/'+file+'?v='+hash(await readFile(dest(file)));
const cover = await addCover('cover','');
const thumb = await addCover('thumb','-480');
const css = await versioned('assets/css/posts/'+slug+'.css');
const js = await versioned('assets/js/posts/'+slug+'.js');
const $ = load(await readFile(template,'utf8'));
$('title').text(title+' - Max行銷誌');
$('link[rel=canonical]').attr('href',canonical);
for (const [key,value] of Object.entries({
  description, 'article:published_time':date, 'article:modified_time':modified,
  'article:section':'數據分析', 'og:title':title, 'og:description':description, 'og:url':canonical,
  'og:image':origin+cover,'og:image:alt':title, 'og:image:width':'1200','og:image:height':'675',
  'twitter:title':title,'twitter:description':description,'twitter:image':origin+cover,
  'twitter:image:alt':title,'twitter:data2':'7 分鐘'
})) {
  const attr = /^(og|article):/.test(key) ? 'property' : 'name';
  const tag = $('meta['+attr+'="'+key+'"]');
  (tag.length ? tag : $('<meta>').attr(attr,key).appendTo('head')).attr('content',value);
}
const author = JSON.parse($('script.yoast-schema-graph').text())['@graph'].find(x=>x['@type']==='Person');
const graph = [
  {'@type':'Article','@id':canonical+'#article',mainEntityOfPage:{'@id':canonical},headline:title,description,
    author:{'@id':author['@id']},datePublished:date,dateModified:modified,inLanguage:'zh-TW',
    articleSection:['數據分析'],keywords:['電商倉庫','商品出貨排序','個人化溝通','撿貨單','全通路銷售分析','即時庫存','組合商品'],
    image:{'@type':'ImageObject',url:origin+cover,width:1200,height:675}},
  {'@type':'WebPage','@id':canonical,url:canonical,name:title+' - Max行銷誌',description,datePublished:date,dateModified:modified,inLanguage:'zh-TW'},
  author
];
$('script.yoast-schema-graph').html(JSON.stringify({'@context':'https://schema.org','@graph':graph}));
$('link[href*="posts/chrome-extension-import.css"]').attr('href','../..'+css);
$('body').removeClass('postid-11006').addClass('postid-'+id).append('<script defer src="../..'+js+'"></script>');
const article = $('main article').first();
article.attr({id:'post-'+id,class:classes,'data-category-names':JSON.stringify(['數據分析'])});
article.find('.entry-header').addClass('wh-head');
article.find('h1').html('<span>【'+topic+'】</span><span>'+headline+'</span>');
const analytics = $('script').filter((_,el) => $(el).text().includes('var dataLayer_content ='));
const tags = ['電商數據分析','數據自動化'];
const layer = {
  pageTitle:$('title').text(),pagePostType:'post',pagePostType2:'single-post',
  pageCategory:[encodeURIComponent('所有文章'),'analytics'],pageAttributes:tags.map(encodeURIComponent),pagePostAuthor:'Max',
  pagePostDate:'30 12 月, 2026',pagePostDateYear:'2026',pagePostDateMonth:'12',pagePostDateDay:'30',
  pagePostDateDayName:'星期三',pagePostDateHour:date.slice(11,13),pagePostDateMinute:date.slice(14,16),pagePostDateIso:date,
  pagePostDateUnix:Date.parse(date)/1000,pagePostTerms:{category:['All posts','數據分析'],post_tag:tags},
  postCountOnPage:1,postCountTotal:1,postFormat:'standard'
};
analytics.html(analytics.html().replace(/var dataLayer_content = .*?;/, 'var dataLayer_content = '+JSON.stringify(layer)+';'));
article.find('time.published-time').attr('datetime',date).text('2026 年 12 月 30 日');
article.find('time.updated-time').attr('datetime',modified).text('2026 年 12 月 30 日');
article.find('.entry-thumb').html('<img width="1200" height="675" decoding="async" fetchpriority="high">');
article.find('.entry-thumb img').attr({src:'../..'+cover,alt:title});
article.find('.entry-content').attr('class','entry-content wh-story').html(await readFile(source('scripts/content/'+slug+'.html'),'utf8'));
const order = ['sorting','slip','labels','picking','stock'];
assert.deepEqual($('.wh-toc a').map((_,a)=>$(a).attr('href')).get(),order.map(id=>'#'+id));
assert.deepEqual($('.wh-story > h2').map((_,h)=>h.attribs.id).get(),order);
assert.deepEqual($('.wh-compare, .wh-pick-comparisons').map((_,dl)=>$(dl).attr('aria-labelledby')).get(),order.slice(0,-1));
order.forEach((id,i) => {
  const name = $('.wh-toc a[href="#'+id+'"]').text();
  assert.equal($('#'+id).text(),'一二三四五'[i]+'、'+name);
});
const routes = $('.wh-route-list').toArray().map(list=>$(list).children('li').toArray());
assert.deepEqual(routes.map(rows=>rows.map(row=>$(row).find('b').text()).join('')),['BFAEHDCG','ACFHBDEG']);
const times=routes[0].map(row=>$(row).find('time').attr('datetime'));
assert.deepEqual(times,[...times].sort());
routes.forEach((rows,i) => {
  const products=rows.map(row=>$(row).find('span').text());
  const switches=products.slice(1).filter((product,j)=>product!==products[j]).length;
  assert.equal($('.wh-route-foot b').eq(i).text(),'切換 '+switches+' 次');
});
const [byTime,byCategory] = routes.map(rows=>rows.map(row=>$(row).text()).sort());
assert.deepEqual(byTime,byCategory);
assert.equal($('#stock + figure.wh-monthly#sales').length,1);
assert.deepEqual($('#stock').nextUntil('.wh-ending').map((_,el)=>el.name).get(),['figure','p','p']);
assert.equal($('.wh-packing-list').length,2);
assert.equal($('.wh-packing-list').first().html(),$('.wh-packing-list').last().html());
const picking = $('#picking + p + .wh-picking');
assert.equal(picking.find('.wh-sku').text(),'A+B');
assert.deepEqual(picking.find('dt .wh-stage').map((_, el) => $(el).text()).get(),['優化前','優化後']);
assert.equal(picking.find('.wh-pick-bundle:not([hidden])').length,3);
assert.equal(picking.find('.wh-pick-take input[type="checkbox"]').length,2);
for (const [field,count] of [['data-pick-cups','5'], ['data-pick-papers','4']]) {
  assert.deepEqual(picking.find('['+field+']').map((_,el)=>$(el).text()).get(),[count,count]);
}
$('.wh-compare').each((_, pair) => {
  assert.deepEqual($(pair).find('dt .wh-stage').map((_, el) => $(el).text()).get(),['優化前','優化後']);
  assert.equal($(pair).find('dd > .wh-figure:first-child + .wh-copy').length,2);
  assert.equal($(pair).find('div:first-child > dd > .wh-before').length,1);
  assert.equal($(pair).find('div:last-child > dd > .wh-figure:not(.wh-before)').length,1);
});
assert.equal($('link[href*="/posts/warehouse-operations.css"]').length,1);
await save(route,$);
const counts=await countArticleArchives(docs);
const archives=['2026','category/所有文章','category/analytics',...tags.map(t=>'tag/'+t)];
for (const dir of archives) {
  const archive = await readPage(dir);
  const row = archive('.posts-layout > .row').first();
  assert.equal(row.length,1);
  archive('#post-'+id).remove();
  row.prepend('<article id="post-'+id+'" class="'+classes+' post-align-center post-vertical-align-middle col-lg-4 col-md-4"><div class="content-inner"><div class="entry-thumb"><a href="'+route+'" title="'+title+'"><img src="'+cover+'" width="1200" height="675" alt="'+title+'" loading="lazy" decoding="async"></a></div><header class="entry-header"><h2 class="title-post entry-title"><a href="'+route+'" rel="bookmark">'+title+'</a></h2></header><div class="entry-meta below-excerpt delimiter-dot"><span class="posted-on">最後更新時間 <a href="'+route+'" rel="bookmark"><time class="entry-date updated-time" datetime="'+modified+'">2026 年 12 月 30 日</time></a></span></div></div></article>');
  row.find('#post-'+id+' img').attr({
    srcset: thumb+' 480w, '+cover+' 1200w', sizes:'(max-width: 720px) 100vw, 480px'
  });
  const meta = archive('meta[name="description"]');
  const previous = meta.attr('content');
  const latest = row.find('article .entry-title').slice(0,2).toArray().map(el=>archive(el).text().trim());
  const summary = dir==='2026' ? '2026 年 Max行銷誌文章彙整，共 '+counts.byYear['2026']+' 篇。'
    : dir==='category/所有文章' ? previous.replace(/全部 \d+ 篇/, '全部 '+counts.total+' 篇')
    : previous.split('｜')[0]+'｜'+latest.join('、');
  meta.add(archive('meta[property="og:description"], meta[name="twitter:description"]')).attr('content',summary);
  const schema = archive('script.yoast-schema-graph');
  const collection = JSON.parse(schema.text());
  const current = (collection['@graph'] || [collection]).find(i=>i['@type']==='CollectionPage');
  if (current) {
    current.description = summary;
    schema.html(JSON.stringify(collection));
  }
  await save(dir,archive);
}
