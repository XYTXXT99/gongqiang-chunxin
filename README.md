# 宫墙春信

[**进入《宫墙春信》试玩**](https://xytxxt99.github.io/gongqiang-chunxin/?v=300)

架空宫廷养成游戏 · 0.3.0。现在可以创建人物，参加新帝的首次殿选。行礼、献艺、应答后等候宣旨，可翻看同届名册。入选后封位入住，落选可保留人物再试。日常宫廷生活尚未开放。

- 主控和秀女共用家世、加点、特质与评选规则。每人最多六项常规特质，出身与隐性特质计入，孕期、产后等状态另计。
- 每局随机抽取皇帝、太后和同届秀女，立绘与性情分别抽取。每一步会自动存档，重读同一场殿选会保留当时的人物和运气。

- [手机画幅预览](https://xytxxt99.github.io/gongqiang-chunxin/game/screen.html?v=300) 支持在电脑上切换横竖屏。iPhone 上可在 Safari 中点分享，选择「添加到主屏幕」。从主屏幕启动时优先横屏，可切换为跟随设备旋转。
- 打开和回到前台时联网检查更新，也可以在「设置」中手动检查。编辑中不会自动刷新。
- 家世随机生成。一至三品 24–26 点，四至七品 26–28 点，八九品 30 点，民女、富商之女、异国贡女 32 点。每项可选特质 2 点，点数允许保留。
- 「继续上回」恢复最近的自动进度。另有 8 页手动存档，每页 20 位。存档和自选小像保存在本机，换设备、切换入口或清理网站数据前可从设置导出备份。
- 玉兰朱砂、青瓷听雨、玄夜鎏金三套界面均可选择。

本地预览可从项目根目录执行 `python -m http.server 8080` 后打开 http://localhost:8080/ 。字体子集授权见 [OFL](game/OFL.txt)。

## [主控十绘](assets/portraits/player/)

<p align="center">
<img src="assets/portraits/player/P01.png" width="23%" alt="P01 海棠照水">
<img src="assets/portraits/player/P02.png" width="23%" alt="P02 金铃逐风">
<img src="assets/portraits/player/P04.png" width="23%" alt="P04 霁月流光">
<img src="assets/portraits/player/P06.png" width="23%" alt="P06 丹阙惊鸿">
</p>

主控独享 P01 至 P10 十幅透明立绘。在[主控画册](assets/portraits/player/)中点开单张，可查看 1024 × 1536 原图。画题只用于辨认，不限定姓名、性格或出身。

## 宫中人物

其余 230 张透明立绘分为六组。妃嫔与主控使用不同的图集，外貌与性格分别分配。

| 身份 | 张数 | 预期用途 |
| :--- | ---: | :--- |
| [妃嫔](assets/portraits/consorts/) | 100 | 选秀、同宫往来和日常相遇 |
| [皇帝](assets/portraits/emperors/) | 20 | 开局选择帝王外貌，用于殿选、召见与日常对话 |
| [太后](assets/portraits/dowagers/) | 20 | 开局选择太后外貌，用于请安、家宴与宫中裁决 |
| [侍卫](assets/portraits/guards/) | 30 | 守门、巡夜、护送与通报 |
| [太监](assets/portraits/eunuchs/) | 30 | 传旨、领路、值房差事与消息往来 |
| [宫女](assets/portraits/maids/) | 30 | 贴身服侍、传话、打听和宫中偶遇 |

## 宫苑与地图

[50 处宫苑](assets/scenes/)覆盖寝居、宫门、殿选、朝会、宴饮、皇嗣起居、内廷差事与园林。每处按春夏秋冬各绘白天与夜晚，共 400 张场景图。

三张全景地图也各有八个时段版本，共 24 张。

[中轴宫城](assets/maps/M01/)　[江南水宫](assets/maps/M02/)　[西山离宫](assets/maps/M03/)

| 听雨轩 · 春昼 | 照水苑 · 夏夜 |
| :---: | :---: |
| ![听雨轩](assets/scenes/S01/spring-day.png) | ![照水苑](assets/scenes/S03/summer-night.png) |

## 界面与按钮

- [玉兰朱砂](assets/ui/01_玉兰朱砂/00_总览.svg)　朱砂红与暖象牙白，玉兰花枝收在两端。
- [青瓷听雨](assets/ui/02_青瓷听雨/00_总览.svg)　釉青与月白，用水纹和荷叶点缀。
- [玄夜鎏金](assets/ui/03_玄夜鎏金/00_总览.svg)　深蓝底配金色细线，月影和枝叶勾出轮廓。

[查看按钮四种状态与横竖屏组件](assets/ui/)

## 文件索引

[完整素材清单](assets/index.csv)列出每张画稿和界面组件的编号、像素尺寸或矢量画布大小，以及对应路径。场景为 16∶9 横图，同一地点各时段的局部陈设可能有差异。
