# DigiVision 平台端 v1.2.3.1015

Windows x64 · 正式版 · 2519.4 MiB

## 更新说明

### Windows x64 更新说明

- 新电脑安装后可直接输入鼎捷云账号和密码，无需手动配置 App Token。账号和业务权限仍由后台管理，也可使用本机离线登录。
- 修复 Windows 桌面端点击项目导航或返回按钮无响应的问题。
- 修复场景包导入后，评测记录与对应训练任务版本关联不正确的问题。
- 统一启动窗口与设备动画的深色外观。

安装包采用分卷下载。手动安装时请下载全部分卷，按本页 README.md 的说明合并并校验后运行。

## 下载安装包

- [分卷 1 · DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.001](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1015-windows-x64/DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.001)
- [分卷 2 · DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.002](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1015-windows-x64/DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.002)
- [分卷 3 · DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.003](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1015-windows-x64/DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.003)
- [分卷 4 · DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.004](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1015-windows-x64/DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.004)
- [分卷 5 · DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.005](https://github.com/zhupeng0521/DigiVision-Portal/releases/download/v1.2.3.1015-windows-x64/DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.005)

下载全部分卷，保留原文件名，放进同一个空文件夹。在资源管理器地址栏输入 `cmd` 并按回车，执行以下命令合并安装包并计算校验值。

```bat
copy /b /-y "DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.001"+"DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.002"+"DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.003"+"DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.004"+"DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe.005" "DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe" && certutil -hashfile "DigiVision-Platform-1.2.3.1015-windows-x64-setup.exe" SHA256
```

## 完整安装包 SHA-256

`a2ea8a5e74d44bbfa567488615597534c44c0f0cc2db7080761f99c07ad4c46d`

校验值一致后再打开安装包。

[查看 GitHub Release](https://github.com/zhupeng0521/DigiVision-Portal/releases/tag/v1.2.3.1015-windows-x64)
