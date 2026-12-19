const panel = document.querySelector('#panel');
const buttons = [...document.querySelectorAll('#filters button')];
const names = { packs: '平台端', inspect: '视觉检测应用', sop: '智能工位应用' };
const repo = 'zhupeng0521/DigiVision-Portal';
const releaseBase = 'https://github.com/' + repo + '/releases/download/';
const systems = [
  ['Windows x64', /windows-x64.*\.exe$/i],
  ['macOS Apple Silicon', /macos-arm64.*\.dmg$/i]
];
const demos = [
  ['classification', '工件分类', '用实拍照片对比不同工件，了解模型如何区分类别。'],
  ['ocr', '工件分类与字符识别（OCR）', '打开演示项目，查看工件类别和图片中的字符标注。']
];
let active = 'packs';
let assets = [];
let versionStatus = '正在查询版本…';

function updateDownloads() {
  if (active === 'sop') return;
  const prefix = active === 'packs' ? 'DigiVision-Platform-' : 'DigiVision-Inspect-';
  const list = document.querySelector('#systems');
  list.replaceChildren();
  for (const [title, pattern] of systems) {
    const asset = assets.find(a => a.name.startsWith(prefix) && pattern.test(a.name));
    const el = document.createElement(asset ? 'a' : 'span');
    el.textContent = title + ' · ' + (asset ? asset.version + ' ↓' : versionStatus);
    if (asset) {
      el.href = asset.browser_download_url;
      el.className = 'cta';
    }
    list.append(el);
  }
  for (const el of document.querySelectorAll('#examples a')) {
    const file = 'DigiVision-' + el.id + '.zip';
    el.href = assets.find(a => a.name === file)?.browser_download_url || releaseBase + 'scenarios-v1/' + file;
  }
}

function show(key) {
  active = key;
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.key === key);
  panel.innerHTML = '<h3>' + names[key] + '</h3>';
  if (key === 'sop') {
    panel.innerHTML += '<p>在 DigiSOP 下载页选择安装包。Windows 提供 CPU 和 CUDA 版本，Mac 适用于 Apple 芯片。</p><a class="cta" href="https://ph1bo.github.io/DigiSOP-Releases/#download">前往智能工位应用下载页 ↗</a>';
    return;
  }
  const note = key === 'packs'
    ? '已安装平台端？直接下载下方场景包，导入后即可打开演示项目。'
    : '用于工位相机连接、产品检测和异常复核。';
  panel.innerHTML += '<p>' + note + '</p><div class="row" id="systems"></div>';
  if (key === 'packs') {
    panel.innerHTML += `
      <hr>
      <h3 id="demo-heading">演示场景包</h3>
      <p>适用于 Windows 和 macOS 平台端。下载 ZIP 文件后无需解压。</p>
      <div id="examples"></div>
      <details open>
        <summary>如何导入场景包？</summary>
        在平台端打开「系统设置」，找到「演示场景包」，点击「导入场景包」并选择下载的 ZIP 文件。导入后，当前工作区会新增一个独立的演示项目。
      </details>`;
    for (const [id, title, description] of demos) {
      const link = document.createElement('a');
      link.id = id;
      link.innerHTML = '<strong>' + title + '</strong><span>' + description + '</span>下载 ZIP ↓';
      document.querySelector('#examples').append(link);
    }
  }
  updateDownloads();
}

function route() {
  const key = location.hash.slice(1);
  if (!Object.hasOwn(names, key) && !['apps', 'resources', 'examples', 'ocr'].includes(key)) return;
  show(Object.hasOwn(names, key) ? key : 'packs');
  const target = key === 'ocr' ? '#ocr' : key === 'examples' ? '#demo-heading' : '#resources';
  document.querySelector(target).scrollIntoView({block:'start'});
}
for (const button of buttons) {
  button.onclick = () => {
    history.replaceState(null, '', '#' + button.dataset.key);
    show(button.dataset.key);
  };
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) route();
});
show('packs');
window.addEventListener('hashchange', route);
window.addEventListener('load', route);

async function sync() {
  try {
    const collected = [];
    for (let page = 1; page <= 10; page++) {
      const response = await fetch('https://api.github.com/repos/' + repo + '/releases?per_page=100&page=' + page,
        {signal: AbortSignal.timeout(9000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      for (const release of data) {
        if (release.draft || release.prerelease) continue;
        for (const asset of release.assets) {
          if (asset.state === 'uploaded' && asset.browser_download_url.startsWith(releaseBase)) {
            collected.push({...asset, version: release.tag_name});
          }
        }
      }
      if (data.length < 100) break;
    }
    assets = collected;
    versionStatus = '暂无公开版本';
  } catch {
    versionStatus = '版本信息暂不可用';
  }
  updateDownloads();
}
sync();
