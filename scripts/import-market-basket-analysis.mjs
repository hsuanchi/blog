// Build in a local preview copy until publication is requested. Run finalize afterwards.
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { load } from 'cheerio';

const root = path.resolve(import.meta.dirname, '..');
const docs = path.join(root, 'docs');
const slug = 'market-basket-analysis';
const route = '/post/' + slug + '/';
const origin = 'https://www.maxlist.xyz';
const canonical = origin + route;
const topic = '電商數據分析';
const headline = '讀懂顧客的購買習慣';
const subtitle = ['用兩張圖找出', '加購與回購的機會'];
const title = `【${topic}】${headline}，${subtitle.join('')}`;
const description = '從一家咖啡店的 3,295 筆模擬訂單，看哪些商品一起買、顧客下次買什麼。透過商品關聯網絡圖、購買路徑桑基圖和支持度、信賴度、提升度圖解，找出加購與回購的機會。';
const alt = `【${topic}】讀懂顧客的購買習慣`;
const date = '2026-12-18T11:16:00+08:00';
const modified = '2026-12-19T13:41:08+08:00';
const dateText = '2026 年 12 月 18 日';
const modifiedText = '2026 年 12 月 19 日';
const id = '11012';
const classes = 'post-' + id + ' post type-post status-publish format-standard has-post-thumbnail hentry category-220 category-analytics tag-215 tag-165';
const read = async file => load(await readFile(path.join(docs,file,'index.html'),'utf8'));
async function save(dir, page) {
  await mkdir(path.join(docs,dir), {recursive:true});
  await writeFile(path.join(docs,dir,'index.html'), page.html());
}
async function version(asset) {
  const hash = createHash('sha256').update(await readFile(path.join(docs,asset))).digest('hex');
  return '/' + asset + '?v=' + hash.slice(0,12);
}
await mkdir(path.join(docs, 'image', slug), {recursive: true});
for (const name of ['cover.jpg', 'network.png', 'sankey.png']) {
  await copyFile(path.join(root, 'artwork', slug, name), path.join(docs, 'image', slug, name));
}
const cover = await version('image/' + slug + '/cover.jpg');
const css = await version('assets/css/posts/' + slug + '.css');
const js = await version('assets/js/posts/' + slug + '.js');
const $ = await read('post/chrome-extension-import');
$('title').text(title + ' - Max行銷誌');
$('link[rel=canonical]').attr('href',canonical);
for (const [key,value] of Object.entries({
  description, 'article:published_time':date, 'article:modified_time':modified,
  'article:section':'數據分析', 'og:title':title, 'og:description':description, 'og:url':canonical,
  'og:image':origin+cover,'og:image:alt':alt, 'og:image:width':'1200','og:image:height':'675',
  'twitter:title':title,'twitter:description':description,'twitter:image':origin+cover,
  'twitter:image:alt':alt,'twitter:data2':'10 分鐘'
})) {
  const attr = /^(og|article):/.test(key) ? 'property' : 'name';
  const tag = $('meta['+attr+'="'+key+'"]');
  (tag.length ? tag : $('<meta>').attr(attr,key).appendTo('head')).attr('content',value);
}
const author = JSON.parse($('script.yoast-schema-graph').text())['@graph'].find(x=>x['@type']==='Person');
const graph = [
  {'@type':'Article','@id':canonical+'#article',mainEntityOfPage:{'@id':canonical},headline:title,description,
    author:{'@id':author['@id']},datePublished:date,dateModified:modified,inLanguage:'zh-TW',
    articleSection:['數據分析'],keywords:['購物車關聯分析','購買序列分析','桑基圖'],
    image:{'@type':'ImageObject',url:origin+cover,width:1200,height:675}},
  {'@type':'WebPage','@id':canonical,url:canonical,name:title+' - Max行銷誌',description,datePublished:date,dateModified:modified,inLanguage:'zh-TW'},
  author
];
$('script.yoast-schema-graph').html(JSON.stringify({'@context':'https://schema.org','@graph':graph}));
$('link[href*="posts/chrome-extension-import.css"]').attr('href','../..'+css);
$('body').removeClass('postid-11006').addClass('postid-'+id).append('<script defer src="../..'+js+'"></script>');
const article = $('main article').first();
article.attr({id:'post-'+id,class:classes,'data-category-names':JSON.stringify(['數據分析'])});
article.find('h1').empty().append(
  $('<span class="mb-topic">').text(`【${topic}】`),
  $('<span class="mb-headline">').text(headline + '，'),
  $('<span class="mb-subtitle">').append(...subtitle.map(phrase => $('<span>').text(phrase)))
);
const analytics = $('script').filter((_,el) => $(el).text().includes('var dataLayer_content ='));
const layer = {
  pageTitle:$('title').text(),pagePostType:'post',pagePostType2:'single-post',
  pageCategory:[encodeURIComponent('所有文章'),'analytics'],
  pageAttributes:['電商數據分析','關聯分析'].map(encodeURIComponent),pagePostAuthor:'Max',
  pagePostDate:'18 12 月, 2026',pagePostDateYear:'2026',pagePostDateMonth:'12',pagePostDateDay:'18',
  pagePostDateDayName:'星期五',pagePostDateHour:'11',pagePostDateMinute:'16',pagePostDateIso:date,
  pagePostDateUnix:Date.parse(date)/1000,pagePostTerms:{category:['All posts','數據分析'],post_tag:['電商數據分析','關聯分析']},
  postCountOnPage:1,postCountTotal:1,postFormat:'standard'
};
analytics.html(analytics.html().replace(/var dataLayer_content = .*?;/, 'var dataLayer_content = '+JSON.stringify(layer)+';'));
article.find('time.published-time').attr('datetime',date).text(dateText);
article.find('time.updated-time').attr('datetime',modified).text(modifiedText);
article.find('.entry-thumb').html(`<img src="../..${cover}" width="1200" height="675" alt="${alt}" decoding="async" fetchpriority="high">`);
article.find('.entry-content').attr('class','entry-content basket-story').html(
  await readFile(path.join(root,'scripts/content',slug+'.html'),'utf8')
);
for (const img of article.find('.mb-duo-chart img')) {
  const asset = $(img).attr('src').slice(1);
  $(img).attr('src', '../..' + await version(asset));
}
await save(route,$);

for (const dir of ['2026','category/所有文章','category/analytics','tag/電商數據分析','tag/關聯分析']) {
  const archive = await read(dir);
  archive('#post-'+id).remove();
  const row = archive('.posts-layout > .row').first();
  if (!row.length) throw new Error('Archive layout changed in '+dir);
  row.prepend(`<article id="post-${id}" class="${classes} post-align-center post-vertical-align-middle col-lg-4 col-md-4"><div class="content-inner"><div class="entry-thumb"><a href="${route}" title="${title}"><img src="${cover}" width="1200" height="675" alt="${alt}" loading="lazy" decoding="async"></a></div><header class="entry-header"><h2 class="title-post entry-title"><a href="${route}" rel="bookmark">${title}</a></h2></header><div class="entry-meta below-excerpt delimiter-dot"><span class="posted-on">最後更新時間 <a href="${route}" rel="bookmark"><time class="entry-date updated-time" datetime="${modified}">${modifiedText}</time></a></span></div></div></article>`);
  await save(dir,archive);
}
const home = await read('');
home('.mh-case-side a[href="'+route+'"]').remove();
home('.mh-case-side').prepend(`<a class="mh-case" href="${route}" title="${title}"><img src="${cover}" alt="${alt}" width="1200" height="675" loading="lazy"><span><span class="mh-kicker">${topic}</span><span class="mh-case-title">${headline}</span><span class="mh-case-desc">${subtitle.join('')}。</span></span></a>`);
await save('', home);
console.log('Built '+route);
