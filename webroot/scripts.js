import { exec, spawn, toast } from "./assets/kernelsu.js";

const LOCALES_BASE = "./strings/locales/";
const FALLBACK_LOCALE = "zh_CN";

// 与 lang.sh 相似的 locale 解析逻辑
async function resolveLocaleKey() {
    let raw = "";

    try {
        const r = await exec("getprop persist.sys.locale 2>/dev/null");
        raw = (typeof r === "string" ? r : (r.stdout ?? r.output ?? "")).trim();
        raw = raw.split(",")[0].replace(/-/g, "_");
        if (raw === "null" || raw.includes("Failed")) raw = "";
    } catch (_) {}

    if (!raw) {
        try {
            const r = await exec("settings get system system_locales 2>/dev/null");
            raw = (typeof r === "string" ? r : (r.stdout ?? r.output ?? "")).trim();
            raw = raw.split(",")[0].replace(/-/g, "_");
            if (raw === "null" || raw.includes("Failed")) raw = "";
        } catch (_) {}
    }

    if (!raw) return [FALLBACK_LOCALE];

    // 标准化：language 小写，Script/Region 按 lang.sh 规则处理
    const parts = raw.split("_");
    const langCode = parts[0].toLowerCase();
    let regionCode = "";
    if (parts.length >= 2) {
        const p1 = parts[1];
        // Script 段为 4 个字母（如 Hans），Region 段为 2 个字母（如 CN）
        regionCode = p1.length === 4
            ? (parts[2] ? parts[2].toUpperCase() : "")
            : p1.toUpperCase();
    }

    // 优先级：lang_REGION → lang（前缀匹配由加载循环处理）→ fallback
    const candidates = [];
    if (regionCode) candidates.push(`${langCode}_${regionCode}`);
    candidates.push(langCode);
    candidates.push(FALLBACK_LOCALE);
    return [...new Set(candidates)];
}

// 按候选列表顺序 fetch JSON，返回第一个成功的
// 对于纯 langCode（如 "zh"），额外尝试前缀匹配
async function loadTranslations(candidates) {
    const KNOWN_LOCALES = ["zh_CN", "ja_JP", "en_US", "ru_RU"];

    for (const key of candidates) {
        try {
            const res = await fetch(`${LOCALES_BASE}${key}.json`);
            if (res.ok) return await res.json();
        } catch (_) {}

        if (!key.includes("_")) {
            const prefix  = key.toLowerCase() + "_";
            const matched = KNOWN_LOCALES.find(k => k.toLowerCase().startsWith(prefix));
            if (matched) {
                try {
                    const res = await fetch(`${LOCALES_BASE}${matched}.json`);
                    if (res.ok) return await res.json();
                } catch (_) {}
            }
        }
    }

    return {};
}

// 将翻译表应用到 DOM
function applyTranslations(T) {
    document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.getAttribute("data-i18n");
        if (T[key] !== undefined) el.innerHTML = T[key];
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(el => {
        const key = el.getAttribute("data-i18n-aria-label");
        if (T[key] !== undefined) el.setAttribute("aria-label", T[key]);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        const key = el.getAttribute("data-i18n-placeholder");
        if (T[key] !== undefined) el.placeholder = T[key];
    });
}


document.addEventListener("DOMContentLoaded", async () => {

// 检测 locale → 加载对应 JSON → 翻译 DOM
const candidates = await resolveLocaleKey();
const T = await loadTranslations(candidates);
applyTranslations(T);

// 取翻译字符串，缺失时返回 key 自身
const t = key => T[key] ?? key;

const fontInput = document.getElementById('font-input');
const disableBtn = document.getElementById('disable-font');
const restoreBtn = document.getElementById('restore-font');
const recolorInput = document.getElementById('recolor-input');
const applyRecolorBtn = document.getElementById('apply-recolor');
const gmsSwitch = document.getElementById('gms-switch');
const terminal = document.querySelector('.output-terminal-content');
const cleanBtn = document.querySelector('.terminal-buttons .clean-terminal');
const copyBtn = document.querySelector('.terminal-buttons .copy-terminal');

console.log("gmsSwitch =", gmsSwitch);

function log(msg) {
    terminal.innerHTML += msg + "<br>";
    terminal.scrollTop = terminal.scrollHeight;
}

function warn(msg) {
    terminal.innerHTML += `<span style="color:#ef4444;font-weight:bold">${msg}</span><br>`;
    terminal.scrollTop = terminal.scrollHeight;
}

async function ensureDir() {
    await exec('mkdir -p /data/adb/modules/MFGA/system/fonts');
}

function highlightDisabledFiles(lsOutput) {
    return lsOutput.replace(/(.*\.disabled)/g, '<span style="color:#eab308;font-weight:bold">$1</span>');
}

async function showCurrentFiles() {
    try {
        const ls = await exec('ls -l /data/adb/modules/MFGA/system/fonts 2>&1');

        let output = typeof ls === 'string'
            ? ls
            : (ls?.output ?? ls?.stdout ?? ls?.stderr ?? JSON.stringify(ls));
        output = output.trim();
        log(`${t('LOG_FONT_DIR')}<br>${highlightDisabledFiles(output).replace(/\n/g, '<br>')}`);
    } catch (e) {
        warn(`${t('LOG_DIR_FAIL')}${e}`);
    }
}

async function handleFont(action) {
    const name = fontInput.value.trim();
    if (!name) { toast(t('TOAST_INPUT_EMPTY')); return; }
    if (!/^.+\.(?:ttf|otf|ttc)(?:,\(.+\))?$/.test(name)) { toast(t('TOAST_INPUT_INVALID')); return; }

    if (/^\d{3}(\.\w+)?$/.test(name) && action === 'disable') {
        warn(t('LOG_WARN_MAIN_FONT').replace('{name}', name));
    }

    await ensureDir();
    const dir = '/data/adb/modules/MFGA/system/fonts';
    const filePath = `${dir}/${name}`;
    const backupDir = '/data/adb/modules/MFGA/uni_backup';
    await exec(`mkdir -p "${backupDir}"`);

    const isDisable = action === 'disable';

    async function fileExists(path) {
        const result = await exec(`[ -f "${path}" ] && echo yes || echo no`);
        let output = typeof result === 'string' ? result
            : (result?.stdout ?? result?.output ?? '');
        return output.trim() === 'yes';
    }

    const match = name.match(/^([\w.-]+)(?:,\(([^)]+)\))?$/);
    const filename = match[1];
    const ranges = match[2] ?? '';
    const disabledPath = `${filePath}.disabled`;
    const backupPath = `${backupDir}/${filename}`;

    if (isDisable) {
        // 屏蔽逻辑
        const disabledExists = await fileExists(disabledPath);
        const backupExists = await fileExists(backupPath);
        if (disabledExists || backupExists) {
            warn(`字体 ${filename} ${t('LOG_REPEAT_BLOCK')}`);
            return;
        }
        // 检查是否有 Unicode 区间
        if (ranges) {
            // 有 Unicode 区间 → 调用 unicode_filter.sh
            const cmd = `sh /data/adb/modules/MFGA/unicode_filter.sh "${filename}" "${ranges}"`;
            log(`${t('LOG_TRY_DISABLE')}${filename}${t('LOG_RANGE')}${ranges}`);
            try {
                const result = await exec(cmd);
                let output = typeof result === 'string' ? result
                    : (result.stdout ?? result.output ?? JSON.stringify(result));
                output = output.trim();
                const exitCode = (typeof result === 'object' && result !== null)
                    ? (result.exitCode ?? result.code ?? result.exit_code ?? null)
                    : null;
                const succeeded = exitCode !== null ? exitCode === 0 : !output.includes('[✗]');
                const htmlOutput = output.replace(/\n/g, '<br>');
                if (succeeded) {
                    if (htmlOutput) log(htmlOutput);
                    log(`${t('LOG_DISABLED_OK')}${filename}`);
                } else {
                    if (htmlOutput) warn(htmlOutput);
                    warn(`${t('LOG_DISABLED_FAIL')}${filename}`);
                }
            } catch (e) {
                warn(`${t('LOG_DISABLED_ERR')}${filename}${t('LOG_ERR_SUFFIX')}${e}`);
            }
        } else {
            // 无 Unicode 区间 → 直接 mv 改名为 .disabled
            try {
                const disabledText = t('LOG_DISABLED_TEXT');
                const notFoundText = t('LOG_NOT_FOUND_TEXT');
                const result = await exec(
                    `[ -f "${filePath}" ] && mv "${filePath}" "${disabledPath}" && echo "${disabledText}${filename}" || echo "${notFoundText}${filename}"`
                );
                let output = typeof result === 'string' ? result
                    : (result.stdout ?? result.output ?? '');
                output = output.trim();
                if (output.includes(disabledText)) log(`[✓] ${output}`);
                else if (output.includes(notFoundText)) warn(`[!] ${output}`);
            } catch (e) {
                warn(`${t('LOG_DISABLED_FAIL')}${filename}${t('LOG_ERR_SUFFIX')}${e}`);
            }
            await showCurrentFiles();
        }

    } else {
        // 恢复逻辑
        let restoreCmd = '';
        const disabledExists = await fileExists(disabledPath);
        if (disabledExists) {
            // 重命名 .disabled
            restoreCmd = `mv "${disabledPath}" "${filePath}" && echo "${t('LOG_RESTORED')}${name}"`;
        } else {
            const backupExists = await fileExists(backupPath);
            if (backupExists) {
                // 复制 uni_backup
                if (/.*\.(ttf|otf|ttc)$/i.test(name)) {
                    restoreCmd = `cp "${backupPath}" "${filePath}" && echo "${t('LOG_RESTORED')}${filename}"`;
                } else {
                    warn(t('LOG_RANGE_RESTORE_HINT'));
                    return;
                }
            } else {
                warn(`${t('LOG_NOT_FOUND_RESTORE')}${name}`);
                return;
            }
        }

        try {
            const result = await exec(restoreCmd);
            let output = typeof result === 'string' ? result
                : (result.stdout ?? result.output ?? '');
            output = output.trim();
            if (output) log(`[✓] ${output}`);
            const backupMissingText = t('LOG_BACKUP_MISSING');
            await exec(`[ -f "${backupPath}" ] && rm "${backupPath}" || echo "${backupMissingText}"`);
            if (disabledExists) await showCurrentFiles();
        } catch (e) {
            warn(`${t('LOG_RESTORE_FAIL')}${name}${t('LOG_ERR_SUFFIX')}${e}`);
        }
    }
}

async function handleRecolor() {
    const raw = recolorInput.value.trim();
    if (!raw) { toast(t('TOAST_INPUT_EMPTY')); return; }
    if (!/^[uU]\+[0-9A-Fa-f]{1,6};#?[0-9A-Fa-f]{6}$/.test(raw)) {
        toast(t('TOAST_RECOLOR_INVALID'));
        return;
    }

    const descEl = document.getElementById('recolor-desc-text');
    applyRecolorBtn.classList.add('toggle-muted');
    log(`${t('LOG_TRY_RECOLOR')}${raw}`);

    try {
        const cmd = `sh /data/adb/modules/MFGA/recolor_glyph.sh "${raw}"`;
        const result = await exec(cmd);
        let output = typeof result === 'string' ? result
            : (result.stdout ?? result.output ?? '');
        let errOutput = typeof result === 'object' ? (result.stderr ?? '') : '';
        const exitCode = (typeof result === 'object' && result !== null)
            ? (result.errno ?? result.exitCode ?? result.code ?? null)
            : null;

        output = (output || '').trim();
        errOutput = (errOutput || '').trim();

        // 逐行分析二进制输出，区分 APPLY / REVERT / REPLACE
        let hasRevert = false;
        let hasApply = false;
        let hasReplace = false;
        output.split('\n').forEach(line => {
            if (/\[REVERT\]/.test(line)) hasRevert = true;
            if (/\[APPLY\]/.test(line))  hasApply = true;
            if (/\[REPLACE\]/.test(line)) hasReplace = true;
            const html = line.replace(/</g,'&lt;');
            if (html) log(html);
        });

        const succeeded = exitCode !== null ? exitCode === 0 : !errOutput;
        if (succeeded) {
            if (errOutput) log(errOutput.replace(/\n/g, '<br>'));
            if (hasRevert) {
                log(t('LOG_RECOLOR_REVERTED'));
                toast(t('TOAST_RECOLOR_REVERTED'));
                // 描述文字短暂变色提示"已还原"
                if (descEl) {
                    descEl.setAttribute('data-i18n', 'RECOLOR_DESC_REVERTED');
                    descEl.textContent = t('RECOLOR_DESC_REVERTED');
                    descEl.classList.add('is-revert');
                    setTimeout(() => {
                        descEl.setAttribute('data-i18n', 'RECOLOR_DESC');
                        descEl.textContent = t('RECOLOR_DESC');
                        descEl.classList.remove('is-revert');
                    }, 3000);
                }
            } else if (hasReplace) {
                log(t('LOG_RECOLOR_REPLACED'));
                toast(t('TOAST_RECOLOR_APPLIED'));
            } else {
                log(t('LOG_RECOLOR_DONE'));
                toast(t('TOAST_RECOLOR_APPLIED'));
            }
        } else {
            if (errOutput) warn(errOutput.replace(/\n/g, '<br>'));
            warn(t('LOG_RECOLOR_FAIL'));
        }
    } catch (e) {
        warn(`${t('LOG_RECOLOR_ERR')}${e}`);
    } finally {
        applyRecolorBtn.classList.remove('toggle-muted');
    }
}

const GMS_SCRIPT = '/data/adb/modules/MFGA/action.sh';

const runScript = (cmd, args = [], envVars = {}) => new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { env: envVars });
    const handleOutput = (stream, logger) => {
        stream.on('data', chunk => {
            const text = chunk.toString().trim();
            if (text) logger(text.replace(/\n/g, '<br>'));
        });
    };
    handleOutput(child.stdout, log);
    handleOutput(child.stderr, warn);
    child.on('exit',  code => resolve(code));
    child.on('error', err  => reject(err));
});

// 读取 GMS 字体屏蔽的真实状态: true=已屏蔽, false=未屏蔽, null=读取失败
async function readGmsState() {
    try {
        const r = await exec(`sh ${GMS_SCRIPT} status`);
        const out = (typeof r === 'string' ? r : (r?.stdout ?? r?.output ?? '')).trim();
        if (out === '1') return true;
        if (out === '0') return false;
    } catch (_) {}
    return null;
}

// 开关 = 当前真实状态
async function syncGmsSwitch(fallback) {
    const state = await readGmsState();
    if (state !== null) gmsSwitch.checked = state;
    else if (fallback !== undefined) gmsSwitch.checked = fallback;
}

async function handleGms(wantBlock) {
    if (!gmsSwitch) { warn(t('LOG_NO_GMS_SWITCH')); return; }
    if (gmsSwitch.disabled) return;
    gmsSwitch.disabled = true;

    let code = -1;
    try {
        code = await runScript('sh', [GMS_SCRIPT, wantBlock ? 'block' : 'restore'], { MODE: 'web' });
        if (code === 0) log(`${t('LOG_GMS_DONE')}${code}`);
        else warn(`${t('LOG_GMS_FAIL')}${code}`);
    } catch (err) {
        warn(`${t('LOG_GMS_ERR')}${err}`);
    } finally {
        // 以实际状态为准; 读不到时, 成功则采用目标状态, 失败则回退到操作前
        await syncGmsSwitch(code === 0 ? wantBlock : !wantBlock);
        gmsSwitch.disabled = false;
    }
}

// GMSF 开关: 开=屏蔽, 关=恢复
if (gmsSwitch) {
    gmsSwitch.addEventListener('change', () => handleGms(gmsSwitch.checked));
    syncGmsSwitch();
} else {
    console.warn("gmsSwitch 未找到，监听器未绑定");
}

// 屏蔽和恢复按钮
if (disableBtn) disableBtn.addEventListener('click', () => handleFont('disable'));
if (restoreBtn) restoreBtn.addEventListener('click', () => handleFont('restore'));

// 字符颜色修改按钮
if (applyRecolorBtn) applyRecolorBtn.addEventListener('click', () => handleRecolor());

// 清理和复制按钮
if (cleanBtn) {
    cleanBtn.addEventListener('click', () => {
        terminal.innerHTML = '';
        toast(t('TOAST_CLEANED'));
    });
}
if (copyBtn) {
    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(terminal.innerText)
            .then(()  => toast(t('TOAST_COPIED')))
            .catch(()  => toast(t('TOAST_COPY_FAIL')));
    });
}


// 系统字重工作台：UI 表示目标字重，系统设置保存的是相对调整量。
// Android 的 font_weight_adjustment 会叠加到 Typeface 原始 weight，不能直接写入 100–900。
const workbenchEntry = document.getElementById('path-row');
const workbench = document.getElementById('font-workbench');
const workbenchOverlay = document.getElementById('workbench-overlay');
const workbenchClose = document.getElementById('workbench-close');
const weightSlider = document.getElementById('weight-slider');
const weightValue = document.getElementById('weight-value');
const weightPreview = document.getElementById('weight-preview');
const weightStatus = document.getElementById('weight-status');
const weightReset = document.getElementById('weight-reset');
let weightApplyTimer = null;
let weightApplyPending = null;
let weightApplyRunning = false;
let weightApplySequence = 0;

const DEFAULT_FONT_WEIGHT = 400;
const FONT_WEIGHT_SETTING = 'font_weight_adjustment';

// Android stores an adjustment, not an absolute font weight.
// 400 is the neutral point: UI 400 -> setting 0; UI 500 -> +100; UI 300 -> -100.
function weightToAdjustment(value) {
    return Math.round(Number(value) - DEFAULT_FONT_WEIGHT);
}

function adjustmentToWeight(value) {
    return Math.max(100, Math.min(900, Number(value) + DEFAULT_FONT_WEIGHT));
}

function updateWeightPreview(value) {
    weightValue.textContent = String(value);
    weightPreview.style.fontWeight = String(value);
    weightPreview.querySelector('.preview-main').style.fontWeight = String(value);
    weightPreview.querySelector('.preview-secondary').style.fontWeight = String(value);
    weightPreview.querySelector('.preview-sample').style.fontWeight = String(value);
}

async function readSystemWeight() {
    try {
        const result = await exec(`settings get secure ${FONT_WEIGHT_SETTING} 2>&1`);
        const output = String(result?.stdout ?? result?.output ?? result ?? '').trim();
        const code = Number(result?.errno ?? 0);
        if (code !== 0 || (!/^-?\d+$/.test(output) && output !== 'null')) {
            throw new Error(output || `读取命令退出码 ${code}`);
        }
        const adjustment = output === 'null' ? 0 : Number.parseInt(output, 10);
        const value = adjustmentToWeight(adjustment);
        weightSlider.value = String(value);
        updateWeightPreview(value);
        weightStatus.textContent = t("WB_STATUS_CURRENT").replace("{adjustment}", adjustment).replace("{value}", value);
    } catch (error) {
        weightStatus.textContent = t("WB_READ_FAILED").replace("{error}", error.message || String(error));
    }
}

async function flushWeightApplyQueue() {
    if (weightApplyRunning) return;
    weightApplyRunning = true;
    try {
        while (weightApplyPending !== null) {
            const task = weightApplyPending;
            weightApplyPending = null;
            const adjustment = weightToAdjustment(task.value);
            weightStatus.textContent = t("WB_APPLYING").replace("{value}", task.value).replace("{adjustment}", `${adjustment >= 0 ? '+' : ''}${adjustment}`);
            try {
                const result = await exec(
                    `settings put secure ${FONT_WEIGHT_SETTING} ${adjustment} && ` +
                    `settings get secure ${FONT_WEIGHT_SETTING}`
                );
                const output = String(result?.stdout ?? result?.output ?? '').trim();
                const code = Number(result?.errno ?? 0);
                if (code !== 0) throw new Error(String(result?.stderr || output || `退出码 ${code}`));
                if (!/^-?\d+$/.test(output) || Number.parseInt(output, 10) !== adjustment) {
                    throw new Error(`写入校验不一致，期望 ${adjustment}，实际 ${output || '空值'}`);
                }
                if (task.sequence === weightApplySequence && weightApplyPending === null) {
                    weightStatus.textContent = t("WB_APPLIED").replace("{value}", task.value).replace("{adjustment}", `${adjustment >= 0 ? '+' : ''}${adjustment}`);
                }
            } catch (error) {
                if (task.sequence === weightApplySequence && weightApplyPending === null) {
                    weightStatus.textContent = t("WB_APPLY_FAILED").replace("{error}", error.message || String(error));
                }
            }
        }
    } finally {
        weightApplyRunning = false;
        // A new value may arrive between the final loop check and clearing the lock.
        if (weightApplyPending !== null) flushWeightApplyQueue();
    }
}

function scheduleWeightApply(value, immediate = false) {
    clearTimeout(weightApplyTimer);
    const sequence = ++weightApplySequence;
    const enqueue = () => {
        weightApplyPending = { value, sequence };
        flushWeightApplyQueue();
    };
    if (immediate) enqueue();
    else weightApplyTimer = setTimeout(enqueue, 180);
}

function openWorkbench() {
    workbenchOverlay.hidden = false;
    document.body.classList.add('workbench-modal-open');
    workbenchEntry.setAttribute('aria-expanded', 'true');
    readSystemWeight();
}
function closeWorkbench() {
    workbenchOverlay.hidden = true;
    document.body.classList.remove('workbench-modal-open');
    workbenchEntry.setAttribute('aria-expanded', 'false');
    workbenchEntry.focus();
}
workbenchEntry.addEventListener('click', openWorkbench);
workbenchEntry.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openWorkbench();
    }
});
workbenchClose.addEventListener('click', closeWorkbench);
workbenchOverlay.addEventListener('click', event => {
    if (event.target === workbenchOverlay) closeWorkbench();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !workbenchOverlay.hidden) closeWorkbench();
});
weightSlider.addEventListener('input', () => {
    const value = Number(weightSlider.value);
    updateWeightPreview(value);
    weightStatus.textContent = t("WB_WAITING").replace("{value}", value);
    scheduleWeightApply(value);
});
weightReset.addEventListener('click', () => {
    weightSlider.value = String(DEFAULT_FONT_WEIGHT);
    updateWeightPreview(DEFAULT_FONT_WEIGHT);
    clearTimeout(weightApplyTimer);
    scheduleWeightApply(DEFAULT_FONT_WEIGHT, true);
});

// 双指缩放终端
let initial = null;
let fontSize = 14;

terminal.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
        initial = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        e.stopPropagation();
    }
});

terminal.addEventListener('touchmove', (e) => {
    if (initial && e.touches.length === 2) {
        const current = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = current - initial;
        if (Math.abs(delta) > 8) {
            fontSize = Math.max(10, Math.min(24, fontSize + (delta > 0 ? 1 : -1)));
            terminal.style.fontSize = fontSize + 'px';
            initial = current;
        }
        e.stopPropagation();
        e.preventDefault();
    }
});

document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 && !terminal.contains(e.target)) e.preventDefault();
}, { passive: false });

// 帮助面板
const helpOverlay = document.getElementById('help-overlay');
const helpBtn     = document.getElementById('help-btn');
const helpClose   = document.getElementById('help-close');

helpBtn.addEventListener('click', () => helpOverlay.classList.add('open'));

function closeHelp() { helpOverlay.classList.remove('open'); }
helpClose.addEventListener('click', closeHelp);
helpOverlay.addEventListener('click', (e) => { if (e.target === helpOverlay) closeHelp(); });

// 可复制的代码块
document.querySelectorAll('.help-code[data-copy]').forEach(el => {
    el.addEventListener('click', () => {
        const text = el.getAttribute('data-copy');
        navigator.clipboard.writeText(text)
            .then(() => toast(t('TOAST_SAMPLE_COPIED')))
            .catch(() => {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                toast(t('TOAST_SAMPLE_COPIED'));
            });
    });
});

});