/* Original, offline component specimens. No network, storage or external actions. */
(() => {
  'use strict';
  const data = window.STYLE_GALLERY;
  const params = new URLSearchParams(location.search);
  const record = data?.records.find(item => item.id === params.get('style'));
  const spec = record && data.specs[record.id];
  const main = document.getElementById('demo');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {check:'m5 12 4 4L19 6',arrow:'M5 12h14m-6-6 6 6-6 6',chevron:'m6 9 6 6 6-6',search:'M21 21l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',plus:'M12 5v14M5 12h14',minus:'M5 12h14',bookmark:'M6 3h12v18l-6-4-6 4z'};
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.arrow}"/></svg>`;
  if (!spec) {
    main.innerHTML = '<article class="specimen"><h1 class="title">找不到這份元件範本</h1><p>請從風格圖鑑開啟有效的本地參考。</p><a href="../../references/style-gallery.html">返回圖鑑</a></article>';
    document.querySelector('.viewer-notes').hidden = true;
    return;
  }
  if (params.get('embed') === '1') document.body.classList.add('embed');
  document.title = `${record.name}｜風格元件參考`;
  document.getElementById('style-name').textContent = record.name;
  document.getElementById('source-name').textContent = record.source_skill;
  for (const [key,value] of Object.entries(spec.tokens)) main.style.setProperty(`--${key==='onAccent'?'on-accent':key}`,value);
  const sheet = document.createElement('style'); sheet.textContent = spec.css + '\n.demo .specimen>.feedback,.demo .specimen>.detail-panel{grid-column:1/-1}.demo .specimen :is(button,input,select):disabled{color:var(--muted);background:var(--surface);border-style:dashed;cursor:not-allowed}.demo .specimen input[aria-invalid=true]{border:2px solid #b13b23}.demo .specimen .show-focus{outline:3px solid var(--ink);outline-offset:4px;box-shadow:0 0 0 2px var(--surface)}'; document.head.append(sheet);
  main.dataset.style = record.id;
  const image = (key, alt, cls='') => `<img class="${cls}" src="images/${esc(key)}.jpg" alt="${esc(alt || spec.imageAlt || data.imageAlts[key])}" loading="eager" decoding="sync">`;
  const heading = spec.titleParts ? spec.titleParts.map((part,i) => `${i ? image(spec.image,data.imageAlts[spec.image],'title-image'):''}<span class="title-part">${esc(part)}</span>`).join('') : esc(spec.title);
  const intro = `<div class="intro"><div class="eyebrow">${esc(spec.eyebrow)}</div><h1 class="title">${heading}</h1><p class="description">${esc(spec.description)}</p></div>`;
  const meta = '<div class="meta"><span class="tag">設計參考</span><span>工作室選輯</span><span>第 01 號</span></div>';
  const rows = (checkbox=false) => `<div class="rows">${['整理本週靈感','確認版面細節','收錄可用參考'].map((text,i)=>checkbox?`<label class="row"><input type="checkbox" ${i===0?'checked':''}><span>${text}</span><span class="row-note">${i===0?'已整理':'待整理'}</span></label>`:`<div class="row"><span>${text}</span><span class="row-note">${['今天','明天','本週'][i]}</span></div>`).join('')}</div>`;
  const progress = '<div class="progress" role="progressbar" aria-valuenow="62" aria-valuemin="0" aria-valuemax="100" aria-label="範例整理進度"><span></span></div>';
  const stats = '<div class="stat-grid"><div class="stat"><span class="stat-label">本週收錄</span><strong class="stat-value">24</strong></div><div class="stat"><span class="stat-label">已整理</span><strong class="stat-value">18</strong></div><div class="stat"><span class="stat-label">待確認</span><strong class="stat-value">6</strong></div></div>';
  const fields = `<div class="controls"><div class="field"><label for="collection-name">清單名稱</label><div class="input-wrap"><input id="collection-name" type="text" value="本週靈感" placeholder="輸入清單名稱" aria-describedby="field-error" autocomplete="off">${icon('bookmark')}</div><span id="field-error" class="error-text"></span></div><div class="field"><label for="collection-type">整理方式</label><div class="select-wrap"><select id="collection-type"><option>依主題整理</option><option>依日期整理</option><option>手動排序</option></select>${icon('chevron')}</div></div><label class="switch"><span>顯示整理進度</span><input type="checkbox" role="switch" aria-label="顯示整理進度" checked></label></div>`;
  const object = `<svg viewBox="0 0 520 240" role="img" aria-label="原創幾何物件示意"><defs><linearGradient id="obj" x1="0" y1="0" x2="1" y2="1"><stop stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".5"/></linearGradient></defs><ellipse cx="260" cy="209" rx="115" ry="12" fill="currentColor" opacity=".12"/><rect x="204" y="53" width="112" height="148" rx="26" fill="url(#obj)"/><rect x="218" y="66" width="84" height="74" rx="15" fill="var(--surface)" opacity=".88"/><circle cx="260" cy="172" r="17" fill="var(--surface)"/><circle cx="260" cy="172" r="8" fill="currentColor"/><path d="M232 102h56m-42-12v24m14-32v40m14-27v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="163" cy="104" r="27" fill="currentColor" opacity=".18"/><path d="m345 144 35 61h-70z" fill="currentColor" opacity=".35"/></svg>`;
  const visual = () => spec.titleParts ? '' : `<div class="visual">${spec.family==='portfolio'?(spec.images||[spec.image||'interior','architecture','book']).slice(0,3).map((key,i)=>`<figure class="photo-${i+1}">${image(key,data.imageAlts[key])}</figure>`).join(''):spec.image?image(spec.image,spec.imageAlt):object}</div>`;
  function chart(kind='bars') {
    const grid = [35,75,115].map(y=>`<path class="gridline" d="M15 ${y}H485"/>`).join('');
    let mark = '';
    const v = [32,58,46,82,68,106,91,122];
    if (kind==='heatmap') mark = Array.from({length:35},(_,i)=>`<rect class="cell" x="${20+(i%7)*67}" y="${8+Math.floor(i/7)*27}" width="57" height="20" rx="3" opacity="${.18+(i*7%11)/13}"/>`).join('');
    else if (kind==='forecast') mark='<path class="confidence" d="M280 58 350 25 420 12 480 5V76L420 84 350 92 280 78Z"/><path class="actual" d="M20 125 85 97 150 110 215 76 280 68"/><path class="forecast" d="M280 68 350 58 420 43 480 34"/>';
    else if (kind==='comparison') mark=v.slice(0,5).map((h,i)=>`<rect class="bar" x="${35+i*92}" y="${140-h}" width="27" height="${h}" rx="2"/><rect class="bar" x="${66+i*92}" y="${140-h*.7}" width="27" height="${h*.7}" fill-opacity=".35" stroke="var(--accent)" stroke-width="2" rx="2"/>`).join('');
    else if (kind==='funnel') mark=[450,350,240,130].map((w,i)=>`<rect class="bar" x="${250-w/2}" y="${8+i*35}" width="${w}" height="27" rx="2" opacity="${1-i*.15}"/>`).join('');
    else if (kind==='waterfall') mark=[70,24,35,-20,30,139].map((h,i)=>{const top=[70,46,11,11,21,1][i];return `<rect class="bar" x="${24+i*78}" y="${top}" width="48" height="${Math.abs(h)}" opacity="${h<0?.4:1}"/><path class="gridline" d="M${72+i*78} ${top+Math.abs(h)}h30"/>`;}).join('');
    else if (kind==='radial') mark='<circle cx="250" cy="75" r="59" fill="none" stroke="var(--line)" stroke-width="23"/><circle class="slice" cx="250" cy="75" r="59" fill="none" style="fill:none" stroke="var(--accent)" stroke-width="23" stroke-dasharray="248 371" transform="rotate(-90 250 75)"/><text x="250" y="80" text-anchor="middle">67%</text>';
    else if (kind==='scatter') mark=Array.from({length:22},(_,i)=>`<circle class="dot" cx="${22+i*21}" cy="${125-i*4+(i*13%29)}" r="${3+i%4}" opacity=".7"/>`).join('');
    else if (kind==='line'||kind==='sparkline') mark='<path class="confidence" d="M20 125 85 97 150 110 215 76 280 68 350 82 420 43 480 34V145H20Z"/><path class="line" d="M20 125 85 97 150 110 215 76 280 68 350 82 420 43 480 34"/>';
    else mark=v.map((h,i)=>`<rect class="bar" x="${22+i*59}" y="${145-h}" width="36" height="${h}" rx="3"/>`).join('');
    const labels={heatmap:'星期與時段的示例分布',forecast:'實線為範例記錄，虛線與淡色帶為示意預測',comparison:'兩組示例資料比較',funnel:'四個示例階段',waterfall:'示例增減項目與合計',radial:'示例完成比例',scatter:'兩項示例數值的分布',line:'八個示例觀測值',sparkline:'示例趨勢',bars:'八個示例分類'};
    const values={heatmap:Array.from({length:35},(_,i)=>`${i+1}格：${Math.round((.18+(i*7%11)/13)*100)}`).join('；'),comparison:'各組由左至右：A / B。第1組 32 / 22、第2組 58 / 41、第3組 46 / 32、第4組 82 / 57、第5組 68 / 48。',funnel:'由上而下：階段1 450、階段2 350、階段3 240、階段4 130。',forecast:'前五點為範例記錄；後三點以虛線表示示意預測，淡色區表示示意範圍。',waterfall:'起始 70、增加 24、增加 35、減少 20、增加 30；合計 139。'};
    const legend={heatmap:'淡色表示較低值，深色表示較高值。',comparison:'每組左側 A、右側 B。',funnel:'由上而下為階段 1–4。',forecast:'實線：記錄／虛線：預測。',waterfall:'前五項為起始及增減，第六項為合計。'};
    return `<div class="chart" data-chart="${kind}"><svg viewBox="0 0 500 150" role="img" aria-label="${labels[kind]||labels.bars}">${['radial','heatmap','funnel'].includes(kind)?'':grid}${mark}</svg><div class="chart-caption"><span>${labels[kind]||labels.bars}</span><span>範例資料</span></div>${values[kind]?`<details class="chart-values"><summary>查看範例數值</summary><p>${legend[kind]} ${values[kind]}</p></details>`:''}</div>`;
  }
  const tabs='<div class="tabs" aria-label="資料顯示方式"><button type="button" aria-pressed="true" data-tab="overview">概覽</button><button type="button" aria-pressed="false" data-tab="detail">明細</button></div>';
  let body='';
  switch(spec.family){
    case 'settings': body=fields;break;
    case 'data':body=tabs+stats+chart(spec.chart)+rows();break;
    case 'editorial':body=visual()+meta;break;
    case 'media':body=visual()+meta+`<div class="controls"><label class="switch"><span>收錄到精選</span><input type="checkbox" role="switch" aria-label="收錄到精選"></label></div>`;break;
    case 'product':body=visual()+meta;break;
    case 'portfolio':body=visual()+meta;break;
    case 'terminal':body='<div class="terminal-screen"><pre><code>workspace / inspiration\n\n  collection   weekly-notes\n  status       ready\n  items        24\n\n  next         review-layout</code></pre></div>'+fields;break;
    case 'commerce':body=visual()+meta+`<div class="quantity"><span>示範數量</span><button type="button" data-quantity="-1" aria-label="減少數量">${icon('minus')}</button><output id="quantity">1</output><button type="button" data-quantity="1" aria-label="增加數量">${icon('plus')}</button></div>`;break;
    case 'wellness':body=(spec.image?visual():'<div class="visual"><svg viewBox="0 0 240 180" role="img" aria-label="示例進度百分之六十二"><circle cx="120" cy="90" r="65" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="120" cy="90" r="65" fill="none" stroke="currentColor" stroke-width="9" stroke-dasharray="253 409" transform="rotate(-90 120 90)"/><text x="120" y="99" text-anchor="middle" fill="var(--ink)" font-size="30" font-family="var(--display)">62%</text></svg></div>')+stats;break;
    case 'timeline':body=meta+rows();break;
    case 'pricing':body=stats+rows();break;
    case 'social':body=visual()+rows();break;
    case 'onboarding':body=progress+fields;break;
    default:body=meta+rows(true)+progress;
  }
  const hasField=['settings','terminal','onboarding'].includes(spec.family);
  const primaryLabel=hasField?'儲存偏好':spec.family==='data'?'查看明細':'加入清單';
  main.innerHTML=`<article class="specimen family-${esc(spec.family)}">${intro}${body}<div class="actions"><button type="button" class="primary" ${hasField||spec.family==='data'?'':'aria-pressed="false"'}>${icon(hasField?'check':spec.family==='data'?'arrow':'bookmark')}<span>${primaryLabel}</span></button><button type="button" class="secondary">${icon('reset')}<span>重設</span></button></div><div class="detail-panel" hidden>範例明細：已整理 18 筆，另有 6 筆等待確認。所有數值僅用於觀察元件樣式。</div><p class="feedback" role="status" aria-live="polite"></p></article>`;
  if(spec.modes){
    const controls=document.createElement('div');controls.className='mode-controls';controls.setAttribute('aria-label','配色模式');
    controls.innerHTML='<button type="button" data-mode="dark">深色</button><button type="button" data-mode="light">淺色</button>';
    main.querySelector('.intro').after(controls);
    const setMode=mode=>{for(const [key,value]of Object.entries(spec.modes[mode]))main.style.setProperty(`--${key==='onAccent'?'on-accent':key}`,value);controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));main.dataset.mode=mode;};
    controls.addEventListener('click',e=>{if(e.target.dataset.mode)setMode(e.target.dataset.mode)});setMode(params.get('mode')==='light'?'light':'dark');
  }
  if(record.id==='unslop-craft-method'){
    const methods=data.supportingReferences, visualSlot=main.querySelector('.visual');
    const control=document.createElement('div');control.className='field';
    control.innerHTML=`<label for="image-treatment">影像方向與效果</label><select id="image-treatment">${methods.map(m=>`<option value="${esc(m.id)}">${esc(m.source_key)}</option>`).join('')}</select>`;
    visualSlot.before(control);const note=document.createElement('p');note.className='treatment-description';visualSlot.after(note);
    function renderTreatment(id){
      const method=methods.find(m=>m.id===id)||methods[0];main.dataset.treatment=method.id;
      const original={soft3d:'meadow-3d.webp',object:'unslop-dashboard-after.webp',engraving:'beacon-engraving.webp'};
      let art='';
      if(original[method.render_key]) art=`<img src="../../../unslop/references/refs/${original[method.render_key]}" alt="${esc(method.preview_scope)}">`;
      else if(method.render_key==='photo')art=image('coffee','紅色背景上一杯咖啡的實際攝影');
      else{
        let marks='';
        if(method.render_key==='painted')marks='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#caddeb"/><stop offset="1" stop-color="#f5e8cb"/></linearGradient></defs><rect width="520" height="240" fill="url(#sky)"/><path d="M20 66Q45 35 70 66Q90 48 110 68H20M300 45Q323 18 346 45Q370 23 390 48H300" fill="#fff"/><path d="M0 170Q120 110 220 175T520 155V240H0" fill="#607d64"/><path d="M0 194Q160 155 300 195T520 184V240H0" fill="#35564c"/><path d="M360 171V120L402 171Z" fill="#f1e6c8"/><path d="M344 176H410L398 190H358Z" fill="#253f3d"/>';
        else if(method.render_key==='optics')marks='<rect width="520" height="240" fill="#0b0d14"/><path d="M0 150H223" stroke="#eef0f5" stroke-width="4"/><path d="m220 175 40-115 55 115Z" fill="#1a1e28" stroke="#a3a9b8" stroke-width="2"/><path d="M258 145 520 70M262 148 520 112M267 151 520 157" stroke="#a5c7d5" stroke-width="3"/><path d="M223 150 258 145" stroke="#eef0f5" stroke-width="3"/>';
        else{
          const chars='.:1740$%',bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
          for(let y=0;y<30;y++)for(let x=0;x<65;x++){
            const px=x*8,py=y*8, sail=px>240&&px<360&&py>35&&py<175&&px<240+(py-35)*.86, left=px<232&&px>145&&py>70&&py<175&&px>232-(py-70)*.84, hull=py>180&&py<205&&px>140+(py-180)&&px<370-(py-180), water=py>218&&Math.sin(px/38+py/4)>.25;
            const value=sail?.38+px/650:left?.82:hull?.52:water?.2:.025;
            if(method.render_key==='glyphs'){if(value>.06)marks+=`<text x="${px}" y="${py+8}" fill="#eef0f5" font-family="Consolas,monospace" font-size="9">${esc(chars[Math.min(chars.length-1,Math.floor(value*chars.length))])}</text>`;}
            else if(method.render_key==='halftone')marks+=`<circle cx="${px+4}" cy="${py+4}" r="${value*4}" fill="#eef0f5"/>`;
            else if(method.render_key==='dither'){if(value>(bayer[(y%4)*4+x%4]+.5)/16)marks+=`<rect x="${px}" y="${py}" width="8" height="8" fill="#eef0f5"/>`;}
            else{const channel=(low,high)=>Math.round(low+(high-low)*value);marks+=`<rect x="${px}" y="${py}" width="8" height="8" fill="rgb(${channel(7,238)},${channel(8,240)},${channel(13,245)})"/>`;}
          }
        }
        art=`<svg viewBox="0 0 520 240" role="img" aria-label="${esc(method.preview_scope)}">${marks}</svg>`;
      }
      visualSlot.innerHTML=art;note.textContent=method.principle+' '+method.preview_scope;
      const credit=document.getElementById('photo-credit');credit.textContent=method.render_key==='photo'?'攝影來源與授權：本地 image-sources.json / coffee；方法改編自 Damir Sokolovsky，CC BY 4.0。':'方法／官方作品來源：Damir Sokolovsky (@heydamir)，CC BY 4.0；SVG 構圖與效果為 AI_Team 原創示意。';
    }
    const picker=control.querySelector('select');picker.value=methods.some(m=>m.id===params.get('treatment'))?params.get('treatment'):methods[0].id;picker.addEventListener('change',()=>renderTreatment(picker.value));renderTreatment(picker.value);
  }
  const article=main.querySelector('article'), primary=article.querySelector('.primary'),feedback=article.querySelector('.feedback');
  function reset(){
    article.querySelectorAll('.show-focus').forEach(el=>el.classList.remove('show-focus'));
    article.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);
    article.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
    article.querySelectorAll('.error-text').forEach(el=>el.textContent='');
    const input=article.querySelector('input[type=text]');if(input)input.value='本週靈感';
    const select=article.querySelector('select');if(select&&select.id!=='image-treatment')select.selectedIndex=0;
    article.querySelectorAll('input[type=checkbox]').forEach(el=>{el.checked=el.defaultChecked;const note=el.closest('.row')?.querySelector('.row-note');if(note)note.textContent=el.checked?'已整理':'待整理';});
    const quantity=article.querySelector('#quantity');if(quantity)quantity.value='1';
    primary.classList.remove('is-selected');primary.querySelector('span').textContent=primaryLabel;
    if(primary.hasAttribute('aria-pressed'))primary.setAttribute('aria-pressed','false');
    article.querySelector('.detail-panel').hidden=true;
    article.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab==='overview')));
    feedback.textContent='';
  }
  primary.addEventListener('click',()=>{
    if(hasField){const input=article.querySelector('input[type=text]');if(!input.value.trim()){input.setAttribute('aria-invalid','true');article.querySelector('.error-text').textContent='請填寫清單名稱。';input.focus();return;}input.removeAttribute('aria-invalid');article.querySelector('.error-text').textContent='';feedback.textContent='已在這份範例中儲存偏好，沒有送出資料。';}
    else if(spec.family==='data'){article.querySelector('.detail-panel').hidden=!article.querySelector('.detail-panel').hidden;const open=!article.querySelector('.detail-panel').hidden;article.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===(open?'detail':'overview'))));feedback.textContent=open?'已展開範例明細。':'已收合範例明細。';}
    else {const chosen=primary.getAttribute('aria-pressed')!=='true';primary.setAttribute('aria-pressed',String(chosen));primary.classList.toggle('is-selected',chosen);primary.querySelector('span').textContent=chosen?'已加入清單':primaryLabel;feedback.textContent=chosen?'已標記這份範例，可再次按下取消。':'已取消標記。';}
  });
  article.querySelector('.secondary').addEventListener('click',reset);
  article.querySelectorAll('[data-quantity]').forEach(button=>button.addEventListener('click',()=>{const out=article.querySelector('#quantity');out.value=String(Math.max(1,Math.min(9,Number(out.value)+Number(button.dataset.quantity))));feedback.textContent=`範例數量：${out.value}`;}));
  article.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{article.querySelectorAll('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));article.querySelector('.detail-panel').hidden=button.dataset.tab!=='detail';}));
  article.querySelectorAll('.row input').forEach(input=>input.addEventListener('change',()=>{input.closest('.row').querySelector('.row-note').textContent=input.checked?'已整理':'待整理';}));
  document.querySelector('[data-state=error]').disabled=!hasField;
  document.querySelectorAll('[data-state]').forEach(button=>button.addEventListener('click',()=>{
    reset();
    if(button.dataset.state==='focus'){const target=article.querySelector('input[type=text]')||primary;target.classList.add('show-focus');target.focus();}
    if(button.dataset.state==='disabled'){article.querySelectorAll('input,select,.primary').forEach(el=>el.disabled=true);feedback.textContent='這是停用外觀示範。按「重設」恢復操作。';}
    if(button.dataset.state==='error'&&hasField){article.querySelector('input[type=text]').value='';primary.click();}
  }));
  document.getElementById('signature').innerHTML=spec.signature.map(text=>`<li>${esc(text)}</li>`).join('');
  document.getElementById('source-note').textContent=spec.sourceNote;
  const sourceLink=document.getElementById('source-link');sourceLink.href='../../references/'+record.source_file;sourceLink.textContent=`閱讀來源：${record.source_key}`;
  const photos=[...new Set([spec.image,...(spec.images||[])].filter(Boolean))];
  if(record.id!=='unslop-craft-method')document.getElementById('photo-credit').innerHTML=photos.map(key=>{const p=data.images.find(x=>x.key===key);return p?`照片：${esc(p.author)}／<a href="${esc(p.sourcePage)}" target="_blank" rel="noreferrer">Unsplash</a>`:'';}).join('；');
  window.styleDemoReady=true;
})();
