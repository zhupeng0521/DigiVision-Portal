# DigiVision 平台端 v1.2.3.1013

Windows x64 · 正式版 · 2521.7 MiB

## 更新说明

### DigiVision 版本更新说明
本次更新重点优化客户端启动速度、智能辅助标注及 Windows 安装体验。

**功能优化**
- 内置 MobileSAM 模型，支持离线智能辅助标注，无需额外下载。
- 优化 ONNX 辅助模型导入，内置独立推理环境，无需手动安装 Python。
- 优化鼎捷云登录流程，离线服务后台启动，减少登录等待时间。
- 优化 NVIDIA GPU 识别及 CUDA 环境检测。
- 优化深色主题视觉效果，提升长时间使用的舒适度。
- 安装向导支持拖动窗口位置。

**问题修复**
- 修复部分电脑导入 ONNX 模型时推理进程异常退出的问题。
- 修复 SAM 辅助标注服务无法正常启动的问题。
- 改善训练引擎启动较慢导致环境检测超时的问题。

**其他改进**
- 完善运行日志及登录性能诊断，方便快速定位异常问题。
- 提升客户端在不同硬件环境下的兼容性与稳定性。

## 下载安装包

- [分卷 1 · DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe.001](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1013-windows-x64/DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe.001)
- [分卷 2 · DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe.002](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1013-windows-x64/DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe.002)

下载全部分卷，保留原文件名，放进同一个空文件夹。在资源管理器地址栏输入 `cmd` 并按回车，执行以下命令合并安装包并计算校验值。

```bat
copy /b /-y "DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe.001"+"DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe.002" "DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe" && certutil -hashfile "DigiVision-Platform-1.2.3.1013-windows-x64-setup.exe" SHA256
```

## 完整安装包 SHA-256

`f838114204bdbc3ab091a5b1570ae8738fe5c37612df5b74d56ca4f3a645af22`

校验值一致后再打开安装包。

[查看 GitHub Release](https://github.com/zhupeng0521/DigiVision-Portal/releases/tag/v1.2.3.1013-windows-x64)
