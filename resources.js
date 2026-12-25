const panel = document.querySelector('#panel');
const buttons = [...document.querySelectorAll('#filters button')];
const names = { industry: '行业模型包', packs: '平台端', inspect: '视觉检测应用', sop: '智能工位应用' };
const repo = 'zhupeng0521/DigiVision-Portal';
const releasesUrl = 'https://github.com/' + repo + '/releases';
const releaseBase = releasesUrl + '/download/';
const sopReleases = 'https://github.com/ph1bo/DigiSOP-Releases/releases';
const apiBase = 'https://api.github.com/repos/' + repo;
const rawBase = 'https://raw.githubusercontent.com/' + repo + '/HEAD/';
const systems = [
  {target: 'windows-x64', title: 'Windows x64', suffix: /^windows-x64(?:-(?:(?:cuda|base)-)?setup)?\.exe$/, installer: /\.(?:exe|msi)$/i},
  {target: 'macos-arm64', title: 'macOS Apple 芯片', suffix: /^macos-arm64\.dmg$/, installer: /\.(?:dmg|pkg)$/i}
];
const demos = [
  ['classification', '紧固件端面分类', '对比 48 张螺栓头端和螺母端实拍图，跟踪异常复判和样本回流。'],
  ['ocr', '多目标检测与字符识别（OCR）', '查看四类物件的检测框，在 14 张留出图上核对 OCR 试读结果。']
];
let active = 'packs';
let versions = [];
let releaseState = 'loading';
const rendered = new WeakMap();

// Keep focus, open guides and copy-button feedback while a background source catches up.
function changed(container, data) {
  const signature = JSON.stringify(data);
  if (rendered.get(container) === signature) return false;
  rendered.set(container, signature);
  return true;
}

function releaseLink(label, url) {
  const link = document.createElement('a');
  link.textContent = label;
  link.href = url;
  return link;
}

function platformVersion(release, files, directory) {
  const tag = release.tag_name;
  const parsed = /^v(\d+\.\d+\.\d+\.\d+)(?:-(windows-x64|macos-arm64))?$/.exec(tag);
  if (!parsed || (!directory && !Number.isFinite(Date.parse(release.published_at)))) return;
  const [, number, platform] = parsed;
  const prefix = 'DigiVision-Platform-' + number + '-';
  const body = typeof release.body === 'string' ? release.body.trim() : '';
  const metadata = /(?:^|\n)(?:Parts: ([1-9]\d{0,2})\r?\n)?(?:DigiVision-Platform-\S+ +)?SHA-256:? +([a-f0-9]{64})$/i.exec(body);
  const count = Number(directory?.parts || metadata?.[1]);
  const digest = directory?.sha256 || metadata?.[2];
  const downloads = {};
  for (const {target, title, suffix} of systems) {
    if (platform && target !== platform) continue;
    const candidates = files.filter(asset => asset.name.startsWith(prefix + target) &&
      asset.browser_download_url === releaseBase + tag + '/' + asset.name);
    if (target === 'windows-x64' && count) {
      // The command below may include only exact expected filenames with contiguous part numbers.
      const parts = candidates.filter(file => /\.exe\.\d+$/.test(file.name))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (count < 2 || parts.length !== count || !/^[a-f0-9]{64}$/i.test(digest)) continue;
      const name = parts[0].name.slice(0, -4);
      if (!suffix.test(name.slice(prefix.length)) ||
          !parts.every((part, i) => part.name === name + '.' + String(i + 1).padStart(3,'0'))) continue;
      downloads[title] = {name, parts, digest};
    } else {
      const file = candidates.find(asset => suffix.test(asset.name.slice(prefix.length)));
      if (file) downloads[title] = {url: file.browser_download_url};
    }
  }
  if (!Object.keys(downloads).length) return;
  const notes = metadata ? body.slice(0, metadata.index).trim() : body;
  return {product:'packs', tag, version: 'v' + number, downloads, notes, published: release.published_at};
}

// A file belongs to a version only when its entire download path and system agree.
function assetName(tag, url, origin = releasesUrl) {
  const base = origin + '/download/' + tag + '/';
  if (typeof url !== 'string' || !url.startsWith(base) || /[?#\s]/.test(url)) return;
  try {
    const name = decodeURIComponent(url.slice(base.length));
    if (name && !/^[. ]|[\\/:*?"<>|\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(name)) return name;
  } catch { /* Ignore a malformed escape in an individual link. */ }
}

function appVersion(tag, files, published, notes) {
  const parsed = /^(sop|inspect)-v(\d+(?:\.\d+){1,3})-(windows-x64|macos-arm64)$/.exec(tag);
  const legacy = !parsed && /^[\w-][\w.-]*$/.test(tag) && !/^(?:sop|scenarios)-/i.test(tag);
  if (!parsed && !legacy) return;
  const downloads = {};
  for (const {title, target, installer} of systems) {
    if (parsed && target !== parsed[3]) continue;
    const variants = files.filter(f => installer.test(f.name) &&
      (!legacy || (f.name.startsWith('DigiVision-Inspect-') && f.name.toLowerCase().includes(target))));
    if (variants.length) downloads[title] = {variants};
  }
  if (!Object.keys(downloads).length) return;
  return {product:parsed?.[1] || 'inspect', tag, version:parsed ? 'v' + parsed[2] : tag,
    downloads, published, notes, legacy};
}

function sceneVersions(tag, files, published, notes) {
  const parsed = /^scenarios-(classification|ocr)-v(\d+(?:\.\d+){1,3})$/.exec(tag);
  if (!parsed && tag !== 'scenarios-v1') return [];
  const records = [];
  for (const [product, title] of demos) {
    if (parsed && product !== parsed[1]) continue;
    const file = files.find(f => f.name === 'DigiVision-' + product + '.zip');
    if (file) records.push({product, tag, version:'v' + (parsed?.[2] || '1.0.0'), published, notes,
      downloads:{[title]:{url:file.browser_download_url}}});
  }
  return records;
}

const versionPath = /^versions\/(platform|inspect|sop|scenarios)\/(windows-x64|macos-arm64|classification|ocr)\/(v\d+(?:\.\d+){1,3})\/README\.md$/;

// Existing DigiSOP versions stay at the original publisher. Limit this exception to
// exact installer names and the version selected by the SOP directory.
function originalSop(version, target, files, published, notes) {
  const stem = 'DigiSOP-' + version.slice(1) + '-';
  const allowed = target === 'windows-x64'
    ? ['Windows-x64-CPU-Setup.exe', 'Windows-x64-CUDA-Installer.exe']
    : ['macOS-arm64.dmg'];
  if (!files.every(f => allowed.some(name => f.name === stem + name) &&
      f.browser_download_url === sopReleases + '/download/' + version + '/' + f.name)) return;
  const record = appVersion('sop-' + version + '-' + target, files, published, notes);
  if (record) record.releaseUrl = sopReleases + '/tag/' + version;
  return record;
}

function directoryVersion(row) {
  const parsed = versionPath.exec(row?.path);
  if (!parsed || !Array.isArray(row.downloads) || !row.downloads.length) return;
  const [, folder, target, version] = parsed;
  const tag = row.tag;
  const files = row.downloads.map(f => ({name:f?.name, browser_download_url:f?.url}));
  if (new Set(files.map(f => f.name)).size !== files.length) return;
  const published = Number.isFinite(Date.parse(row.published)) ? row.published : '';
  const notes = typeof row.notes === 'string' ? row.notes.trim() : '';
  if (folder === 'sop' && tag === version) return originalSop(version, target, files, published, notes);
  const expected = folder === 'scenarios' ? 'scenarios-' + target + '-' + version
    : (folder === 'platform' ? '' : folder + '-') + version + '-' + target;
  if (tag !== expected && !(folder === 'scenarios' && version === 'v1.0.0' && tag === 'scenarios-v1')) return;
  if (files.some(f => !f.name || f.name !== assetName(tag, f.browser_download_url))) return;
  if (folder === 'scenarios') return sceneVersions(tag, files, published, notes).find(v => v.product === target);
  if (folder !== 'platform') return appVersion(tag, files, published, notes);
  const record = platformVersion({tag_name:tag, published_at:published}, files, row);
  if (record) return {...record, notes};
}

// Read the same small, structured sections as versions/index.json. Never render HTML from Markdown.
function readmeVersion(path, source) {
  const md = source.replace(/\r\n/g, '\n');
  const section = md.lastIndexOf(path.startsWith('versions/scenarios/') ? '\n## 下载场景包\n' : '\n## 下载安装包\n');
  if (section < 0) return;
  const header = md.slice(0, section);
  const note = header.split(/^## 更新说明[ \t]*$/m).slice(1).join('## 更新说明').trim();
  const notes = note.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&#123;', '{').replaceAll('&amp;', '&');
  const published = /^> 发布日期[：: ]+(\d{4}-\d{2}-\d{2})/m.exec(header)?.[1];
  const sha256 = /^## 完整(?:安装包|场景包) SHA-256\s+\x60?([a-f0-9]{64})\x60?\s*$/im.exec(md.slice(section))?.[1];
  const links = md.slice(section + 1).split('\n## ')[0];
  const downloads = [];
  let tag;
  for (const [,url] of links.matchAll(/^\s*[-*] \[.*?\]\((https:\/\/.+)\)[ \t]*$/gm)) {
    const origin = url.startsWith(sopReleases + '/download/') ? sopReleases : releasesUrl;
    tag ??= url.slice((origin + '/download/').length).split('/')[0];
    downloads.push({name:assetName(tag, url, origin), url});
  }
  const parts = downloads.some(f => /\.exe\.\d+$/.test(f.name)) ? downloads.length : undefined;
  return directoryVersion({path, tag, notes, published, downloads, parts, sha256});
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

function appendDownloads(container, title, item, version, latest = false) {
  if (item.parts) {
    const split = splitDownload(title + ' · ' + version, item);
    if (!latest || item.parts.length > 32) {
      container.append(split);
      return;
    }
    const online = releaseLink('Windows x64 · 在线安装 ↓', releaseBase + 'windows-online-v5/DigiVision-Online-x64.exe');
    online.className = 'cta';
    online.setAttribute('aria-label', '下载 Windows x64 在线安装器，运行后获取最新正式版');
    container.append(online);
    return;
  }
  const files = item.variants || [{name:'', browser_download_url:item.url}];
  const labels = files.map(f => /(?:^|[^a-z])(cuda|cpu|gpu)(?![a-z])/i.exec(f.name)?.[1].toUpperCase());
  files.forEach((file, i) => {
    const variant = /-Windows-x64-CUDA-Installer\.exe$/.test(file.name) ? 'CUDA 在线安装' :
      labels[i] && labels.indexOf(labels[i]) === labels.lastIndexOf(labels[i])
        ? labels[i] : files.length > 1 ? file.name : '';
    const hideVersion = latest && active === 'packs' && title === 'macOS Apple 芯片';
    const label = [title, variant, latest && !hideVersion && version].filter(Boolean).join(' · ');
    const download = releaseLink(label + ' ↓', file.browser_download_url);
    download.setAttribute('aria-label', '下载 ' + (hideVersion ? '' : version + ' ') + title + (variant ? ' ' + variant : ''));
    if (latest) download.className = 'cta';
    if (file.name && !hideVersion) download.title = file.name;
    container.append(download);
  });
}

function renderHistory(container, records, scenes = false) {
  if (!changed(container, records.length ? records : releaseState)) return;
  const open = container.firstElementChild?.open;
  const visible = container.querySelector?.('ol')?.childElementCount || 5;
  container.replaceChildren();
  if (!records.length) {
    if (releaseState === 'ready' && !scenes && active === 'packs')
      container.append(releaseLink('查看 GitHub 版本记录 ↗', releasesUrl));
    return;
  }
  const history = document.createElement('details');
  history.open = !!open;
  const summary = document.createElement('summary');
  summary.textContent = (scenes ? '场景包' : '') + '版本记录（' + records.length + '）';
  const list = document.createElement('ol');
  const more = document.createElement('button');
  more.textContent = '显示更多版本';
  function appendPage() {
    const start = list.childElementCount;
    for (const version of records.slice(start, start + (start ? 5 : visible))) {
      const entry = document.createElement('li');
      const heading = document.createElement('div');
      heading.className = 'row';
      const tag = document.createElement('strong');
      tag.textContent = version.version + ' · ' + Object.keys(version.downloads).join(' / ');
      heading.append(tag);
      if (version.published) {
        const date = document.createElement('time');
        date.dateTime = version.published;
        date.textContent = new Date(version.published).toLocaleDateString('zh-CN', {year:'numeric',month:'long',day:'numeric'});
        heading.append(date);
      }
      const notes = document.createElement('p');
      notes.textContent = version.notes || '此版本未填写更新说明。';
      const links = document.createElement('div');
      links.className = 'row';
      for (const [title, item] of Object.entries(version.downloads)) {
        if (scenes) {
          const download = releaseLink('下载 ZIP ↓', item.url);
          download.setAttribute('aria-label', '下载 ' + title + ' ' + version.version);
          links.append(download);
        } else appendDownloads(links, title, item, version.version);
      }
      links.append(releaseLink('GitHub Release ↗', version.releaseUrl || releasesUrl + '/tag/' + version.tag));
      entry.append(heading, notes, links);
      list.append(entry);
    }
    more.hidden = list.childElementCount >= records.length;
  }
  more.onclick = appendPage;
  history.append(summary, list, more);
  container.append(history);
  appendPage();
}

function renderLatest(list, records) {
  const latest = systems.map(({title}) => records.find(v => v.downloads[title]));
  list.setAttribute('aria-busy', releaseState === 'loading');
  if (!changed(list, [latest, latest.includes(undefined) && releaseState])) return;
  list.replaceChildren();
  if (releaseState === 'error') {
    const message = document.createElement('span');
    message.setAttribute('role', 'alert');
    message.textContent = '暂时无法获取版本信息';
    const retry = document.createElement('button');
    retry.textContent = '重试';
    retry.onclick = sync;
    list.append(message, retry, releaseLink('查看 GitHub 版本记录 ↗', releasesUrl));
  } else {
    for (const [i, {title}] of systems.entries()) {
      const version = latest[i];
      if (version) appendDownloads(list, title, version.downloads[title], version.version, true);
      else if (active !== 'sop') {
        const unavailable = document.createElement('span');
        unavailable.textContent = title + ' · ' + (releaseState === 'loading' ? '正在查询版本…' : '暂无公开版本');
        list.append(unavailable);
      }
    }
  }
  list.hidden = !list.childElementCount;
}

function updateDownloads() {
  if (active === 'industry') return;
  const records = versions.filter(v => v.product === active);
  renderLatest(document.querySelector('#systems'), records);
  renderHistory(document.querySelector('#release-history'), records.filter(v => !v.legacy));
  if (active === 'sop') {
    const backup = document.querySelector('#sop-archive');
    backup.className = records.length ? 'archive-link' : 'cta';
    backup.textContent = records.length ? '在 DigiSOP 下载页查看其他版本 ↗' : '前往智能工位应用下载页 ↗';
  }
  if (active !== 'packs') return;
  const scenes = versions.filter(v => demos.some(([id]) => v.product === id));
  renderHistory(document.querySelector('#scenario-history'), scenes, true);
  for (const el of document.querySelectorAll('#examples a')) {
    const scene = scenes.find(v => v.product === el.id);
    el.href = scene ? Object.values(scene.downloads)[0].url : releaseBase + 'scenarios-' + el.id + '-v1.0.2/DigiVision-' + el.id + '.zip';
    const label = el.querySelector?.('b');
    const text = scene ? '下载 ZIP · ' + scene.version + ' ↓' : '下载 ZIP ↓';
    if (label && label.textContent !== text) label.textContent = text;
  }
}

function showIndustry() {
  const file = 'DigiVision-industry-v3-full.zip';
  const base = releaseBase + 'industry-models-v3/';
  const digest = '051c55c53d986c81ffb3078ec4b0394ad0fb94f4a47c8e226521b4a450f3d70e';
  const files = Array.from({length:89}, (_, i) => file + '.' + String(i+1).padStart(3, '0'));
  panel.innerHTML = `
    <h3>行业模型包 v3</h3>
    <p>15 个模型 · 40 个样图选项 · 2.96 GB</p>
    <div class="industry-helpers">
      <a class="cta" href="${releaseBase}industry-helper-v4/DigiVision-Download-v4.exe">下载 Windows 助手 ↓<small>x64 · EXE · 7.5 MB</small></a>
      <a class="cta" href="${releaseBase}industry-helper-v4/DigiVision-Download-v4-mac-arm64.zip">下载 Mac 助手 ↓<small>Apple 芯片 · ZIP · 2.8 MB</small></a>
    </div>
    <div class="split-download industry-guide">
      <p>请先确认平台端「系统设置」中有「行业模型包」入口，并预留至少 7 GB 空间。</p>
      <h4>1. 打开下载助手</h4>
      <p>Windows 双击 EXE，在 Edge 窗口或默认浏览器查看进度。Mac（macOS 13 及以上）解压助手 ZIP 后，双击 DigiVision-Download-v4。</p>
      <p>v4 助手最多 6 路并行下载，显示进度、速度和预计剩余时间。下载时请保持窗口打开，可随时暂停或继续。失败会自动重试，中断后重新打开可续传。显示「校验通过」后，点击「打开文件夹」找到合并好的 ZIP。</p>
      <h4>2. 导入模型包</h4>
      <p>在「系统设置 → 行业模型包」点击「导入模型包」，选择用户目录「下载」（Downloads）中的 <strong>${file}</strong>。模型包无需解压，导入期间请保持页面打开。</p>
      <p>显示「已导入」后，进入「模型中心 → 行业模型库」，点击「试运行」，选择样图并运行推理。</p>
      <p>助手尚未正式签名，Mac 版未经公证。若系统阻止打开，可使用下方备用下载方式。</p>
      <div class="row"><a href="${releaseBase}industry-helper-v4/SHA256.txt">助手校验值 ↓</a>
        <a href="${releasesUrl}/tag/industry-helper-v4">助手发布说明 ↗</a></div>
      <details class="industry-backup"><summary>备用下载方式与模型包校验</summary>
      <h4>1. 下载并合并模型包</h4>
      <p>新建一个空文件夹，预留至少 7 GB 空间。在该文件夹运行对应命令，自动下载 89 卷、合并 ZIP 并显示校验值。</p>
      <div id="industry-auto"></div>
      <details class="manual-parts"><summary>手动下载或补齐缺少的分卷</summary>
      <p>保存到同一个空文件夹，保留原文件名和编号。前 88 卷各 32 MB，最后一卷约 3.2 MB。</p>
      <div class="industry-parts"></div>

      <p>在分卷所在文件夹打开命令行，按系统选择命令。请确认 89 卷齐全，并核对合并后的 SHA-256。</p>
      <div id="industry-commands"></div>
      </details>
      <h4>2. 核对完整 ZIP 的 SHA-256</h4>
      <p>命令输出应与下方一致。若不一致，请检查是否缺卷或下载中断，校验通过后再导入。</p>
      <code>${digest}</code>
      <div class="row"><a href="${base}checksums.txt">分卷校验值 ↓</a></div>
      </details>
      <hr>
      <p>TOPIQ 含非商业使用限制。请在使用前核对各组件的许可。</p>
      <div class="row"><a href="${base}NOTICES.txt">模型许可与样图来源 ↓</a></div>
    </div>`;
  files.forEach((name, i) => {
    const link = releaseLink('第 ' + (i + 1) + ' 卷 ↓', base + name);
    link.setAttribute('aria-label', '下载行业模型包第 ' + (i + 1) + ' 卷');
    panel.querySelector('.industry-parts').append(link);
  });
  const commands = [
    ['Windows · 命令提示符（cmd）', 'copy /b ' + files.join('+') + ' ' + file + ' && certutil -hashfile ' + file + ' SHA256'],
    ['macOS · 终端', 'cat ' + files.join(' ') + ' > ' + file + ' && shasum -a 256 ' + file]
  ];
  function addCommand(target, title, command) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = title;
    const code = document.createElement('code');
    code.textContent = command;
    const button = document.createElement('button');
    button.textContent = '复制命令';
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(command);
        button.textContent = '已复制';
      } catch { button.textContent = '请手动复制上方命令'; }
    };
    const tip = document.createElement('p');
    tip.textContent = title.startsWith('Windows') ? '在文件夹地址栏输入 cmd，回车后粘贴命令并运行。' : '在访达中右键点按文件夹，选择「新建位于文件夹位置的终端窗口」，粘贴命令并运行。';
    details.append(summary, tip, button, code);
    panel.querySelector(target).append(details);
  }
  for (const [title, command] of commands) {
    const curl = title.startsWith('Windows') ? 'curl.exe' : 'curl';
    addCommand('#industry-auto', title + ' · 自动下载',
      curl + ' --fail-early --retry 3 -fLO "' + base + file + '.[001-089]" && ' + command);
    addCommand('#industry-commands', title + ' · 仅合并校验', command);
  }
}

function show(key) {
  active = key;
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.key === key);
  if (key === 'industry') return showIndustry();
  const note = {
    packs:'已安装平台端？直接下载下方场景包，导入后即可打开演示项目。',
    inspect:'用于工位相机连接、产品检测和异常复核。',
    sop:'按作业步骤核对操作，及时提醒漏做或顺序错误。'
  };
  panel.innerHTML = '<h3>' + names[key] + '</h3><p>' + note[key] + '</p>' +
    '<div class="row" id="systems"></div><div id="release-history" class="version-history"></div>';
  if (key === 'sop') {
    panel.innerHTML += '<a id="sop-archive" href="https://ph1bo.github.io/DigiSOP-Releases/#download"></a>';
  }
  if (key === 'packs') {
    panel.innerHTML += `
      <hr>
      <h3 id="demo-heading">演示场景包</h3>
      <p>适用于 Windows 和 macOS 平台端。下载 ZIP 文件后无需解压。</p>
      <div id="examples"></div>
      <div id="scenario-history" class="version-history"></div>
      <details open>
        <summary>如何导入场景包？</summary>
        在平台端打开「系统设置」，找到「演示场景包」，点击「导入场景包」并选择下载的 ZIP 文件。导入后，当前工作区会新增一个独立的演示项目。
      </details>`;
    for (const [id, title, description] of demos) {
      const link = document.createElement('a');
      link.id = id;
      link.innerHTML = '<strong>' + title + '</strong><span>' + description + '</span><b>下载 ZIP ↓</b>';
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

async function request(url, timeout = 7000) {
  const response = await fetch(url, {cache:'no-cache', signal:AbortSignal.timeout(timeout)});
  if (!response.ok) throw Error('资源暂不可用');
  return response;
}

async function loadReleases() {
  const records = [];
  const seen = new Set();
  for (let page = 1; page <= 10; page++) {
    const data = await (await request(apiBase + '/releases?per_page=100&page=' + page)).json();
    if (!Array.isArray(data)) throw Error();
    for (const release of data) {
      const {tag_name:tag, published_at:published, body} = release;
      if (typeof tag !== 'string') continue;
      seen.add(tag);
      if (release.draft || release.prerelease || !Array.isArray(release.assets) ||
          !Number.isFinite(Date.parse(published))) continue;
      const files = release.assets.filter(f => f?.state === 'uploaded' && f.size > 0 && f.size < 2 ** 31 &&
        typeof f.name === 'string' && f.name === assetName(tag, f.browser_download_url))
        .map(({name, browser_download_url}) => ({name, browser_download_url}));
      const notes = typeof body === 'string' ? body.trim() : '';
      const platform = platformVersion(release, files);
      const app = appVersion(tag, files, published, notes);
      if (platform) records.push(platform);
      if (app) records.push(app);
      records.push(...sceneVersions(tag, files, published, notes));
    }
    if (data.length < 100) break;
  }
  return {records, seen};
}

async function loadIndex(url) {
  const data = await (await request(url, 4000)).json();
  if (!Array.isArray(data.versions)) throw Error();
  const rows = new Map();
  for (const row of data.versions) {
    const record = directoryVersion(row);
    if (record) rows.set(row.path, {record, sha:row.sha});
  }
  return rows;
}

async function loadDirectory(index) {
  // Pages can lag behind a Release. Read only changed version files from the default branch.
  const tree = await request(apiBase + '/git/trees/HEAD?recursive=1', 5000)
    .then(r => r.json()).catch(() => null);
  const paths = new Map();
  if (tree && Array.isArray(tree.tree) && !tree.truncated) {
    for (const item of tree.tree) {
      if (item.type === 'blob' && versionPath.test(item.path) && /^[0-9a-f]{40}$/.test(item.sha))
        paths.set(item.path, item.sha);
    }
  }
  const rows = await index;
  if (!tree || tree.truncated || !Array.isArray(tree.tree))
    return await loadIndex(rawBase + 'versions/index.json').catch(() => rows);
  const current = rows || new Map();
  if ([...paths].some(([path, sha]) => current.get(path)?.sha !== sha)) {
    const fresh = await loadIndex(rawBase + 'versions/index.json?v=' + tree.sha).catch(() => null);
    for (const [path, item] of fresh || []) {
      if (paths.get(path) === item.sha) current.set(path, item);
    }
  }
  for (const path of current.keys()) if (!paths.has(path)) current.delete(path);
  const pending = [...paths].filter(([path, sha]) => current.get(path)?.sha !== sha);
  // Bound concurrent raw requests if no index has ever been generated.
  const signal = AbortSignal.timeout(7500);
  async function readChanged() {
    while (pending.length && !signal.aborted) {
      const [path, sha] = pending.shift();
      try {
        const response = await fetch(rawBase + path + '?v=' + sha, {cache:'no-cache', signal});
        if (!response.ok) continue;
        const record = readmeVersion(path, await response.text());
        if (record) current.set(path, {record, sha});
        else current.delete(path);
      } catch { /* Keep other usable records if a single file cannot be loaded. */ }
    }
  }
  await Promise.all(Array.from({length:Math.min(4, pending.length)}, readChanged));
  return current.size || !paths.size ? current : null;
}

function displayCatalog(directory, releases, done) {
  const merged = new Map();
  for (const version of releases?.records || []) merged.set(version.product + '/' + version.tag, version);
  for (const {record} of directory?.values() || []) {
    const key = record.product + '/' + record.tag;
    const fallback = merged.get(key);
    // A recently withdrawn or incomplete release must not be restored from a stale index.
    const verified = !record.releaseUrl && releases?.seen.has(record.tag);
    if (verified && !fallback) continue;
    merged.set(key, {...record, downloads:verified ? fallback.downloads : record.downloads,
      published:record.published || fallback?.published, notes:record.notes || fallback?.notes});
  }
  const next = [...merged.values()].sort((a, b) => Number(!!a.legacy) - Number(!!b.legacy) ||
    b.version.localeCompare(a.version, 'en', {numeric:true}) || (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0));
  const state = done ? (directory || releases ? 'ready' : 'error') : 'loading';
  releaseState = state;
  versions = next;
  updateDownloads();
}

async function sync() {
  releaseState = 'loading';
  updateDownloads();
  let index, releases;
  const local = loadIndex('versions/index.json?v=102').catch(() => null).then(rows => {
    index = rows;
    if (rows?.size) displayCatalog(index, releases, false);
    return rows;
  });
  await Promise.all([
    loadDirectory(local).then(rows => {
      index = rows;
      if (rows?.size) displayCatalog(index, releases, false);
    }),
    loadReleases().catch(() => null).then(records => {
      releases = records;
      if (records?.records.length) displayCatalog(index, releases, false);
    })
  ]);
  displayCatalog(index, releases, true);
}

function startDownloads() {
  if (!('IntersectionObserver' in window)) return sync();
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    sync();
  }, {rootMargin:'700px'});
  observer.observe(document.querySelector('#resources'));
}
startDownloads();
