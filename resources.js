const panel=document.querySelector('#panel'),buttons=[...document.querySelectorAll('button')];
const names={packs:'平台端',inspect:'视觉检测应用',sop:'智能工位应用'};
let active='packs';
function show(key){
 active=key;
 buttons.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.key===key));
 panel.innerHTML='<h3>'+names[key]+'</h3>';
 if(key==='sop'){
 panel.innerHTML+='<p>Windows 可选 CPU 或 CUDA 版本，macOS 适用于 Apple Silicon。</p><a class="cta" href="https://ph1bo.github.io/DigiSOP-Releases/#download">前往 Windows / macOS 下载区 ↗</a>';return;
 }
 panel.innerHTML+='<p>'+(key==='packs'?'先安装平台端，再选择下方场景包导入。':'在检测工位安装对应系统的客户端。')+'</p><div class="row" id="systems"></div>';
 for(const [title,pattern] of [['Windows x64',/windows-x64.*\.exe$/i],['macOS Apple Silicon',/macos-arm64.*\.dmg$/i]]){
 const asset=assets.find(a=>a.name.startsWith(key==='packs'?'DigiVision-Platform-':'DigiVision-Inspect-')&&pattern.test(a.name));
 const el=document.createElement(asset?'a':'span');
 el.textContent=title+(asset?' · '+asset.version+' ↓':statusText);
 if(asset){el.href=asset.browser_download_url;el.className='cta'}
 document.querySelector('#systems').append(el);
 }
 if(key==='packs'){
 panel.innerHTML+='<hr><h3>演示场景包</h3><p>Windows 和 macOS 共用同一份 ZIP 文件，无需解压。</p><div id="examples"></div><details open><summary>如何导入场景包？</summary>打开平台端，在系统设置中选择演示场景包，点击「导入场景包」，选择下载的 ZIP 文件。导入完成后，在当前工作区打开新建的演示项目。</details>';
 for(const [id,title] of [['classification','工件分类 · 实拍'],['ocr','工件分类与 OCR · 原项目']]){
 const file='DigiVision-'+id+'.zip';
 const asset=assets.find(a=>a.name===file)||{browser_download_url:'https://github.com/zhupeng0521/DigiVision-Portal/releases/download/scenarios-v1/'+file};
 const el=document.createElement('a');
 el.href=asset.browser_download_url;
 el.innerHTML='<strong>'+title+'</strong><span>'+(id==='ocr'?'查看工件分类和字符识别的标注样本。':'从实拍照片了解如何区分不同工件。')+'</span>下载 ZIP ↓';
 document.querySelector('#examples').append(el);
 }
 }
}
let assets=[],statusText=' · 尚未上线';
function route(){let k=location.hash.slice(1);if([...Object.keys(names),'apps','resources'].includes(k)){show(Object.hasOwn(names,k)?k:'packs');document.querySelector('#resources').scrollIntoView()}}
buttons.forEach(btn=>btn.onclick=()=>{history.replaceState(null,'','#'+btn.dataset.key);show(btn.dataset.key)});
show('packs');onhashchange=route;onload=route;
async function sync(){
 const repo='zhupeng0521/DigiVision-Portal';
 try{
 let collected=[];
 for(let page=1;page<=10;page++){
 const r=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=100&page='+page,{signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error();
 const data=await r.json();
 for(const release of data){
 if(release.draft||release.prerelease)continue;
 for(const a of release.assets)if(a.state==='uploaded'&&a.browser_download_url.startsWith('https://github.com/'+repo+'/releases/download/'))collected.push({...a,version:release.tag_name});
 }
 if(data.length<100)break;
 }
 assets=collected;statusText=' · 暂无公开版本';
 }catch{statusText=' · 版本信息暂不可用'}
 show(active);
}
if(location.hostname==='zhupeng0521.github.io')sync();
