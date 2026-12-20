# DigiVision 版本目录

在 [官网资源中心](https://zhupeng0521.github.io/DigiVision-Portal/#packs) 获取适用版本，或按下表查阅各版本的更新说明、下载链接与校验值。

| 产品 | Windows x64 | macOS Apple 芯片 |
| --- | --- | --- |
| [平台端](platform/) | [Windows 版本](platform/windows-x64/) | [Mac 版本](platform/macos-arm64/) |
| [视觉检测应用](inspect/) | [Windows 版本](inspect/windows-x64/) | [Mac 版本](inspect/macos-arm64/) |
| [智能工位应用](sop/) | [Windows 版本](sop/windows-x64/) | [Mac 版本](sop/macos-arm64/) |

[紧固件端面分类](scenarios/classification/) 和 [多目标检测与字符识别（OCR）](scenarios/ocr/) 两个场景包可用于上述任一系统的平台端。

## 发布步骤

**通过打包工作台发布平台端** 选取已验收的正式版，填写版本说明并确认公开发布。工作台会上传安装包、同步对应版本的 README。Windows 需先勾选「公开分发」重新构建。

**手动上传** 适用于三款产品和两种场景包。仅上传已确认可以公开的文件，检查配置、样本和说明中是否含有内部信息。

1. 在本仓库[新建 Release](https://github.com/zhupeng0521/DigiVision-Portal/releases/new)，按下表创建标签。每个系统使用单独的标签。表中的版本号仅作示例。
2. 填写本版改进、修复和升级注意事项。将文件拖到附件区，等待所有附件上传完成。点击「Publish release」发布正式版。
3. 在 [版本目录同步记录](https://github.com/zhupeng0521/DigiVision-Portal/actions/workflows/release-directory.yml) 查看结果。网页和目录使用同一份版本说明。草稿和预发布版本不会进入目录。

| 内容 | 标签示例 | 附件 |
| --- | --- | --- |
| 平台端 · Windows | `v1.2.3.1009-windows-x64` | `DigiVision-Platform-1.2.3.1009-windows-x64-setup.exe` |
| 平台端 · Mac | `v1.2.3.1009-macos-arm64` | `DigiVision-Platform-1.2.3.1009-macos-arm64.dmg` |
| 视觉检测应用 | `inspect-v1.2.3-windows-x64` | Windows 上传 EXE 或 MSI，Mac 上传 DMG 或 PKG |
| 智能工位应用 | `sop-v1.2.3-macos-arm64` | 同上，可保留原文件名 |
| 紧固件端面分类 | `scenarios-classification-v1.2.3` | `DigiVision-classification.zip` |
| 多目标检测与字符识别 | `scenarios-ocr-v1.2.3` | `DigiVision-ocr.zip` |

平台端使用四段数字版本号，应用和场景包使用两至四段数字。两款应用的标签末尾按系统选用 `-windows-x64` 或 `-macos-arm64`。

## Windows 大包

[GitHub 每个 Release 附件须小于 2 GiB](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases#storage-and-bandwidth-quotas)。平台端 Windows 安装包达到上限时，工作台会按每卷最多 1900 MiB 自动分卷。

手动发布时，先计算原始 EXE 的 SHA-256，再按原始字节顺序切分文件，保留完整文件名并依次加上 `.001`、`.002` 等三位编号。上传全部分卷，在 Release 说明末尾另起两行，填入实际卷数和完整文件的 64 位十六进制校验值。

```text
Parts: 2
SHA-256: <原始 EXE 的 SHA-256>
```

## 维护已有版本

发布文件由 [GitHub Releases](https://github.com/zhupeng0521/DigiVision-Portal/releases) 保存。每个版本目录中的 README 记录下载地址和说明。已有 README 会保留。修改更新说明时，请编辑对应版本的 README，保留标题、下载链接及校验信息。保存后工作流将刷新 [官网版本索引](index.json)。

目录缺失时，可在「Actions → 同步版本目录 → Run workflow」输入该版本的标签重新同步。索引由工作流生成，无需手工修改。
