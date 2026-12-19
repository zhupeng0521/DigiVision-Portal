const panel = document.querySelector('#panel');
const buttons = [...document.querySelectorAll('#filters button')];
const names = { packs: '平台端', inspect: '视觉检测应用', sop: '智能工位应用' };
const repo = 'zhupeng0521/DigiVision-Portal';
const releasesUrl = 'https://github.com/' + repo + '/releases';
const releaseBase = releasesUrl + '/download/';
const systems = [
  {target: 'windows-x64', title: 'Windows x64', suffix: /^windows-x64(?:-(?:(?:cuda|base)-)?setup)?\.exe$/, inspect: /windows-x64.*\.exe$/i},
  {target: 'macos-arm64', title: 'macOS Apple 芯片', suffix: /^macos-arm64\.dmg$/, inspect: /macos-arm64.*\.dmg$/i}
];
const demos = [
  ['classification', '工件分类', '用实拍照片对比不同工件，了解模型如何区分类别。'],
  ['ocr', '工件分类与字符识别（OCR）', '打开演示项目，查看工件类别和图片中的字符标注。']
];
let active = 'packs';
let assets = [];
let versions = [];
let releaseState = 'loading';

function releaseLink(label, url) {
  const link = document.createElement('a');
  link.textContent = label;
  link.href = url;
  return link;
}

function platformVersion(release, files) {
  const tag = release.tag_name;
  const parsed = /^v(\d+\.\d+\.\d+\.\d+)(?:-(windows-x64|macos-arm64))?$/.exec(tag);
  if (!parsed || !Number.isFinite(Date.parse(release.published_at))) return;
  const [, number, platform] = parsed;
  const prefix = 'DigiVision-Platform-' + number + '-';
  const body = typeof release.body === 'string' ? release.body.trim() : '';
  const metadata = /(?:^|\n)(?:Parts: ([1-9]\d{0,2})\r?\n)?(?:DigiVision-Platform-\S+ +)?SHA-256:? +([a-f0-9]{64})$/i.exec(body);
  const count = Number(metadata?.[1]);
  const downloads = {};
  for (const {target, title, suffix} of systems) {
    if (platform && target !== platform) continue;
    const candidates = files.filter(asset => asset.name.startsWith(prefix + target) &&
      asset.browser_download_url === releaseBase + tag + '/' + asset.name);
    if (target === 'windows-x64' && count) {
      // The command below may include only exact expected filenames with contiguous part numbers.
      const parts = candidates.filter(file => /\.exe\.\d+$/.test(file.name))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (count < 2 || parts.length !== count) continue;
      const name = parts[0].name.slice(0, -4);
      if (!suffix.test(name.slice(prefix.length)) ||
          !parts.every((part, i) => part.name === name + '.' + String(i + 1).padStart(3,'0'))) continue;
      downloads[title] = {name, parts, digest: metadata[2]};
    } else {
      const file = candidates.find(asset => suffix.test(asset.name.slice(prefix.length)));
      if (file) downloads[title] = {url: file.browser_download_url};
    }
  }
  if (!Object.keys(downloads).length) return;
  const notes = metadata ? body.slice(0, metadata.index).trim() : body;
  return {tag, version: 'v' + number, downloads, notes, published: release.published_at};
}

function splitDownload(label, {parts, name, digest}) {
  const group = document.createElement('div');
  group.className = 'split-download';
  const links = document.createElement('div');
  links.className = 'row';
  const heading = document.createElement('strong');
  heading.textContent = label + ' · 共 ' + parts.length + ' 卷';
  links.append(heading);
  parts.forEach((part, i) => {
    const link = releaseLink('分卷 ' + (i + 1) + ' ↓', part.browser_download_url);
    link.setAttribute('aria-label', '下载 ' + label + ' 第 ' + (i + 1) + ' 卷');
    links.append(link);
  });
  const guide = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = '如何合并安装包？';
  const instructions = document.createElement('p');
  const command = document.createElement('code');
  const merge = 'copy /b /-y ' + parts.map(part => '"' + part.name + '"').join('+') + ' "' + name + '"';
  const verify = 'certutil -hashfile "' + name + '" SHA256';
  const useCopy = merge.length + verify.length < 8000;
  instructions.textContent = '将所有分卷保存在同一个空文件夹，保留原文件名。' +
    (useCopy ? '在文件夹地址栏输入 cmd 并按回车，粘贴下面的命令即可合并并计算校验值。'
      : '在 7-Zip 文件管理器选中 .001 文件，选择「文件 → 合并文件」。然后在文件夹地址栏输入 cmd，按回车后运行下面的校验命令。');
  command.textContent = useCopy ? merge + ' && ' + verify : verify;
  const copy = document.createElement('button');
  copy.textContent = '复制命令';
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(command.textContent);
      copy.textContent = '已复制';
    } catch {
      copy.textContent = '请手动复制上方命令';
    }
  };
  const check = document.createElement('p');
  check.textContent = '确认合并后的 SHA-256 与下方一致，再运行安装包。';
  const hash = document.createElement('code');
  hash.textContent = digest;
  guide.append(summary, instructions, command, copy, check, hash);
  group.append(links, guide);
  return group;
}

function renderHistory(container) {
  container.replaceChildren();
  if (releaseState !== 'ready') return;
  if (!versions.length) {
    container.append(releaseLink('查看 GitHub 版本记录 ↗', releasesUrl));
    return;
  }
  const history = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = '版本记录（' + versions.length + '）';
  const list = document.createElement('ol');
  const more = document.createElement('button');
  more.textContent = '显示更多版本';
  function appendPage() {
    const start = list.childElementCount;
    for (const version of versions.slice(start, start + 5)) {
      const entry = document.createElement('li');
      const heading = document.createElement('div');
      heading.className = 'row';
      const tag = document.createElement('strong');
      tag.textContent = version.version + ' · ' + Object.keys(version.downloads).join(' / ');
      const date = document.createElement('time');
      date.dateTime = version.published;
      date.textContent = new Date(version.published).toLocaleDateString('zh-CN', {year:'numeric',month:'long',day:'numeric'});
      heading.append(tag, date);
      const notes = document.createElement('p');
      notes.textContent = version.notes || '此版本未填写更新说明。';
      const links = document.createElement('div');
      links.className = 'row';
      for (const [title, item] of Object.entries(version.downloads)) {
        if (item.parts) {
          links.append(splitDownload(title, item));
          continue;
        }
        const download = releaseLink(title + ' ↓', item.url);
        download.setAttribute('aria-label', '下载 ' + version.version + ' ' + title);
        links.append(download);
      }
      links.append(releaseLink('GitHub Release ↗', releasesUrl + '/tag/' + version.tag));
      entry.append(heading, notes, links);
      list.append(entry);
    }
    more.hidden = list.childElementCount >= versions.length;
  }
  more.onclick = appendPage;
  history.append(summary, list, more);
  container.append(history);
  appendPage();
}

function updateDownloads() {
  if (active === 'sop') return;
  const list = document.querySelector('#systems');
  list.replaceChildren();
  list.setAttribute('aria-busy', releaseState === 'loading');
  if (releaseState === 'error') {
    const message = document.createElement('span');
    message.setAttribute('role', 'alert');
    message.textContent = '暂时无法获取版本信息';
    const retry = document.createElement('button');
    retry.textContent = '重试';
    retry.onclick = sync;
    list.append(message, retry, releaseLink('查看 GitHub 版本记录 ↗', releasesUrl));
  } else {
    for (const {title, inspect} of systems) {
      let tag, url;
      if (active === 'packs') {
        const latest = versions.find(v => v.downloads[title]);
        tag = latest?.version;
        const item = latest?.downloads[title];
        if (item?.parts) {
          list.append(splitDownload(title + ' · ' + tag, item));
          continue;
        }
        url = item?.url;
      } else {
        const file = assets.find(a => a.name.startsWith('DigiVision-Inspect-') && inspect.test(a.name));
        tag = file?.version;
        url = file?.browser_download_url;
      }
      if (url) {
        const download = releaseLink(title + ' · ' + tag + ' ↓', url);
        download.className = 'cta';
        list.append(download);
      } else {
        const unavailable = document.createElement('span');
        unavailable.textContent = title + ' · ' + (releaseState === 'loading' ? '正在查询版本…' : '暂无公开版本');
        list.append(unavailable);
      }
    }
  }
  if (active === 'packs') renderHistory(document.querySelector('#release-history'));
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
      <div id="release-history"></div>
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
  releaseState = 'loading';
  updateDownloads();
  try {
    const collected = [];
    const releases = new Map();
    for (let page = 1; page <= 10; page++) {
      const response = await fetch('https://api.github.com/repos/' + repo + '/releases?per_page=100&page=' + page,
        {cache: 'no-cache', signal: AbortSignal.timeout(9000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      for (const release of data) {
        if (release.draft || release.prerelease || !Array.isArray(release.assets)) continue;
        const files = release.assets.filter(asset => asset.state === 'uploaded' && asset.size !== 0 &&
          typeof asset.name === 'string' && asset.browser_download_url?.startsWith(releaseBase));
        for (const file of files) collected.push({...file, version: release.tag_name});
        const version = platformVersion(release, files);
        if (version) releases.set(version.tag, version);
      }
      if (data.length < 100) break;
    }
    assets = collected;
    versions = [...releases.values()].sort((a, b) =>
      b.version.localeCompare(a.version, 'en', {numeric:true}) || Date.parse(b.published) - Date.parse(a.published));
    releaseState = 'ready';
  } catch {
    releaseState = 'error';
  }
  updateDownloads();
}
sync();
