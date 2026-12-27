<div align="center">
  <img src="https://github.com/user-attachments/assets/4970de02-900b-4bdb-ab97-79a6f3951460" width="76" height="76" alt="猫猫光标标志">
  <h1>猫猫光标</h1>
  <p>给 Halo 博客添一只会追鼠标、推毛线球，玩累了还会趴下睡觉的小宠物。</p>
  <p>
    <a href="https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/tag/v1.3.1"><img alt="插件版本 1.3.1" src="https://github.com/user-attachments/assets/3571078d-e2b7-485a-9123-34af93671b52"></a>
    <a href="./src/main/resources/plugin.yaml"><img alt="Halo 2.27.0 及以上" src="https://github.com/user-attachments/assets/d8dc7f93-27f0-4e70-91b5-6a5c477aafdf"></a>
    <a href="./build.gradle"><img alt="Java 21" src="https://github.com/user-attachments/assets/2f3afecf-7ccd-493a-aa6e-bfeafca4e409"></a>
    <a href="./LICENSE"><img alt="MIT 许可" src="https://github.com/user-attachments/assets/cf89c1ef-6bb2-426e-bc3c-2126e8fb32c4"></a>
  </p>
  <p>
    <strong><a href="https://isaca.cc/">演示站 isaca.cc</a></strong> ·
    <a href="https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/cat-cursor-preview.html">下载互动预览</a> ·
    <a href="https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/plugin-cat-cursor-1.3.1.jar">下载 v1.3.1 安装包</a> ·
    <a href="#安装与升级">安装与升级</a> ·
    <a href="#访客互动">访客互动</a> ·
    <a href="#后台设置">后台设置</a> ·
    <a href="#常见问题">常见问题</a> ·
    <a href="https://github.com/JoyXiyangyang/plugin-cat-cursor/issues">问题反馈</a>
  </p>
</div>

你可以让一只黑猫守着首页，也可以从 **12 款猫咪和 6 款其他宠物** 中随机选一只陪访客读文章。

**v1.3.1 修复了宠物转身、跑动和抬爪时出现的杂线。** 这次保留了黑猫原来的样子，为其余 17 款宠物调整了明暗和花纹遮挡，也修复了灰兔切换动作时耳尖抖动的问题。

**[下载离线预览](https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/cat-cursor-preview.html)**，用桌面浏览器打开 HTML 就能玩，无需安装 Halo。选择「随机全部宠物」，刷新页面或点击「换一只」。把鼠标停在示例文字上，宠物会走到段落旁边坐下。快速移到空白处点击，它会跑过来再挥爪。

![离线预览实录，橘猫追着鼠标跑，伸爪推起毛线球，随后翻滚](https://github.com/user-attachments/assets/7acb2d22-5465-47dd-93f7-c20f639cdbfc)

<details>
<summary>查看深色背景下的赤狐和 18 款宠物的正面、侧面造型</summary>

#### 深色背景与其他宠物

![深色预览中选中的赤狐，下方可切换棕色小狗、巴哥犬、腊肠犬、金丝熊和灰兔](https://github.com/user-attachments/assets/daeb52bf-b3d1-4e70-9973-e01896698b7e)

#### 全部宠物

![12 款猫咪和 6 款其他宠物的正面站姿与侧面走姿](https://github.com/user-attachments/assets/d147b4de-98c3-4d6b-9d16-1c1b14924349)

</details>

## 功能一览

| 功能 | 可以做什么 |
| --- | --- |
| 宠物与随机 | 固定一只宠物，或从猫咪、其他宠物、全部宠物中随机选择。可按页切换或在同一标签页保持不变 |
| 鼠标互动 | 追逐、挥爪、推毛线球、翻滚、摇尾或转圈。停下后会坐下、趴下、睡觉 |
| 阅读避让 | 悬停正文或拖选文字时，宠物会让到旁边等候。全部 18 款宠物都支持，可在后台关闭 |
| 外观 | 调整宠物大小，保留原生指针或改用红点。悬停链接、输入和选字时保留网页原有操作 |
| 显示范围 | 全部前台页面、仅首页或指定路径。触屏设备可单独开启 |
| 暂停与性能 | 访客可用左下角的爪印暂停和恢复。支持减少动态效果、设置帧率上限，标签页隐藏时暂停绘制 |

## 安装与升级

适用于 **Halo 2.27.0 及以上的 2.x 版本**。使用 Halo 标准主题页面时，只需安装一个 JAR，无需修改主题或部署额外服务。各环境的实测结果见 [v1.3.1 验收记录](./docs/verification-1.3.1.md)。

### 选择下载文件

| [v1.3.1 发布文件](https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/tag/v1.3.1) | 用途 |
| --- | --- |
| [plugin-cat-cursor-1.3.1.jar](https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/plugin-cat-cursor-1.3.1.jar) | 安装或升级时，将这个文件上传到 Halo 控制台 |
| [cat-cursor-preview.html](https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/cat-cursor-preview.html) | 独立预览，下载后用浏览器打开。切换宠物、随机范围、尺寸、指针、背景和阅读避让只影响预览 |
| [plugin-cat-cursor-1.3.1.zip](https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/plugin-cat-cursor-1.3.1.zip) | 完整包，包含插件、离线预览、源码、许可和文档。解压后在 `build/libs/` 找到 JAR |
| [SHA256SUMS](https://github.com/JoyXiyangyang/plugin-cat-cursor/releases/download/v1.3.1/SHA256SUMS) | 核对上面三个文件的 SHA-256 值 |

<details>
<summary>如何验证安装包</summary>

将 JAR 和 `SHA256SUMS` 放到同一目录，打开终端。Windows PowerShell 可执行下面的命令，将输出与清单中 JAR 对应的一行比较。

```powershell
Get-FileHash .\plugin-cat-cursor-1.3.1.jar -Algorithm SHA256
Get-Content .\SHA256SUMS
```

Linux 可执行 `sha256sum -c --ignore-missing SHA256SUMS`，macOS 可执行 `shasum -a 256 plugin-cat-cursor-1.3.1.jar` 后比对清单。校验值不同请重新下载。

</details>

### 首次安装

1. 打开 **Halo 控制台 → 系统 → 插件 → 安装 → 本地上传**，选择下载的 JAR。GitHub 自动生成的 Source code 压缩包只含源码。
2. 启用「猫猫光标」，在桌面浏览器中打开博客首页并移动鼠标。默认会看到一只中号黑猫，鼠标保留原生指针。
3. 想换成赤狐，打开插件详情页的 **宠物外观 → 选择宠物 → 其他宠物 · 赤狐**，保存后刷新博客页面。

### 从旧版升级

在已安装插件的升级入口上传新版 JAR。**从 v1.3.0 升级时，宠物、随机范围和切换时机都沿用原有设置。** 升级后请刷新前台页面。

从 v1.2.0 升级时，已选的宠物或随机范围会保留。随机模式默认改为每次刷新或进入新页面时切换。要沿用旧规则，请在 **宠物外观 → 随机切换时机** 选择「同一标签页保持不变」并保存。若仍看到旧选项，等插件启动完成后刷新控制台。

从 1.0.0 升级时，固定猫咪和「随机猫咪」的选择会保留。希望其他宠物也参与抽选时，请切换到「随机全部宠物」。

要关闭动画，可在插件页停用并刷新前台。卸载时按需保留或删除配置。站点使用整页缓存或 CDN 时，升级和停用后请同步刷新缓存。

## 访客互动

| 试试这样操作 | 宠物的反应 |
| --- | --- |
| 移动鼠标，然后停一会儿 | 跟着走或跑，停下来会坐下、趴下、入睡。再移动就会醒来 |
| 在正文上停留或拖选文字 | 宠物走到旁边坐下。松开鼠标后，只要选区还在，它就继续等候。清空选区并离开文字后恢复跟随 |
| 单击左键、右键或中键 | 分别挥左爪、右爪或双爪。浏览器的右键菜单、中键开页仍可用 |
| 在空白处按住左键，拖动超过 5 像素 | 伸爪推毛线球。松手后球会滚动并淡出 |
| 松开所有按键，缓慢左右晃动鼠标 | 不同宠物会转圈、摇尾或做出其他反应 |
| 松开所有按键，快速左右来回晃动鼠标 | 宠物会眩晕、摔倒，过一会儿再站起来 |
| 滚动鼠标滚轮 | 宠物翻滚，页面继续正常滚动 |
| 点击左下角爪印，或用键盘聚焦后按回车 | 暂停或恢复动画，在当前标签页记住选择 |

> [!TIP]
> **推球和眩晕要分开试。** 只按住左键不动，毛线球不会出现。拖着毛线球画圈也不会触发眩晕。先松开左键，再快速左右晃动鼠标。

## 后台设置

在 **系统 → 插件 → 猫猫光标** 打开对应选项卡。修改后保存，刷新前台查看效果。

### 宠物外观

| 分组 | 可选造型 |
| --- | --- |
| 猫咪（12 款） | 黑猫、橘猫、白猫、狸花、奶牛、三花、英短蓝猫、美短银虎斑、暹罗猫、布偶猫、缅因猫、孟加拉豹猫 |
| 其他宠物（6 款） | 棕色小狗、巴哥犬、腊肠犬、金丝熊、灰兔、赤狐 |

选择「随机猫咪」「随机其他宠物」或「随机全部宠物」后，后台会显示 **随机切换时机**。固定造型始终使用指定宠物。

| 切换时机 | 访客看到的效果 |
| --- | --- |
| 每次刷新或进入新页面时切换（默认） | 刷新、翻页、前进或后退都会重新抽取。同一标签页内排除该范围的上一只，其余宠物等概率入选。页内目录跳转、滚动和暂停恢复不换宠物 |
| 同一标签页保持不变 | 沿用 v1.2.0 的规则。每个随机范围在当前标签页首次抽取后保持不变 |

**宠物大小** 可选小号 70%、中号 100%、大号 130%，也可以自定义为 60% 至 160%。**鼠标指针** 默认保留原样，选择「红点」可以让宠物追着红点跑。

### 互动与性能

| 设置项 | 默认值 | 调整方式 |
| --- | --- | --- |
| 阅读时避让文字 | 开启 | 鼠标在文字上停留约 0.16 秒后让开，直接拖选也能触发。关闭后，悬停时照常跟随，选字时暂时隐藏 |
| 拖动时推毛线球 | 开启 | 希望只保留跟随、挥爪等动作时可关闭 |
| 入睡等待时间（秒） | 0 | 0 沿用原版节奏。填 1 至 300，宠物坐下并等待相应时间后开始趴下 |
| 活动帧率上限 | 60 FPS | 可选 30、60、120 FPS。实际帧率受设备和屏幕限制，入睡后降至约 10 FPS |

### 显示范围

默认在全部前台页面显示，排除控制台、用户中心和登录等系统页面。只想在首页出现时，选择「仅首页」。想在首页、关于页和归档栏目显示时，选择「指定路径」，在「页面路径」中每行写一条。

```text
/
/about
/archives/*
```

使用以 `/` 开头的站内路径，省略域名和查询参数。`/about` 匹配 `/about/` 和 `/about?from=home`，不包含下级页面。`/archives/*` 同时包含 `/archives` 及其下级页面。指定路径留空时，所有页面都不显示。

- **触屏设备上显示** 默认关闭。启用后，轻点页面空白处即可唤出宠物。滑动滚屏与双指缩放保留原有操作。
- **允许访客暂停与恢复** 默认开启。关闭后隐藏爪印，开启系统「减少动态效果」的访客不会看到动画。

### 浏览偏好与隐私

动画在浏览器本地运行，插件不收集或上传鼠标轨迹。阅读避让只使用文字和选区在页面中的位置，无需保存选中的内容。宠物优先停在段落两侧，空间不足时会尝试上方或下方。大段选区占满屏幕时，它会退到边缘并降低不透明度。阅读避让适用于鼠标，触屏选字仍会暂时隐藏宠物。

编辑表单或打开受支持的灯箱时，宠物会暂时隐藏。系统开启「减少动态效果」时，动画默认暂停。

插件通过当前站点的 `sessionStorage` 分别记录三个随机范围的上一次抽取结果和访客的暂停偏好。独立标签页之间可能抽到相同的宠物。禁用站点存储后仍会随机抽取，但刷新时可能重复，暂停偏好也可能丢失。

## 常见问题

| 现象 | 建议检查 |
| --- | --- |
| 启用后看不到宠物 | 在博客前台移动鼠标，检查生效路径、触屏开关和系统减少动效设置。若左下角爪印有斜线，点击恢复 |
| 预览里是橘猫，博客里是黑猫 | 离线预览默认展示大号橘猫，插件默认是中号黑猫。请在 Halo 后台保存正式配置 |
| 刷新后随机宠物没变 | 确认插件为 v1.3.0 或更高版本，在「宠物外观」选择随机范围和「每次刷新或进入新页面时切换」。检查浏览器是否允许站点存储，升级后刷新页面缓存 |
| 拖不出毛线球 | 检查后台开关，从页面空白处开始拖动，避开链接、按钮、输入框、图片拖放和文字选区 |
| 主题页面没有加载脚本 | 检查主题是否使用 Halo 的标准 Head 扩展点，以及 `/plugins/plugin-cat-cursor/assets/cat-cursor.js` 是否可访问。独立静态页面需要单独适配 |
| 红点变成十字或切换文章后效果异常 | 检查内容安全策略、浏览器扩展、页面缓存和主题局部导航。部分主题的灯箱或左下角悬浮按钮需要单独验证 |

## 开发与测试

### 从源码构建

准备 JDK 21，将 `JAVA_HOME` 指向该 JDK。项目包含 Gradle Wrapper 9.4.0。首次构建会下载依赖，构建 JAR 无需 Node.js。

```bash
git clone --branch v1.3.1 https://github.com/JoyXiyangyang/plugin-cat-cursor.git
cd plugin-cat-cursor
./gradlew build
```

Windows PowerShell 将最后一行换成 `.\gradlew.bat build`。生成的插件位于 `build/libs/plugin-cat-cursor-1.3.1.jar`。

### 运行互动测试

先完成 Gradle 构建，再准备 Node.js 22 或 24 和 Chromium 系浏览器。以下以 Windows 上的 Chrome 为例，按实际安装位置修改路径。

```powershell
npm ci
$env:CHROMIUM_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm test
```

macOS 和 Linux 使用 `export CHROMIUM_PATH="/实际路径/浏览器可执行文件"` 设置路径。测试会用无头浏览器验证 18 款宠物、3 种随机范围、14 个动作状态、触屏与暂停偏好，生成 [外观对照图](./docs/pets.png) 和 `build/distributions/cat-cursor-preview.html`。

| 目录 | 内容 |
| --- | --- |
| [src/main/java](./src/main/java/local/halo/catcursor/) | 读取并校验设置，匹配页面路径，通过 Halo 主题扩展点加载脚本 |
| [src/main/resources](./src/main/resources/) | 插件声明、图标、[后台设置](./src/main/resources/extensions/settings.yaml)和静态资源路由 |
| [src/main/frontend](./src/main/frontend/) | 宠物造型与绘制、指针事件、毛线球、动画调度和访客偏好 |
| [src/test/java](./src/test/java/) 与 [tests](./tests/) | Java 设置测试和浏览器互动测试 |
| [docs](./docs/) | 预览模板、外观图和[验收记录](./docs/verification-1.3.1.md) |

## 反馈与贡献

欢迎通过 [GitHub Issues](https://github.com/JoyXiyangyang/plugin-cat-cursor/issues) 报告问题或建议新造型，也欢迎提交 Pull Request。反馈时请附上 Halo、插件、主题和浏览器版本，说明使用鼠标还是触屏、在哪个页面做了什么操作，以及预期和实际效果。截图或录屏请遮挡后台账号和其他私人信息。

## 致谢与许可

感谢 [Halo](https://github.com/halo-dev/halo) 和 [SpaceX-Vision/CatCursor](https://github.com/SpaceX-Vision/CatCursor/tree/d3b79dc2b3485dbce6aaf77b1a346c26fc9a3f5e)。插件沿用 CatCursor 的动画和毛线球引擎，将桌面交互适配到网页，扩展猫咪造型并加入赤狐。详见[上游代码与改动说明](./vendor/catcursor/NOTICE.md)。

本插件采用 [MIT 许可](./LICENSE)。源码、JAR 和离线预览均保留 [CatCursor 的 MIT 许可](./vendor/catcursor/LICENSE)和改动说明。
