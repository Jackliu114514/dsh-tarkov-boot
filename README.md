# dsh-tarkov-boot

> DeepSeek Harness 的塔科夫开机画面插件。

## 安装

```sh
dsh plugin add OWNER/dsh-tarkov-boot
```

装完**重启 DSH**，下次加载页面时播放。

把 DSH 的启动画面换成《逃离塔科夫》切换 PvP / PvE 时的那一屏：近黑底、正中一枚发光的标志、外圈一层跟着亮度呼吸的青色光晕，左下角一行版本号。

- 无第三方依赖，无外链资源：标志是内联 SVG，字标图随包分发
- 通过 `webserver/index-inject` 注入，在 React 挂载之前就画出来，盖住启动白闪
- 应用就绪后自动淡出，也支持按键 / 点击跳过；CSS 自带兜底，脚本被拦截也不会卡住界面
- 呼吸用纯 `opacity` 合成，不触发逐帧模糊重算

完整说明（时间参数、配置项、限制）见 [docs/DETAIL.md](docs/DETAIL.md)。
