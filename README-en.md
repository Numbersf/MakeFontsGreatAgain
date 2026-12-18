[简体中文](README.md) | **`English`**

<img src="https://raw.githubusercontent.com/Numbersf/MakeFontsGreatAgain/main/banner.png" alt="MFGA" width="100%"/>

# MFGA

**Make Fonts Great Again !**

[![Channel](https://img.shields.io/badge/Follow-Telegram-blue.svg?logo=telegram)](https://t.me/AndroidCoreLayer)
[![Coolapk](https://img.shields.io/badge/Follow-Coolapk-3DDC84?style=flat-square&logo=android&logoColor=white)](http://www.coolapk.com/u/28259173)

---

> [!TIP]
> By combining multiple fonts ([font sources and licenses](https://github.com/Numbersf/MakeFontsGreatAgain/blob/main/LICENSES.md)), this module provides complete glyph coverage of all characters defined in `Unicode Latest`, including the Private Use Area and Supplementary Private Use Areas.
> `Reserved` symbols and undefined Private Use Area symbols are rendered by `ZUno-Number.ttf`, which displays their code points.
>
> Regular users only need to read [Quick Start](#quickstart).
> To learn more about the core logic, see [Core Mechanisms](#core).
> To learn more about custom rules, see [Customization](#customize).

<a id="features"></a>

## ✨ Features

<table>
<tr>
<td width="50%" align="left" valign="top">
<a href="#coverage"><b>🔤 Full Glyph Coverage</b></a><br>
<sub>Full coverage of the latest Unicode, plus some influential (Supplementary) Private Use Area symbols</sub>
</td>
<td width="50%" align="left" valign="top">
<a href="#gms"><b>🌐 Block GMS Fonts</b></a><br>
<sub>One-tap via action.sh / WebUI; safely overrides most GAPPS</sub>
</td>
</tr>
<tr>
<td align="left" valign="top">
<a href="#range"><b>✂️ Block Font Ranges</b></a><br>
<sub>Specify Unicode ranges of a ttf / otf to block; the rest of the font stays in effect</sub>
</td>
<td align="left" valign="top">
<a href="#color"><b>🎨 Change Symbol Colors</b></a><br>
<sub>Colorize the main font directly in the WebUI (COLRv0)</sub>
</td>
</tr>
<tr>
<td align="left" valign="top">
<a href="#xml"><b>🧩 Automatic Font Config Detection</b></a><br>
<sub>Automatically searches for *font*.xml; supports whitelist / blacklist and reverting</sub>
</td>
<td align="left" valign="top">
<a href="#workbench"><b>☰ Font Workbench</b></a><br>
<sub>Continuous 100–900 adjustment; real-time global system font weight tuning</sub>
</td>
</tr>
<tr>
<td align="left" valign="top">
<a href="#xposed"><b>🪝 Xposed Fallback</b></a><br>
<sub>Covers some apps that declare font files under res/font</sub>
</td>
<td></td>
</tr>
</table>


<a id="quickstart"></a>

## 🚀 Quick Start

### 1. Theoretical Compatibility

| System | Minimum Supported Version | Best-Fit Range |
|:---|:---:|:---:|
| ColorOS / OxygenOS | Android 9+ | Android 13+ |
| HyperOS / MIUI | Android 11+ | Android 13+ |
| One UI / ZUI / MagicOS / OriginOS / Flyme AIOS | Android 9+ | Android 10+ |
| AOSP / AOSP-like systems | Android 9+ | Android 10+ |

### 2. Installation

```text
Install this module
→ Reboot
→ In your root manager, tap "Action" (action.sh) or open the WebUI
→ Block GMS fonts / block ranges / colorize as needed
```

<a id="core"></a>

## 🧩 Core Mechanisms

### 1. Full Glyph Coverage <a id="coverage"></a>

Multiple fonts are combined to completely cover all characters defined in `Unicode Latest`.

```text
Defined characters             → Glyph shown by the corresponding font
Reserved symbols               → ZUno-Number.ttf shows their Unicode code point
Unassigned Private Use symbols → ZUno-Number.ttf shows their Unicode code point, with an extra black box at the bottom right to tell them apart
```

### 2. Block GMS Fonts <a id="gms"></a>

Run it via `action.sh` or the `WebUI`. No reboot is needed, and it covers most GAPPS. The `WebUI` version works around cases where the volume keys don't respond.

Notes:

| Item | Requirement |
|---|---|
| PlayIntegrityFix module | [Android 15 and below] **Can cause some Google UIs to crash** (also related to the mount method to some extent) |
| Unmount module | [Android 14 and below] Enable it **separately** for Play Services and the Play Store |
| Default unmount module | **Do not** enable |
| Shamiko whitelist | **Do not** enable |

Since 17.1.1: faster execution, a new restore switch, and re-execution on reboot are added, and the WebUI remembers the blocking state. The app crash issue is fully resolved.

### 3. Block Font Ranges <a id="range"></a>

Specify the Unicode ranges of a `ttf / otf` to block; the parts outside those ranges remain in effect. See the table below for usage.

| Mode | Input | Example | Takes Effect |
|---|---|---|---|
| Entire font | A single font file name | `BraillePatterns.ttf` | After tapping Block / Restore and rebooting |
| Single range | File name + English comma + English parentheses (Unicode code points inside the parentheses) | `BraillePatterns.ttf,(U+2800-U+28FF)` | Immediately; fallback fonts require a reboot |
| Multiple ranges | Same as above, with ranges separated by English semicolons | `Private-UseTest.ttf,(U+F002B-U+F003B;U+F0038-U+F003F)` | Same as above |

> [!NOTE]
> The comma, parentheses, and semicolons must be **English (half-width)** characters. Blocking the main font is prohibited, and the font being blocked must be located in the module's path.

### 4. Symbol Colorization <a id="color"></a>

The WebUI lets you change the color of any symbol directly. Colorizing the main font requires system support for COLRv0, i.e. Android 10 or above.
```text
U+XXXX;#RRGGBB
```
Assign a fixed color to the glyph of a specified Unicode character. The change is applied to all nine font weights: 100.ttf through 900.ttf. Running the exact same command again (same Unicode code point + same color) will restore the glyph to its default color. If the Unicode code point is the same but a different color is specified, the existing color will be replaced directly with the new one without requiring restoration first.
> This is also why the best-fit version is Android 10 rather than the lower Android 9.

### 5. Automatic Font Config Detection <a id="xml"></a>

Per-device `font*.xml` files are no longer bundled. Only `fonts.xml` in the module root is kept as the copy source; `search_dirs.sh` searches the system for the config files' paths and file names, then copies accordingly.

| Feature | How to Control |
|---|---|
| Whitelist / blacklist | `whitelist` and `blacklist` in `fonts_list.yaml` in the module root. The whitelist lets through XML files that the original rules for `font*.xml` would not match; the blacklist disables any XML file, even one that matches the rules |
| Revert | Place a `font*.xml` in the root directory and list it under `reverse` in `fonts_list.yaml`; it becomes the new copy source for the system config of the same name |
| Disable a line | Add `#` before any `- font*.xml` entry |

### 6. Font Workbench <a id="workbench"></a>

Adjust the Android system font weight in real time without modifying or replacing font files.

Adjusts the global font weight via the Android "Secure Settings" interface, offering continuous 100–900 adjustment with live preview.

The font weight is adjusted by executing the following system command:
```text
settings put secure font_weight_adjustment <value>
```

The Workbench maps UI weight values to the Android system font weight adjustment offset, where "400" corresponds to the neutral adjustment value "0".

The Android Framework recalculates the font weight based on this adjustment value rather than directly modifying font files or replacing font glyphs.

Scope and limitations:

- Supported on Android 12 and above only.
- Requires permission to execute Secure Settings modification commands.
- Actual results depend on the system Framework, font configuration, and each app's own font implementation.
- Not all apps are guaranteed to respond to weight changes; some apps may need to be restarted to update.
- Does not modify the original TTF/OTF font files, nor does it change the weight range supported by the fonts themselves.

### 7. Xposed Fallback <a id="xposed"></a>

Since 17.0.1, an Xposed edition of MFGA is available, covering apps that go through the conventional font declaration path. <br>
In theory, any app whose res/font directory contains a font-family declaration file (such as inter.xml) can be handled by this module. <br>
Since there are so many such apps, if you run into an app that isn't covered, you need to add it to the Xposed scope yourself and test the result.

### 0. Multilingual Support / Help Translate

The module automatically reads the system language (`persist.sys.locale`), and the output of `action.sh`, `customize.sh`, `service.sh`, etc. is shown in the matching language. Currently Chinese, English, Japanese, and Russian are included.

> To translate MFGA into your language, or to improve an existing translation, please submit a PR manually.



## 🏁 Major Version History

| Version | Content |
|---|---|
| `14.9.6` | First GMS font blocking |
| `15.5.1` | Full Unicode 16 coverage |
| `15.8.2` | Full Unicode 17 coverage |
| `15.9.0` | More visual customization |
| `16.0.1` | New approach to resolve some conflicts between the additional emoji font and the main emoji font |
| `16.1.0` | Translations cover all scenarios |
| `16.1.1` | Automatic detection of `*font*.xml` |
| `16.2.1` | Allows blocking font ranges while keeping the parts outside the range |
| `17.0.0` | WebUI colorization of main-font symbols |
| `17.1.1` | GMSF blocking fully reworked |

<a id="customize"></a>

## 🛠️ Customization

The module lets you replace the **main font** yourself. The main font handles English letters, digits, and basic symbols.

### Steps

- Prepare your own font files in `.ttf` format
- Name the files following the module's naming rule, using round hundreds from 100 to 900 for the weight [for example 400 / 500 / 700]
- Put them into the module directory, overwriting or replacing the original main font
- To adjust the font mapping, edit `fonts.xml` and `fonts_list.yaml` in the module root. See [Automatic Font Config Detection](#xml) for details.
- Reboot to apply

### Notes

- The main font also contains some combining symbols and Private Use Area symbols, which may override the display of other additional fonts
- Some systems or apps still use the system font; you need to enable Roboto in the system settings for it to take effect (e.g. ColorOS Notes)
- It is recommended to use the **MFGA-SELFUSE** edition as the baseline

## Credits

- [killgmsfont](https://github.com/MrCarb0n/killgmsfont): The inspiration for GMSFD.
- [Unicodia](https://github.com/Mercury13/unicodia/tree/main/Fonts): A powerful Unicode encyclopedia.
- [Plangothic_Project](https://github.com/Fitzgerald-Porthmouth-Koenigsegg/Plangothic_Project): Supplies glyphs for the CJK Unified Ideographs extension blocks.
- [Warcraft-Font-Merger](https://github.com/nowar-fonts/Warcraft-Font-Merger): The NotoSansPro toolchain.

<a id="changelog"></a>

## 📝 Changelog

> For the full history, see the [full changelog](./docs/CHANGELOGALL-EN.md). Only recent highlights are kept here.

### 17.1.1.12-09-alpha (1717180005)

| Category | Content |
|---|---|
| Glyphs | Full support for Unicode 18 color emoji |
| Block GMS | Faster execution; new restore switch; re-execution on reboot |
| Fixes | Fixed app crashes that could occur when blocking GMS (a small chance remains) |
| WebUI | The GMS blocking state switch is now remembered |

### 17.0.1.08-31-alpha2 (1717180003)

| Category | Content |
|---|---|
| Compatibility | HyperOS 4 |
| Fonts | Synced / added some fonts; adjusted the colors of some Private Use Area symbols |
| New | Xposed edition of MFGA, covering some apps that bundle their own fonts |
| Emoji | Initial support for some Unicode 18 color emoji (early preview) |

```text
🛙🪋🪌🪍🫌🫝🫫🫹🫺
```

### 17.0.0.06-27-alpha (1717180001)

| Category | Content |
|---|---|
| Fonts | Synced Roboto to 3.0.16 (SU) |
| WebUI | Added main-font colorization; requires COLRv0, Android 10+ |
| Fixes | Adjusted combining symbols in the main font; fixed missing glyphs and display issues on newer versions |
