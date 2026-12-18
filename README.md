**`简体中文`** | [English](README-en.md)

<img src="https://raw.githubusercontent.com/Numbersf/MakeFontsGreatAgain/main/banner.png" alt="MFGA" width="100%"/>

# MFGA

**Make Fonts Great Again !**

[![Channel](https://img.shields.io/badge/Follow-Telegram-blue.svg?logo=telegram)](https://t.me/AndroidCoreLayer)
[![Coolapk](https://img.shields.io/badge/Follow-Coolapk-3DDC84?style=flat-square&logo=android&logoColor=white)](http://www.coolapk.com/u/28259173)

---

> [!TIP]
> 本模块通过联合多个字体([字体来源与许可](https://github.com/Numbersf/MakeFontsGreatAgain/blob/main/LICENSES.md))，实现对 `Unicode Latest` 已定义字符的完整字形覆盖，包括私用区和补充私用分区。
> `Reserved` 符号以及私用区未定义符号，由 `ZUno-Number.ttf` 显示其编码信息。
>
> 普通用户只需要看 [快速开始](#quickstart)。
> 想了解更多核心功能逻辑则可以看 [核心机制](#core)。
> 想了解更多自定义规则则可以看 [自定义](#customize)。

<a id="features"></a>

## ✨ 功能特性

<table>
<tr>
<td width="50%" align="left" valign="top">
<a href="#coverage"><b>🔤 全字形覆盖</b></a><br>
<sub>Unicode 最新版全覆盖，也包含部分有一定影响力的(补充)私用区符号</sub>
</td>
<td width="50%" align="left" valign="top">
<a href="#gms"><b>🌐 屏蔽 GMS 字体</b></a><br>
<sub>action.sh / WebUI 一键执行，安全覆盖大部分 GAPPS</sub>
</td>
</tr>
<tr>
<td align="left" valign="top">
<a href="#range"><b>✂️ 屏蔽字体区间</b></a><br>
<sub>指定 ttf / otf 的 Unicode 区间，区间外继续生效</sub>
</td>
<td align="left" valign="top">
<a href="#color"><b>🎨 修改符号颜色</b></a><br>
<sub>WebUI 直接给主字体上色(COLRv0)</sub>
</td>
</tr>
<tr>
<td align="left" valign="top">
<a href="#xml"><b>🧩 自动获取字体配置</b></a><br>
<sub>自动搜索 *font*.xml，支持黑白名单与撤销</sub>
</td>
<td align="left" valign="top">
<a href="#workbench"><b>☰ 字体工作台</b></a><br>
<sub>100–900 无极调节，全局实时调整系统字体粗细</sub>
</td>
</tr>
<tr>
<td align="left" valign="top">
<a href="#xposed"><b>🪝 Xposed 兜底</b></a><br>
<sub>覆盖部分声明字体文件在res/font的应用</sub>
</td>
<td></td>
</tr>
</table>


<a id="quickstart"></a>

## 🚀 快速开始

### 1. 理论适配

| 系统 | 最低支持版本 | 最佳适配范围 |
|:---|:---:|:---:|
| ColorOS / OxygenOS | Android 9+ | Android 13+ |
| HyperOS / MIUI | Android 11+ | Android 13+ |
| One UI / ZUI / MagicOS / OriginOS / Flyme AIOS | Android 9+ | Android 10+ |
| AOSP / 类原生系统 | Android 9+ | Android 10+ |

### 2. 安装

```text
安装本模块
→ 重启
→ 管理器中点击「操作」(action.sh)或打开 WebUI
→ 按需屏蔽 GMS 字体 / 屏蔽区间 / 上色
```

<a id="core"></a>

## 🧩 核心机制

### 1. 全字形覆盖 <a id="coverage"></a>

多个字体联合，对 `Unicode Latest` 已定义字符完整覆盖。

```text
已定义字符       → 对应字体显示字形
Reserved 符号    → ZUno-Number.ttf 显示其 Unicode 编码
私用区未启用符号 → ZUno-Number.ttf 显示其 Unicode 编码，右下角额外带一个黑色方框区分
```

### 2. 屏蔽 GMS 字体 <a id="gms"></a>

通过 `action.sh` 或 `WebUI` 执行即可，无需重启覆盖大部分 GAPPS，`WebUI`版本可解决音量键无效的情况。

注意事项：

| 项目 | 要求 |
|---|---|
| PlayIntegrityFix 模块 | [Android 15-] **会导致部分谷歌界面闪退**(也和挂载方式有一定关系) |
| 卸载模块 | [Android 14-] 请对 Play 服务和商店**单独**开启 |
| 默认卸载模块 | **禁止**开启 |
| Shamiko 白名单 | **禁止**开启 |

17.1.1 起：执行速度更快，新增恢复开关与重启重新执行，WebUI 记忆屏蔽状态。应用闪退问题彻底解决。

### 3. 屏蔽字体区间 <a id="range"></a>

指定 `ttf / otf` 的 Unicode 区间进行屏蔽，区间外的部分继续生效。用法见如下表格。

| 模式 | 输入 | 示例 | 生效 |
|---|---|---|---|
| 整个字体 | 单个字体文件名 | `BraillePatterns.ttf` | 点击屏蔽 / 恢复后重启生效 |
| 单个区间 | 文件名 + 英文逗号 + 英文括号(括号内填 Unicode 编码) | `BraillePatterns.ttf,(U+2800-U+28FF)` | 立即生效，fallback 字体需重启 |
| 多个区间 | 同上，区间之间用英文分号隔开 | `Private-UseTest.ttf,(U+F002B-U+F003B;U+F0038-U+F003F)` | 同上 |

> [!NOTE]
> 逗号、括号、分号必须是**英文**符号。禁止屏蔽主字体，被屏蔽的字体必须位于模块路径中。

### 4. 符号上色 <a id="color"></a>

WebUI 可直接修改任意符号的颜色。主字体上色需要系统支持 COLRv0，即 Android 10 及以上。
```text
U+XXXX;#RRGGBB
```
给指定 Unicode 字符的字形挂一个固定颜色。同时作用于 100.ttf~900.ttf 全部 9 个整百字重。再次输入完全相同的命令(同一个码位+同一个颜色)即可还原为默认颜色；如果码位相同但颜色不同，会直接替换成新颜色，不需要先还原。
> 这也是为什么最佳适配版本是 Android 10 而不是更低的 Android 9

### 5. 自动获取字体配置 <a id="xml"></a>

不再内置各机型 `font*.xml`，仅保留模块根目录的 `fonts.xml` 作为复制源，由 `search_dirs.sh` 搜索系统中配置文件的路径和文件名后复制。

| 功能 | 控制方式 |
|---|---|
| 黑白名单 | 模块根目录 `fonts_list.yaml` 内，`whitelist`和`blacklist` 。白名单会放行原版不属于 `font*.xml` 规则的xml，黑名单会禁用任意即使符合规则的xml |
| 撤销 | 根目录放置 `font*.xml`，并写在 `fonts_list.yaml` 的 `reverse` 下方，作为同名系统配置的新复制源 |
| 关闭某行 | 在任意 `- font*.xml` 前加 `#` |

### 6. 字体工作台 <a id="workbench"></a>

实时调整 Android 系统字体粗细，无需修改或替换字体文件。

通过 Android "Secure Settings" 接口调整全局字体粗细，提供 100–900 无极调节，并支持实时预览。

通过执行以下系统命令调整字体粗细：
```text
settings put secure font_weight_adjustment <value>
```

工作台将 UI 字重值映射为 Android 系统字体粗细调整量，其中 "400" 对应中性调整值 "0"。

Android Framework 根据调整量重新计算字体权重，而不是直接修改字体文件或替换字体字形。

适用范围与限制：

- 仅支持 Android 12 及以上版本。
- 需要具备执行 Secure Settings 修改命令的权限。
- 实际效果取决于系统 Framework、字体配置及应用自身的字体实现。
- 无法保证所有应用均能响应字重变化，部分应用可能需要重新启动才能更新。
- 不会修改原始 TTF/OTF 字体文件，也不会改变字体本身支持的字重范围。

### 7. Xposed 兜底 <a id="xposed"></a>

17.0.1 起新增 Xposed 版 MFGA，用于覆盖一些是常规字体声明路径的应用。<br>
理论上，任何能在其 res/font 目录中找到 font-family 声明文件(如 inter.xml)的 App，均可被本模块适配。<br>
由于此类 App 数量众多，如遇未适配的应用，需自行将其加入 Xposed 作用域并测试效果。

### 0. 多语言/参与翻译

自动读取系统语言(`persist.sys.locale`)，`action.sh`、`customize.sh`、`service.sh` 等输出对应语言，目前含中文、英文、日文、俄文。

> 要将 MFGA 翻译成您的语言，或完善现有的翻译，请手动提交pr。



## 🏁 重大版本历程

| 版本 | 内容 |
|---|---|
| `14.9.6` | 首次屏蔽 GMS 字体 |
| `15.5.1` | Unicode 16 全覆盖 |
| `15.8.2` | Unicode 17 全覆盖 |
| `15.9.0` | 自定义内容更加可视化 |
| `16.0.1` | 全新方案解决附加表情字体与主表情字体的部分冲突 |
| `16.1.0` | 翻译覆盖全场景 |
| `16.1.1` | 自动化获取 `*font*.xml` |
| `16.2.1` | 允许屏蔽字体区间，保留区间外的部分 |
| `17.0.0` | WebUI 主字体符号上色 |
| `17.1.1` | GMSF 屏蔽全面重构 |

<a id="customize"></a>

## 🛠️ 自定义

模块支持自行更换**主字体**，主字体负责英文、数字及基本符号。

### 更换步骤

- 准备好自己的字体文件，格式为 `.ttf`
- 文件名按模块的命名规则，直接用100-900整百数字表示字重：【示例，如 400 / 500 / 700】
- 放入模块目录，覆盖或替换原主字体
- 如需调整字体映射，修改模块根目录的 `fonts.xml` 以及 `fonts_list.yaml` 。相关说明可以看[自动获取字体配置](#xml)。
- 重启生效

### 注意事项

- 主字体里同时带有部分组合类符号和私用区符号，可能会覆盖其他附加字体的显示
- 部分系统或应用仍调用系统字体，需要在系统设置中启用 Roboto 才能覆盖(如ColorOS 便签)
- 建议以 **MFGA-SELFUSE** 版本作为基准

## 鸣谢

- [killgmsfont](https://github.com/MrCarb0n/killgmsfont)：GMSFD 的灵感。
- [Unicodia](https://github.com/Mercury13/unicodia/tree/main/Fonts)：强大的 unicode encyclopedia。
- [Plangothic_Project](https://github.com/Fitzgerald-Porthmouth-Koenigsegg/Plangothic_Project)：为中日韩统一表意文字扩展区补充字形。
- [Warcraft-Font-Merger](https://github.com/nowar-fonts/Warcraft-Font-Merger)：NotoSansPro工具链。

<a id="changelog"></a>

## 📝 更新日志

> 完整历史请见 [完整更新日志](./docs/CHANGELOG-CN.md)。此处仅保留近期版本亮点。

### 17.1.1.12-09-alpha(1717180005)

| 类别 | 内容 |
|---|---|
| 字形 | Unicode 18 彩色 Emoji 完整支持 |
| 屏蔽 GMS | 优化执行速度，新增恢复开关，新增重启重新执行 |
| 修复 | 修复屏蔽 GMS 可能出现的应用闪退(小概率仍可能触发) |
| WebUI | 屏蔽 GMS 状态开关记忆 |

### 17.0.1.08-31-alpha2(1717180003)

| 类别 | 内容 |
|---|---|
| 适配 | HyperOS 4 |
| 字体 | 同步 / 新增部分字体，调整部分私用区符号颜色 |
| 新增 | Xposed 版 MFGA，覆盖一些内置字体的应用 |
| Emoji | 初步支持部分 Unicode 18 彩色 Emoji(早期预览) |

```text
🛙🪋🪌🪍🫌🫝🫫🫹🫺
```

### 17.0.0.06-27-alpha(1717180001)

| 类别 | 内容 |
|---|---|
| 字体 | 同步 Roboto 到 3.0.16(SU) |
| WebUI | 新增主字体上色，需 COLRv0，Android 10+ |
| 修复 | 调整主字体中的组合类符号，修复缺失及高版本显示异常 |
