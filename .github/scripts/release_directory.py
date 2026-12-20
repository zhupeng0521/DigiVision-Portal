"""Create missing release notes and rebuild the public index from version READMEs."""
import base64
import hashlib
import html
import json
import os
import re
import subprocess
import time
from urllib.parse import quote, unquote

REPO = "zhupeng0521/DigiVision-Portal"
RELEASES = f"https://github.com/{REPO}/releases"
INDEX = "versions/index.json"
SYSTEMS = {"windows-x64": "Windows x64", "macos-arm64": "macOS Apple Silicon"}
PRODUCTS = {"platform": "DigiVision 平台端", "inspect": "视觉检测应用", "sop": "智能工位应用"}
SCENES = {"classification": "紧固件端面分类", "ocr": "多目标检测与字符识别（OCR）"}
META = re.compile(r"(?:^|\n)(?:Parts: ([1-9][0-9]{0,2})\n)?SHA-256:? +([a-f0-9]{64})$", re.I)
HASH = re.compile(r"sha256:([a-f0-9]{64})")
LINK = re.compile(r"^\s*[-*] \[.*?\]\((https://.+)\)[ \t]*$", re.M)
UNSAFE = re.compile(r'^[. ]|[\\/:*?"<>|\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]')


# This official release predates publication in the portal. Permit only these
# specific complete installers, without querying or executing third-party code.
SOP_ORIGIN = "https://github.com/ph1bo/DigiSOP-Releases/releases/download/v2.0.5/"
SOP_V205 = {
    "windows-x64": [
        ("DigiSOP-2.0.5-Windows-x64-CPU-Setup.exe", 701822422,
         "b40b475d6b1b3387a0c6c4f11026ade3cf0eb1cd20bc73811f8aaf07d01205fd"),
        ("DigiSOP-2.0.5-Windows-x64-CUDA-Installer.exe", 2239492,
         "686ea7f16f93c4a2bce4a829003c8362658ac325d928c28550dfe385d2a05f72"),
    ],
    "macos-arm64": [
        ("DigiSOP-2.0.5-macOS-arm64.dmg", 418107548,
         "4a7132a9d2d43806614fb539601604301319071ac1fa129bfa6c7dc23c4b9d7d"),
    ],
}


def official_sop(target):
    assets = [dict(name=name, size=size, state="uploaded", browser_download_url=SOP_ORIGIN + name,
                   digest="sha256:" + sha) for name, size, sha in SOP_V205[target]]
    return dict(tag_name="v2.0.5", published_at="2026-12-19T14:10:57Z", assets=assets)


def entries(tag):
    if tag == "scenarios-v1":
        return [("scenarios", key, "1.0.0") for key in SCENES]
    scene = re.fullmatch(r"scenarios-(classification|ocr)-v([0-9]+(?:\.[0-9]+){1,3})", tag)
    if scene:
        return [("scenarios", *scene.groups())]
    app = re.fullmatch(r"(?:(inspect|sop)-)?v([0-9]+(?:\.[0-9]+){1,3})-(windows-x64|macos-arm64)", tag)
    if app and (app[1] or app[2].count(".") == 3):
        return [(app[1] or "platform", app[3], app[2])]
    return []


def available(release, product, target, version):
    """Only uploaded assets on this exact tag are eligible. No asset is executed."""
    base = RELEASES + "/download/" + release["tag_name"] + "/"
    if product == "sop" and version == "2.0.5" and release["tag_name"] == "v2.0.5":
        return official_sop(target)["assets"]
    windows = target == "windows-x64"
    if product == "scenarios":
        pattern = re.escape(f"DigiVision-{target}.zip")
    elif product == "platform":
        stem = re.escape(f"DigiVision-Platform-{version}-{target}")
        pattern = stem + (r"(?:-cuda)?-setup\.exe(?:\.[0-9]+)?" if windows else r"\.dmg")
    else:
        pattern = r"(?i).+\.(exe|msi)" if windows else r"(?i).+\.(dmg|pkg)"
    files = []
    for asset in release.get("assets", []):
        name = asset.get("name", "")
        if not re.fullmatch(pattern, name) or UNSAFE.search(name):
            continue
        url = asset.get("browser_download_url", "")
        if (not url.startswith(base) or unquote(url[len(base):]) != name or re.search(r"[?#\s]", url)
                or asset.get("state") != "uploaded" or not 0 < asset.get("size", 0) < 2**31):
            raise ValueError("附件未上传完成、大小无效或下载地址不匹配。")
        files.append(asset)
    files.sort(key=lambda asset: asset["name"])
    if not files or len(files) != len({f["name"] for f in files}):
        raise ValueError("缺少匹配的附件或文件名重复。")
    return files


def release_info(release, product, target, version):
    files = available(release, product, target, version)
    body = (release.get("body") or "").replace("\r\n", "\n").strip()
    meta = META.search(body)
    notes = body[:meta.start()].strip() if meta else body
    digest = meta[2].lower() if meta else None
    parts = None
    if product == "platform" and (len(files) > 1 or re.search(r"\.exe\.[0-9]+$", files[0]["name"])
                                  or (meta and meta[1])):
        parts = int(meta[1]) if meta and meta[1] else 0
        stem = files[0]["name"].removesuffix(".001")
        if (parts < 2 or len(files) != parts or not stem.endswith(".exe")
                or any(f["name"] != f"{stem}.{n:03d}" for n, f in enumerate(files, 1))):
            raise ValueError("请核对分卷编号、总卷数和完整安装包 SHA-256。")
    if len(files) == 1:
        asset_hash = HASH.fullmatch(files[0].get("digest") or "")
        if asset_hash and digest and asset_hash[1] != digest:
            raise ValueError("说明中的 SHA-256 与附件不一致。")
        digest = asset_hash[1] if asset_hash else digest
    elif not parts:
        digest = None
    return files, notes, parts, digest


def document(release, product, target, version):
    files, notes, parts, digest = release_info(release, product, target, version)
    scene = product == "scenarios"
    title = SCENES[target] if scene else PRODUCTS[product]
    label = "Windows / macOS" if scene else SYSTEMS[target]
    kind = "场景包" if scene else "安装包"
    size = sum(f["size"] for f in files) / 2**20
    # The platform's published document and directory must agree byte for byte.
    lines = [f"# {title} v{version}", "", f"{label} · 正式版 · {size:.1f} MiB"]
    if product != "platform":
        lines += ["", "> 发布日期 " + release["published_at"][:10]]
    lines += ["", "## 更新说明", "", html.escape(notes, quote=False).replace("{", "&#123;"),
              "", "## 下载" + kind, ""]
    for n, f in enumerate(files, 1):
        name = html.escape(f["name"], quote=False).replace("[", "&#91;").replace("]", "&#93;").replace("{", "&#123;")
        url = f["browser_download_url"].replace("(", "%28").replace(")", "%29")
        item = f"分卷 {n}" if parts else kind
        lines.append(f"- [{item} · {name}]({url})")
    if parts:
        source = "+".join('"' + f["name"] + '"' for f in files)
        output = files[0]["name"].removesuffix(".001")
        lines += ["", "下载全部分卷，保留原文件名，放进同一个空文件夹。在资源管理器地址栏输入 `cmd` 并按回车，执行以下命令合并安装包并计算校验值。",
                  "", "```bat", f'copy /b /-y {source} "{output}" && certutil -hashfile "{output}" SHA256', "```"]
    if digest:
        lines += ["", f"## 完整{kind} SHA-256", "", f"`{digest}`"]
    if scene:
        lines += ["", "请保留 ZIP 格式，在平台端「系统设置 → 演示场景包」中导入。"]
    elif digest:
        lines += ["", "校验值一致后再打开安装包。"]
    lines += ["", f"[查看 GitHub Release]({RELEASES}/tag/{release['tag_name']})", ""]
    return "\n".join(lines).encode()


def record(path, sha, raw, release, key):
    files, _, parts, digest = release_info(release, *key)
    md = raw.decode("utf-8-sig").replace("\r\n", "\n")
    section = "下载场景包" if key[0] == "scenarios" else "下载安装包"
    head, marker, links = md.rpartition(f"\n## {section}\n")
    notes = head.partition("\n## 更新说明\n")[2].strip()
    urls = LINK.findall(links.split("\n## ")[0])
    if not marker or not urls or len(set(urls)) != len(urls):
        raise ValueError("版本说明缺少有效下载链接。")
    approved = {unquote(f["browser_download_url"]): f["name"] for f in files}
    base = SOP_ORIGIN if release["tag_name"] == "v2.0.5" else RELEASES + "/download/" + release["tag_name"] + "/"
    if (any(not url.startswith(base) or re.search(r"[?#\s]", url) or unquote(url) not in approved for url in urls)
            or len(urls) != len(approved) or {unquote(url) for url in urls} != approved.keys()
            or (release["tag_name"] == "v2.0.5" and set(urls) != approved.keys())):
        raise ValueError("版本目录的链接与正式附件不匹配。")
    downloads = sorted([{"name": approved[unquote(u)], "url": u} for u in urls], key=lambda d: d["name"])
    checksum = re.search(r"^## 完整(?:安装包|场景包) SHA-256\s+`?([a-f0-9]{64})`?\s*$", links, re.I | re.M)
    if (checksum and checksum[1].lower() != digest) or (parts and not checksum):
        raise ValueError("版本目录的校验值缺失或与正式版不符。")
    item = dict(path=path, tag=release["tag_name"], published=release["published_at"],
                notes=html.unescape(notes), downloads=downloads, sha=sha)
    if parts:
        item["parts"] = parts
    if digest:
        item["sha256"] = digest
    return item


def api(path, data=None):
    args = ["gh", "api", "--hostname", "github.com", f"repos/{REPO}/{path}"]
    if data is not None:
        args += ["--method", "PUT", "--input", "-"]
    result = subprocess.run(args, input=json.dumps(data).encode() if data else b"",
                            capture_output=True, timeout=45)
    if result.returncode:
        if data and re.search(rb"HTTP (409|422)", result.stderr):
            raise FileExistsError("并发写入，重新读取最新目录。")
        raise RuntimeError("GitHub 请求失败，请检查工作流的仓库读写权限。")
    return json.loads(result.stdout)


def releases():
    page = 1
    result = {}
    while True:
        rows = api(f"releases?per_page=100&page={page}")
        for r in rows:
            if r.get("published_at") and not r["draft"] and not r["prerelease"]:
                result[r["tag_name"]] = r
        if len(rows) < 100:
            return result
        page += 1


def commit(path, content, sha=None):
    data = {"message": f"Update {path}", "content": base64.b64encode(content).decode()}
    if sha:
        data["sha"] = sha  # Only the derived index may be updated.
    api(f"contents/{path}", data)


def blob_id(data):
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


def directory(path, key, raw, sha, active):
    product, target, version = key
    if product == "sop" and version == "2.0.5" and SOP_ORIGIN.encode() in raw:
        release = official_sop(target)
    elif product == "scenarios":
        tag = f"scenarios-{target}-v{version}"
        if version == "1.0.0" and (RELEASES + "/download/scenarios-v1/").encode() in raw:
            tag = "scenarios-v1"
        release = active.get(tag)
    else:
        prefix = "" if product == "platform" else product + "-"
        release = active.get(f"{prefix}v{version}-{target}")
    if release:
        return record(path, sha, raw, release, key)


def sync():
    ref = quote(os.environ["DEFAULT_BRANCH"], safe="")
    tree = api(f"git/trees/{ref}?recursive=1")
    if tree["truncated"]:
        raise RuntimeError("目录列表不完整，取消写入。")
    files = {f["path"]: f for f in tree["tree"] if f["path"].startswith("versions/")}
    active = releases()
    requested = os.getenv("RELEASE_TAG", "")
    if os.getenv("GITHUB_EVENT_NAME") == "workflow_dispatch" and requested:
        if requested not in active or not entries(requested):
            raise ValueError("请填写本仓库的正式 Release 标签，留空可只更新索引。")
    items, errors = [], []
    new = {}
    if requested in active:
        for key in entries(requested):
            product, target, version = key
            path = f"versions/{product}/{target}/v{version}/README.md"
            if path not in files:
                data = document(active[requested], *key)
                record(path, blob_id(data), data, active[requested], key)
                commit(path, data)
                new[path] = data

    for path in sorted(files.keys() | new.keys()):
        match = re.fullmatch(r"versions/(platform|inspect|sop|scenarios)/"
                             r"(windows-x64|macos-arm64|classification|ocr)/v([0-9]+(?:\.[0-9]+){1,3})/README\.md", path)
        if (not match or (match[1] == "scenarios") != (match[2] in SCENES)
                or (match[1] == "platform" and match[3].count(".") != 3)):
            continue
        try:
            if path in new:
                raw = new[path]
                sha = blob_id(raw)
            else:
                file = files[path]
                if file["mode"] != "100644" or file.get("size", 0) > 512000:
                    raise ValueError("版本说明应为小于 500 KiB 的普通文件。")
                sha = file["sha"]
                raw = base64.b64decode(api(f"git/blobs/{sha}")["content"])
            item = directory(path, match.groups(), raw, sha, active)
            if item:
                items.append(item)
        except ValueError as error:
            print("Invalid:", path, error)
            errors.append(path)
    output = (json.dumps({"versions": items}, ensure_ascii=False, indent=2) + "\n").encode()
    if INDEX in files and files[INDEX]["mode"] != "100644":
        raise ValueError("版本索引须为普通文件。")
    current = files.get(INDEX, {}).get("sha")
    if current != blob_id(output):
        commit(INDEX, output, current)
    if errors:
        raise RuntimeError("部分版本未通过校验，请检查上述路径。")


if __name__ == "__main__":
    if os.environ["GITHUB_REPOSITORY"] != REPO:
        raise SystemExit("此流程仅适用于指定仓库。")
    for attempt in range(4):
        try:
            sync()
            break
        except FileExistsError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
