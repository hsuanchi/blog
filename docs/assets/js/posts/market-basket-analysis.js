(() => {
  'use strict';
  const root = document.querySelector('.basket-story');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const number = n => n.toLocaleString('zh-TW');
  const percent = (n, total) => (100 * n / total).toLocaleString('zh-TW', {maximumFractionDigits: 1}) + '%';
  const sum = rows => rows.reduce((s, row) => s + row[0], 0);

  // One row per simulated path. The window ends 90 days after each first order.
  // A dash ends a path; it must not create a fictitious next transaction.
  const paths = [
    [125, '濾掛咖啡', '濾掛咖啡', '濾掛咖啡'], [30, '濾掛咖啡', '濾掛咖啡', '咖啡豆'],
    [75, '濾掛咖啡', '濾掛咖啡', '—'], [20, '濾掛咖啡', '手沖壺', '咖啡豆'],
    [10, '濾掛咖啡', '手沖壺', '磨豆機'], [10, '濾掛咖啡', '手沖壺', '—'],
    [55, '濾掛咖啡', '咖啡豆', '咖啡豆'], [25, '濾掛咖啡', '咖啡豆', '—'],
    [650, '濾掛咖啡', '—'],
    [120, '手沖壺', '咖啡豆', '咖啡豆'], [30, '手沖壺', '咖啡豆', '磨豆機'],
    [60, '手沖壺', '咖啡豆', '—'], [60, '手沖壺', '磨豆機', '咖啡豆'],
    [30, '手沖壺', '磨豆機', '—'], [200, '手沖壺', '—'],
    [130, '咖啡豆', '咖啡豆', '咖啡豆'], [10, '咖啡豆', '咖啡豆', '磨豆機'],
    [40, '咖啡豆', '咖啡豆', '—'], [30, '咖啡豆', '磨豆機', '咖啡豆'],
    [15, '咖啡豆', '磨豆機', '—'], [75, '咖啡豆', '—']
  ];
  // Break down those same orders by main item and optional extras.
  // Remaining orders contain the main product alone.
  const extras = {
    手沖壺: [
      [90, '濾杯', '濾紙', '咖啡豆'], [54, '濾杯', '濾紙', '電子秤'], [36, '濾杯', '濾紙', '分享壺'],
      [54, '濾杯', '分享壺'], [90, '濾杯'], [36, '濾紙'], [45, '咖啡豆'],
      [36, '電子秤', '溫度計'], [18, '電子秤'], [36, '溫度計']
    ],
    咖啡豆: [
      [180, '濾紙'], [60, '濾杯', '濾紙'], [20, '濾紙', '分享壺'],
      [90, '密封罐', '量豆匙'], [120, '密封罐'], [35, '量豆匙'],
      [80, '巧克力'], [55, '馬克杯'], [35, '電子秤'], [50, '清潔刷']
    ],
    磨豆機: [
      [45, '咖啡豆', '清潔刷'], [35, '咖啡豆'], [40, '清潔刷', '吹球'],
      [20, '清潔刷'], [15, '吹球'], [10, '電子秤']
    ],
    濾掛咖啡: [
      [190, '馬克杯'], [110, '馬克杯', '杯墊'], [70, '馬克杯', '禮盒袋'],
      [145, '隨行杯'], [45, '隨行杯', '杯墊'], [135, '餅乾', '禮盒袋'],
      [95, '巧克力', '禮盒袋'], [80, '餅乾'], [70, '巧克力']
    ]
  };
  const orders = [];
  for (const [item, sets] of Object.entries(extras)) {
    const total = paths.reduce((n, [qty, ...items]) => n + qty * items.filter(x => x === item).length, 0);
    for (const [qty, ...items] of sets) orders.push([qty, item, ...items]);
    orders.push([total - sum(sets), item]);
  }
  function pairs(key) {
    const counts = new Map();
    const subset = orders.filter(row => row.includes(key));
    for (const [n, ...items] of subset) {
      for (const item of items) if (item !== key) counts.set(item, (counts.get(item) || 0) + n);
    }
    return { total: sum(subset), items: [...counts].sort((a,b) => b[1] - a[1]) };
  }
  const stages = ['首購', '第二次', '第三次'];
  const labels = ['濾掛咖啡', '手沖壺', '咖啡豆', '磨豆機', '—'];
  const colors = ['drip', 'brewing', 'beans', 'grind', 'none'].map(name => 'var(--mb-' + name + ')');
  const palette = name => colors[labels.indexOf(name)];
  const activeOrders = (rows, step) => rows.filter(row => row[step] && row[step] !== '—');
  const cohort = (name, step = 1) => paths.filter(row => row[step] === name);
  function ranked(rows, step) {
    return labels.slice(0,-1).map(item => [item, sum(rows.filter(row => row[step] === item))])
      .filter(([,n]) => n).sort((a,b) => b[1] - a[1]);
  }
  const svg = (width, height, content) => '<svg aria-hidden="true" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' + content + '</svg>';

  // Bounds are fractions of the plot. Each item has desktop and phone positions
  // within its own category, then a preferred direction for the arc.
  const zones = [
    {title:'手沖器具',color:'brewing',wide:[.008,.025,.267,.975],narrow:[.005,.012,.61,.322],items:[
      ['溫度計',.43,.16,.25,.26,1], ['電子秤',.61,.31,.75,.26,1],
      ['手沖壺',.41,.46,.25,.54,-1], ['濾杯',.60,.61,.75,.54,-1],
      ['濾紙',.43,.76,.75,.83,-1], ['分享壺',.60,.91,.25,.83,1]
    ]},
    {title:'研磨與清潔',color:'grind',wide:[.29,.025,.696,.324],narrow:[.636,.012,.995,.322],items:[
      ['吹球',.25,.38,.5,.26,-1], ['磨豆機',.74,.38,.5,.54,1], ['清潔刷',.52,.79,.5,.83,1]
    ]},
    {title:'咖啡豆與保存',color:'beans',wide:[.29,.36,.696,.718],narrow:[.005,.347,.995,.558],items:[
      ['咖啡豆',.49,.36,.5,.35,-1], ['密封罐',.25,.78,.21,.77,1], ['量豆匙',.75,.78,.79,.77,-1]
    ]},
    {title:'濾掛與點心',color:'drip',wide:[.72,.025,.992,.555],narrow:[.005,.585,.475,.988],items:[
      ['餅乾',.61,.25,.5,.85,1], ['濾掛咖啡',.42,.54,.5,.55,1], ['巧克力',.57,.83,.5,.25,1]
    ]},
    {title:'杯具與包裝',color:'cups',wide:[.29,.752,.992,.975],narrow:[.503,.585,.995,.988],items:[
      ['馬克杯',.14,.61,.5,.22,-1], ['杯墊',.38,.61,.5,.44,1],
      ['隨行杯',.62,.61,.5,.66,-1], ['禮盒袋',.86,.61,.5,.88,-1]
    ]}
  ];
  const network = find('#basket-map');
  const productNames = zones.flatMap(zone=>zone.items.map(([name])=>name));
  const stats = Object.fromEntries(productNames.map(name=>[name,pairs(name)]));
  // Count each product once per order, using the same baskets as the network.
  const ranking = find('#sales-ranking');
  function showRanking(scope) {
    const kettle = scope === 'kettle';
    const rows = kettle ? stats['手沖壺'].items :
      productNames.map(name => [name, stats[name].total]).sort((a,b) => b[1]-a[1]);
    const count = kettle ? stats['手沖壺'].total : sum(orders);
    const step = kettle ? 100 : 500;
    const limit = Math.ceil(rows[0][1] / step) * step;
    const ticks = Array.from({length:limit/step+1}, (_,i) => '<span>'+number(i*step)+'</span>');
    const bars = rows.slice(0,6).map(([name,n],i) =>
      '<div class="mb-rank-row" role="listitem" data-item="'+name+'">' +
      '<span class="mb-rank-name"><small>'+(i+1)+'</small><b>'+name+'</b></span>' +
      '<span class="mb-rank-count" style="--share:'+n/limit*100+'%"><b>'+number(n)+'</b></span></div>'
    );
    find('.mb-rank-title').textContent = kettle ?
      number(count)+' 筆手沖壺訂單中，最常一起買的六項商品' :
      '全店 '+number(count)+' 筆訂單中，最常出現的六項商品';
    find('.mb-bars').innerHTML = '<div class="mb-rank-axis" aria-hidden="true">'+ticks.join('')+'</div>' +
      '<div role="list" aria-label="按訂單筆數排序">'+bars.join('')+'</div>';
    ranking.querySelectorAll('button').forEach(btn => {
      btn.setAttribute('aria-pressed',String(btn.dataset.scope === scope));
    });
  }
  ranking.addEventListener('click', event => {
    const button = event.target.closest('[data-scope]');
    if (button) showRanking(button.dataset.scope);
  });
  showRanking('store');

  const lines = productNames.flatMap((a,i)=>stats[a].items.filter(([b])=>
    productNames.indexOf(b)>i).map(([b,n])=>({a,b,n}))).sort((a,b)=>a.n-b.n);
  const positions = new Map();
  let chosen = '咖啡豆';

  // Test gentle arcs first. Penalize paths that run under labels or leave the plot.
  function curve(a,b,obstacles,w,h) {
    const from='M'+a.x+' '+a.y+' ';
    const to=' '+b.x+' '+b.y;
    // The phone layout has narrow passages between the category titles.
    if(w<610){
      if(a.name==='手沖壺' && b.name==='咖啡豆'){
        return from+'C'+[5,a.y,4,h*.243,4,h*.319].join(' ')+' C'+[4,h*.41,w*.105,b.y].join(' ')+to;
      }
      if(a.name==='咖啡豆' && (b.name==='馬克杯'||b.name==='巧克力')){
        const side=b.x>a.x ? 1 : -1;
        return from+'C'+[a.x+side*w*.07,h*.52,a.x,h*.638].join(' ')+to;
      }
      if(a.name==='電子秤' && b.name==='咖啡豆'){
        return from+'C'+[w*.705,h*.077,w*.66,h*.321].join(' ')+to;
      }
    }
    if(w>=610 && a.name==='分享壺' && b.name==='咖啡豆'){
      // Route through the gap between the paper filters and the storage jar.
      return from+'Q'+[w*.233,h*.823,w*.253,h*.70].join(' ')+' Q'+[w*.283,h*.532].join(' ')+to;
    }
    const dx=b.x-a.x,dy=b.y-a.y,sign=-a.lean*b.lean;
    const avoid=obstacles.filter(rect=>rect!==a&&rect!==b);
    let best=Infinity, path;
    const bends=[.19,-.19,.33,-.33,.09,-.09,.51,-.51,.74,-.74,1,-1,1.28,-1.28];
    if(w>=610 && b.name==='咖啡豆') {
      const approach={電子秤:-.13,手沖壺:.14,濾杯:.09,濾紙:.09};
      if(approach[a.name]!==undefined) bends.unshift(approach[a.name]);
    }
    for(const bend of bends){
      const cx=(a.x+b.x)/2-bend*dy*sign, cy=(a.y+b.y)/2+bend*dx*sign;
      let cost=0;
      for(let j=1;j<40 && cost<best;j++){
        const t=j/40, f=1-t;
        const x=f*f*a.x+2*t*f*cx+t*t*b.x, y=f*f*a.y+2*t*f*cy+t*t*b.y;
        if(x<4||x>w-4||y<4||y>h-4) cost+=100;
        for(const rect of avoid){
          if(Math.abs(x-rect.x)<rect.width/2+4 && Math.abs(y-rect.y)<rect.height/2+3) cost+=rect.heading?2:5;
        }
      }
      if(cost<best){
        best=cost;
        path='M'+a.x+' '+a.y+' Q'+[cx,cy,b.x,b.y].join(' ');
        if(!cost) break;
      }
    }
    return path;
  }
  function renderMap() {
    const w=network.clientWidth, small=w<610;
    const h=small?684:484;
    const headings=[], groups=[], buttons=[];
    positions.clear();
    for(const zone of zones){
      const [left,top,right,bottom]=small?zone.narrow:zone.wide;
      const width=w*(right-left), height=h*(bottom-top);
      const color='var(--mb-'+zone.color+')';
      const titleWidth=zone.title.length*(small?13:14)+8;
      const titleX=small && zone.color==='beans'?titleWidth/2+13:width/2;
      headings.push({x:w*left+titleX,y:h*top+(small?15:19),width:titleWidth,height:18,heading:true});
      const style='left:'+w*left+'px;top:'+h*top+'px;width:'+width+'px;height:'+height+'px;--hue:'+color;
      groups.push('<div class="mb-zone" style="'+style+'"><b style="left:'+titleX+'px">'+zone.title+'</b></div>');
      // Leave a gutter in the two-column brewing group and four-column cups group.
      const fraction=small && zone.color==='brewing' ? .46 : !small && zone.color==='cups' ? .216 : .83;
      const d=Math.min(small?88:110,width*fraction);
      for(const [name,px,py,mx,my,lean] of zone.items){
        const x=w*left+width*(small?mx:px),y=h*top+height*(small?my:py);
        positions.set(name,{name,x,y,lean,width:d,height:small?39:44,color});
        const location='left:'+x+'px;top:'+y+'px;width:'+d+'px;--hue:'+color;
        buttons.push('<button type="button" class="mb-node" data-key="'+name+'" style="'+location+'"><b>'+name+'</b></button>');
      }
    }
    const obstacles=[...positions.values(),...headings];
    const edges=lines.map(({a,b,n})=>{
      const d=curve(positions.get(a),positions.get(b),obstacles,w,h);
      const thickness=(w<438?1.2:1.55)+n/(w<438?65:44);
      return '<path d="'+d+'" stroke-width="'+thickness+'"/>';
    });
    network.innerHTML=groups.join('')+svg(w,h,edges.join(''))+buttons.join('');
    focusProduct(chosen);
  }
  function focusProduct(key) {
    chosen=key;
    const related=new Map(key?stats[key].items:[]);
    const peak=key?stats[key].items[0][1]:0;
    network.querySelectorAll('button').forEach(btn=>{
      const name=btn.dataset.key, n=related.get(name);
      const title=name+'，'+number(stats[name].total)+' 筆訂單';
      const label=btn.querySelector('b');
      label.textContent=name;
      btn.setAttribute('aria-pressed',String(name===key));
      btn.classList.toggle('mb-dim',Boolean(key && name!==key && !n));
      btn.classList.toggle('mb-peak',n===peak);
      let description=title;
      if(n){
        const rate=document.createElement('small');
        rate.textContent=percent(n,stats[key].total);
        label.append(rate);
        description+='，與'+key+'一起買 '+n+' 筆，占 '+rate.textContent;
      }
      btn.setAttribute('aria-label',description);
      btn.title=description;
    });
    network.querySelectorAll(':scope > svg path').forEach((path,i)=>{
      const {a,b,n}=lines[i];
      const active=a===key||b===key;
      const color=positions.get(a===key?b:a).color;
      path.style.display=!key||active?'':'none';
      path.setAttribute('stroke',!key?'#a2b8d4':n===peak?'var(--mb-accent)':color);
      path.setAttribute('opacity',!key ? .74 : n===peak ? .88 : .62);
    });
    find('#basket-all').disabled = !key;
    const caption = find('#basket-pairs');
    if (!key) {
      caption.innerHTML = '<b>一起買得最多的組合</b>有 370 筆訂單同時買了濾掛咖啡和馬克杯。點選任一商品，就能查看它的搭配比例。';
      return;
    }
    const {total,items} = stats[key];
    const rows = items.map(([name,n]) =>
      '<div class="mb-pair"><span>'+name+'</span><i style="--share:'+n/total*100+'%"></i><span>'+n+' 筆</span><strong>'+percent(n,total)+'</strong><small>信賴度</small></div>'
    );
    const keepOpen = caption.querySelector('details')?.open && caption.dataset.key === key;
    caption.dataset.key = key;
    const n = 3;
    caption.innerHTML = '<b>'+number(total)+' 筆'+key+'訂單，還買了什麼？</b>' + rows.slice(0,n).join('') +
      (rows.length > n ? '<details'+(keepOpen ? ' open' : '')+'><summary>其他 '+(rows.length-n)+' 項搭配</summary>'+rows.slice(n).join('')+'</details>' : '');
  }
  network.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (btn) focusProduct(chosen === btn.dataset.key ? '' : btn.dataset.key);
  });
  find('#basket-all').addEventListener('click', () => focusProduct(''));

  // Use the same baskets as the network for both the baseline and the selected orders.
  const rateChart = find('#pair-rates');
  const storeOrders = sum(orders);
  for (const group of rateChart.querySelectorAll('.mb-pair-study')) {
    const {base, extra} = group.dataset;
    const source = stats[base];
    const together = new Map(source.items).get(extra);
    const baseline = stats[extra].total;
    const counts = [[baseline,storeOrders], [together,source.total]];
    group.querySelectorAll('.mb-rate').forEach((row,index) => {
      const [n, total] = counts[index];
      row.querySelector('i').style.setProperty('--share', n / total * 100 + '%');
      row.querySelector('b').textContent = percent(n,total);
      row.querySelector('small').textContent = number(n)+' / '+number(total)+' 筆';
    });
    group.querySelector('.mb-study-count').textContent = base+'和'+extra+'一起結帳的 '+number(together)+
      ' 筆，占全店訂單的 '+percent(together,storeOrders)+'（支持度）。';
    const lift = (together / source.total) / (baseline / storeOrders);
    group.querySelector('strong').textContent = lift.toFixed(2) + ' 倍';
  }
  const countToggle = find('#show-counts');
  countToggle.addEventListener('click', () => {
    const show = rateChart.classList.toggle('show-counts');
    countToggle.setAttribute('aria-expanded', String(show));
    countToggle.textContent = show ? '收起筆數' : '看筆數';
    rateChart.querySelectorAll('small, .mb-study-count').forEach(el => { el.hidden = !show; });
  });

  const flow = find('#basket-flow');
  const stepLabel = (step, item) => item === '—' ? (step === 2 ? '無第二單' : '無第三單') : item;
  let selection = '';
  let model;
  function layoutFlow() {
    const width = flow.clientWidth;
    const compact = width < 470;
    const pad = compact ? 12 : 84;
    const columns = [pad,width / 2,width - pad];
    const unit = (compact ? 300 : 350) / sum(paths);
    const nodes = [], links = [];
    // Equal pixels per customer throughout. The dashed category is a terminal node only.
    for (let step = 1; step <= 3; step++) {
      let y = 41;
      for (const key of labels) {
        const rows = cohort(key,step);
        if (!rows.length) continue;
        const count = sum(rows), h = count * unit;
        const space = Math.max(46,h);
        const top = y + (space-h)/2;
        nodes.push({id:step+key, step,key,count,h,x:columns[step-1],y:top,rows,inY:top,outY:top});
        y += space + (compact ? 15 : 19);
      }
    }
    for (const a of nodes) {
      for (const b of nodes.filter(b => b.step === a.step+1)) {
        const rows = a.rows.filter(row => row[b.step] === b.key);
        if (!rows.length) continue;
        const h = sum(rows)*unit;
        links.push({id:a.id+b.id, a,b,y1:a.outY+h/2,y2:b.inY+h/2,h,rows});
        a.outY+=h;
        b.inY+=h;
      }
    }
    const height = Math.ceil(Math.max(...nodes.map(n => n.y+n.h/2+Math.max(27,n.h/2+8))));
    const ribbons = links.map(({a,b,y1,y2,h,id,rows}) => {
      const m = (a.x+b.x)/2;
      const d = 'M'+a.x+' '+y1+' C'+m+' '+y1+' '+m+' '+y2+' '+b.x+' '+y2;
      const color = palette(b.key === '—' ? b.key : a.key);
      const title = a.key+' → '+stepLabel(b.step,b.key)+'，'+sum(rows)+' 人';
      return '<g data-flow="'+id+'" fill="none" stroke="'+color+'"><title>'+title+'</title><path d="'+d+'" stroke-width="'+h+'"/><path d="'+d+'" stroke-width="0"/></g>';
    }).join('');
    const bars = nodes.map(n => '<rect x="'+(n.x-5)+'" y="'+n.y+'" width="10" height="'+n.h+'" fill="'+palette(n.key)+'" rx="2"/>').join('');
    const buttons = nodes.map(({step,key,id,x,y,h,count}) => {
      const pos = compact ? [32,x,width-32][step-1] : [x-45,x,x+45][step-1];
      return '<button type="button" class="mb-step" data-flow="'+id+'" aria-label="'+stages[step-1]+'，'+stepLabel(step,key)+'，'+count+' 人" style="left:'+pos+'px;top:'+(y+h/2)+'px;--mb-color:'+palette(key)+'">'+stepLabel(step,key)+'<small>'+number(count)+' 人</small></button>';
    }).join('');
    flow.innerHTML = svg(width,height,ribbons+bars) + buttons + '<div class="mb-stage">'+stages.map(t=>'<b>'+t+'</b>').join('')+'</div>';
    model = {links,nodes,unit};
    focusFlow(selection);
  }
  function focusFlow(id) {
    selection = id;
    const {links,nodes,unit} = model;
    const target = [...links,...nodes].find(n => n.id === id);
    const rows = target ? target.rows : paths;
    const overlap = part => sum(part.filter(row => rows.includes(row)));
    flow.querySelectorAll('g').forEach((g,i) => {
      const link = links[i];
      g.querySelector('path').setAttribute('opacity',id ? .095 : .45);
      g.lastElementChild.setAttribute('stroke-width',id ? overlap(link.rows)*unit : 0);
      g.lastElementChild.setAttribute('opacity',.82);
    });
    const bars = flow.querySelectorAll('rect');
    flow.querySelectorAll('button').forEach((btn,i) => {
      const n = overlap(nodes[i].rows);
      btn.setAttribute('aria-pressed',String(btn.dataset.flow === id));
      btn.classList.toggle('mb-dim',!n);
      btn.querySelector('small').textContent = number(n)+' 人';
      btn.setAttribute('aria-label', stages[nodes[i].step-1]+'，'+stepLabel(nodes[i].step,nodes[i].key)+'，'+n+' 人');
      bars[i].setAttribute('opacity', n ? 1 : .2);
    });
    find('#flow-all').disabled = !id;
    const note = find('#flow-detail');
    if (!target) {
      note.innerHTML = '<b>1,800 位首購顧客</b>首購後 90 天內，875 人下了第二單，620 人買到第三單。';
      return;
    }
    const {step,key} = target.b || target;
    const title = target.a ? stages[step-2]+'買'+target.a.key+' → '+stepLabel(step,key) :
      key === '—' ? stepLabel(step,key) : stages[step-1]+'買'+key;
    const total = sum(rows);
    let detail = '';
    if (step > 1) {
      const prev = ranked(rows,step-1);
      if (!target.a) detail += '上一單有 '+prev.map(([name,n]) => n+' 人買'+name).join('、')+'。';
    }
    if (step < 3 && key !== '—') {
      const next = ranked(rows,step+1);
      const returned = sum(activeOrders(rows,step+1));
      detail += '其中 '+returned+' 人有下一單（'+percent(returned,total)+'），'+next.map(([name,n]) => n+' 人買'+name).join('、')+'。';
      if (step === 1) detail += '這群首購客有 '+sum(activeOrders(rows,3))+' 人買到第三單。';
      else if (total > returned) detail += '另外 '+(total-returned)+' 人未下第三單。';
    }
    if (key === '—') detail += '只計算首購後 90 天，之後仍可能回來。';
    // Text alternatives make narrow ribbons reachable from a keyboard or phone.
    const relatedLinks = links.filter(l => l.a === target || l.b === target);
    const shortcuts = relatedLinks.map(({a,b,id,rows}) =>
      '<button type="button" data-track="'+id+'">'+stages[a.step-1]+' '+a.key+' → '+stepLabel(b.step,b.key)+' · '+sum(rows)+' 人</button>'
    ).join('');
    note.innerHTML = '<b>'+title+' · '+number(total)+' 人</b>'+detail+(shortcuts ? '<div class="mb-tracks">'+shortcuts+'</div>' : '');
  }
  find('#flow-detail').addEventListener('click', event => {
    const id = event.target.dataset.track;
    if (id) {
      focusFlow(id);
      if (!event.detail) find('#flow-all').focus({preventScroll:true});
    }
  });
  flow.addEventListener('click',event => {
    const item = event.target.closest('[data-flow]');
    if (item) focusFlow(item.dataset.flow === selection ? '' : item.dataset.flow);
  });
  find('#flow-all').addEventListener('click', () => focusFlow(''));

  function compare(key) {
    find('#basket-choice').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.textContent === key)));
    const {total,items} = stats[key];
    const rows = cohort(key);
    const groups = [
      ['同一筆訂單', '含'+key+'的 '+number(total)+' 筆訂單',items,'筆'],
      ['下一筆訂單', '以'+key+'為主的 '+number(sum(rows))+' 位首購客',ranked(rows,2),'人']
    ];
    find('#basket-result').innerHTML = groups.map(([label,scope,list,unit]) =>
      '<div><b>'+label+'</b><small>'+scope+'</small>'+list.slice(0,2).map(([name,count]) =>
        '<div><span>'+name+'</span><strong>'+count+' '+unit+'</strong></div>').join('')+'</div>'
    ).join('');
    find('#basket-insight').textContent = ({
      手沖壺:'先幫顧客挑適合的濾杯。等他用過壺，再問他平常喜歡喝什麼風味的咖啡。',
      濾掛咖啡:'送禮時，馬克杯讓這份禮物更完整。第二次仍買濾掛的人最多，回訪時可以讓他快速找到原來的口味。',
      咖啡豆:'同一單可以提醒顧客確認濾紙尺寸。第二次買豆子時，直接提供上次選的烘焙度與研磨方式，省去重新挑選的時間。'
    })[key];
  }
  find('#basket-choice').addEventListener('click',e => {
    if (e.target.matches('button')) compare(e.target.textContent);
  });
  compare('手沖壺');
  for (const [el,draw] of [[network,renderMap],[flow,layoutFlow]]) {
    let width;
    const render = () => {
      if (width !== el.clientWidth && el.clientWidth > 0) {
        width = el.clientWidth;
        draw();
      }
    };
    render();
    new ResizeObserver(render).observe(el);
  }
})();
