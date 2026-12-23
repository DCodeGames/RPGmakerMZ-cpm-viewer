/**
 * RM 立繪預覽工具 — 統一 Web 版前端控制層
 */
const core = new CPMCore();
const adapter = new WebAdapter(core);
const i18n = window.cpmI18n;
const t = (key, params) => (i18n ? i18n.t(key, params) : key);

const MAX_INLINE_LENGTH = 300;
const viewControls = {};
const varRowControls = new Map(); // varId -> { row, input, countTag }
let previewInteractionBound = false;
let lastLoadedMeta = null;        // { projectName, source, imported }
let lastSavedName = '';

const $ = (id) => document.getElementById(id);

/* ---------------- 提示與狀態 ---------------- */

function showToast(msg, isError = false) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('error', !!isError);
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function setProjectStatus(text, state) {
    const el = $('project-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'status-pill' + (state ? ` ${state}` : '');
}

function formatSourceLabel(meta) {
    if (!meta) return '';
    return meta.imported ? `${meta.source}${t('sourceImportedSuffix')}` : meta.source;
}

function formatProfileOptionLabel(profile) {
    if (!profile) return '';
    if (profile.type === 'plugins') return t('profilePlugins');
    if (profile.type === 'project_file') return t('profileProjectFile');
    return `${t('profileImportedPrefix')}${profile.name}`;
}

function updateConfigSourceSelector() {
    const group = $('config-source-group');
    const sel = $('config-source-select');
    const delBtn = $('btn-delete-profile');
    if (!group || !sel || !delBtn) return;

    if (!lastLoadedMeta) {
        group.hidden = true;
        delBtn.hidden = true;
        return;
    }

    const profiles = adapter.getAvailableProfiles();
    sel.innerHTML = '';
    profiles.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = formatProfileOptionLabel(p);
        sel.appendChild(opt);
    });

    if (adapter.activeProfileId) {
        sel.value = adapter.activeProfileId;
    }
    group.hidden = profiles.length === 0;
    delBtn.hidden = !String(adapter.activeProfileId || '').startsWith('imported:');
}

function refreshDynamicI18n() {
    if (i18n) i18n.applyToDOM();

    if (lastLoadedMeta) {
        setProjectStatus(t('statusProjectOnly', { name: lastLoadedMeta.projectName }), 'ok');
    } else {
        setProjectStatus(t('statusNotLoaded'), '');
    }

    updateConfigSourceSelector();
    updateReopenButton(lastSavedName);
    refreshVarHints();
    refreshScript();
}

function setProjectActionsEnabled(enabled) {
    $('btn-reload-project').disabled = !enabled;
    $('btn-export-config').disabled = !enabled;
    $('btn-import-config').disabled = !enabled;
}

/* ---------------- 視圖同步與畫布拖曳／滾輪縮放 ---------------- */

function syncViewInputs() {
    if (viewControls.scale) {
        viewControls.scale.range.value = core.viewScale;
        viewControls.scale.num.value = core.viewScale;
    }
    if (viewControls.x) {
        viewControls.x.range.value = core.viewX;
        viewControls.x.num.value = core.viewX;
    }
    if (viewControls.y) {
        viewControls.y.range.value = core.viewY;
        viewControls.y.num.value = core.viewY;
    }
}

function updateView(nextScale, nextX, nextY) {
    core.setViewState(nextScale, nextX, nextY);
    core.applyViewTransform($('preview-container'));
    syncViewInputs();
}

function initPreviewInteraction() {
    if (previewInteractionBound) return;
    const container = $('preview-container');
    if (!container) return;
    previewInteractionBound = true;

    let isDragging = false;
    let startMouseX = 0;
    let startMouseY = 0;
    let startViewX = 0;
    let startViewY = 0;

    container.addEventListener('mousedown', (e) => {
        if (e.button !== 0 && e.button !== 1) return;
        isDragging = true;
        startMouseX = e.clientX;
        startMouseY = e.clientY;
        startViewX = core.viewX;
        startViewY = core.viewY;
        container.classList.add('dragging');
        e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = (e.clientX - startMouseX) / core.viewScale;
        const dy = (e.clientY - startMouseY) / core.viewScale;
        updateView(core.viewScale, startViewX + dx, startViewY + dy);
    });

    window.addEventListener('mouseup', () => {
        if (!isDragging) return;
        isDragging = false;
        container.classList.remove('dragging');
    });

    container.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const step = e.shiftKey ? 0.1 : 0.05;
        const dir = e.deltaY < 0 ? 1 : -1;
        const oldScale = core.viewScale;
        const newScale = Math.round(CPMCore.clamp(oldScale + dir * step, core.VIEW_SCALE_MIN, core.VIEW_SCALE_MAX) * 100) / 100;
        if (newScale === oldScale) return;

        // 以游標位置為中心縮放
        const nextX = core.viewX + mouseX * (1 / newScale - 1 / oldScale);
        const nextY = core.viewY + mouseY * (1 / newScale - 1 / oldScale);
        updateView(newScale, nextX, nextY);
    }, { passive: false });
}

/* ---------------- 左側面板建構 ---------------- */

function createViewControl(container, key, labelI18nKey, defaultVal, min, max, sliderStep, numStep, onChange) {
    const row = document.createElement('div');
    row.className = 'view-ctrl-row';

    const label = document.createElement('label');
    label.className = 'view-ctrl-label';
    label.dataset.i18n = labelI18nKey;
    label.textContent = t(labelI18nKey);

    const range = document.createElement('input');
    range.type = 'range';
    range.className = 'view-slider';
    range.min = min;
    range.max = max;
    range.step = sliderStep;
    range.value = defaultVal;

    const num = document.createElement('input');
    num.type = 'number';
    num.className = 'view-num-input';
    num.min = min;
    num.max = max;
    num.step = numStep;
    num.value = defaultVal;

    range.addEventListener('input', () => onChange(Number(range.value)));
    num.addEventListener('input', () => {
        if (num.value === '' || num.value === '-') return;
        onChange(Number(num.value));
    });
    num.addEventListener('change', () => onChange(Number(num.value)));

    row.append(label, range, num);
    container.appendChild(row);
    viewControls[key] = { range, num };
}

function refreshVarHints() {
    varRowControls.forEach((ctrl, id) => {
        const info = core.getCachedValidValues(id) || { values: [0, 999], realCount: 0 };
        ctrl.row.classList.toggle('no-frames', info.realCount === 0);
        ctrl.countTag.textContent = String(info.realCount);

        const listStr = info.values.length > 24
            ? `${info.values.slice(0, 18).join(', ')}, ... , ${info.values.slice(-4).join(', ')}`
            : info.values.join(', ');
        ctrl.row.title = t('varRowTooltip', { count: info.realCount, list: listStr });
    });
}

function buildUI() {
    const container = $('var-inputs');
    if (!container) return;
    container.innerHTML = '';
    varRowControls.clear();

    // --- 區塊一：視圖調整 ---
    const viewHeader = document.createElement('div');
    viewHeader.className = 'view-header-row';
    const titleSpan = document.createElement('span');
    titleSpan.dataset.i18n = 'viewHeader';
    titleSpan.textContent = t('viewHeader');
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'view-reset-btn';
    resetBtn.dataset.i18n = 'btnResetView';
    resetBtn.textContent = t('btnResetView');
    resetBtn.addEventListener('click', () => {
        core.resetView();
        core.applyViewTransform($('preview-container'));
        syncViewInputs();
    });
    viewHeader.append(titleSpan, resetBtn);
    container.appendChild(viewHeader);

    createViewControl(container, 'scale', 'labelScale', core.viewScale, core.VIEW_SCALE_MIN, core.VIEW_SCALE_MAX, 0.05, 0.1,
        (val) => updateView(val, core.viewX, core.viewY));
    createViewControl(container, 'x', 'labelOffsetX', core.viewX, core.VIEW_OFFSET_MIN, core.VIEW_OFFSET_MAX, 10, 10,
        (val) => updateView(core.viewScale, val, core.viewY));
    createViewControl(container, 'y', 'labelOffsetY', core.viewY, core.VIEW_OFFSET_MIN, core.VIEW_OFFSET_MAX, 10, 10,
        (val) => updateView(core.viewScale, core.viewX, val));

    const divider = document.createElement('hr');
    divider.className = 'ui-divider';
    container.appendChild(divider);

    // --- 區塊二：變數清單（支援 { id: 0 } 分隔線） ---
    core.uiOrder.forEach(item => {
        const id = Number(item.id);
        if (id === 0) {
            const sep = document.createElement('div');
            sep.className = 'ui-separator';
            container.appendChild(sep);
            return;
        }

        const rawName = item.name || `${t('varFallbackPrefix')}${id}`;
        const displayName = rawName.endsWith('_') ? `${rawName}${id}` : `${rawName}_${id}`;

        const row = document.createElement('div');
        row.className = 'var-row';
        row.dataset.varId = id;

        const infoGroup = document.createElement('div');
        infoGroup.className = 'var-info-group';

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.className = 'var-chk';
        chk.addEventListener('change', refreshScript);

        const label = document.createElement('label');
        label.className = 'var-label';
        label.textContent = displayName;

        const countTag = document.createElement('span');
        countTag.className = 'var-count-tag';
        countTag.textContent = '0';

        infoGroup.append(chk, label, countTag);

        const actionGroup = document.createElement('div');
        actionGroup.className = 'var-action-group';

        const input = document.createElement('input');
        input.type = 'number';
        input.id = `input_var_${id}`;
        input.className = 'var-num-input';
        input.value = core.varStatus[id] || 0;
        input.min = 0;
        input.addEventListener('change', () => onVarChanged(id, input.value));

        const btnMinus = document.createElement('button');
        btnMinus.type = 'button';
        btnMinus.className = 'var-step-btn';
        btnMinus.textContent = '-';
        btnMinus.addEventListener('click', () => onStepClick(id, -1));

        const btnPlus = document.createElement('button');
        btnPlus.type = 'button';
        btnPlus.className = 'var-step-btn';
        btnPlus.textContent = '+';
        btnPlus.addEventListener('click', () => onStepClick(id, 1));

        actionGroup.append(input, btnMinus, btnPlus);
        row.append(infoGroup, actionGroup);
        container.appendChild(row);

        varRowControls.set(id, { row, input, countTag });
    });

    refreshVarHints();
    refreshScript();
}

async function onStepClick(id, step) {
    const ctrl = varRowControls.get(id);
    if (!ctrl) return;
    const currentVal = Number(ctrl.input.value) || 0;
    const nextVal = core.getNextSmartValue(id, currentVal, step);
    ctrl.input.value = nextVal;
    await onVarChanged(id, nextVal);
}

async function onVarChanged(id, value) {
    const numVal = Math.max(0, Number(value) || 0);
    core.setVariable(id, numVal);

    const ctrl = varRowControls.get(id);
    if (ctrl && Number(ctrl.input.value) !== numVal) {
        ctrl.input.value = numVal;
    }

    if (Number(id) === core.groupVarId) {
        await core.refreshAllValidValues();
        refreshVarHints();
    }

    refreshScript();
    await core.render($('preview-container'));
}

/* ---------------- 腳本輸出與設定檔匯出／匯入 ---------------- */

function refreshScript() {
    const selected = [];
    document.querySelectorAll('.var-row').forEach(row => {
        const chk = row.querySelector('.var-chk');
        if (chk && chk.checked) selected.push(Number(row.dataset.varId));
    });

    const scriptText = core.generateScriptString(selected);
    const codeArea = $('js-code');
    const copyBtn = $('copy-btn');

    if (codeArea) codeArea.value = scriptText;
    if (copyBtn && !copyBtn.dataset.feedback) {
        copyBtn.textContent = scriptText.length > MAX_INLINE_LENGTH ? t('btnDownloadTxt') : t('btnCopyScript');
    }
}

function downloadTextFile(text, filename, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function flashCopyBtn(label) {
    const btn = $('copy-btn');
    if (!btn) return;
    btn.dataset.feedback = '1';
    btn.textContent = label;
    clearTimeout(btn._timer);
    btn._timer = setTimeout(() => {
        delete btn.dataset.feedback;
        refreshScript();
    }, 1200);
}

async function handleProjectLoaded(res) {
    if (!res || !res.ok) {
        if (res && !res.canceled && res.error) {
            setProjectStatus(t('statusLoadFailed'), 'err');
            showToast(res.error, true);
        }
        return;
    }

    lastLoadedMeta = {
        projectName: res.projectName,
        source: res.source,
        imported: !!res.imported
    };
    const sourceLabel = formatSourceLabel(lastLoadedMeta);

    setProjectActionsEnabled(true);
    setProjectStatus(t('statusProjectOnly', { name: res.projectName }), 'ok');
    updateConfigSourceSelector();
    updateReopenButton(res.projectName);
    buildUI();
    await core.render($('preview-container'));
    showToast(t('toastLoaded', { name: res.projectName, source: sourceLabel }));
}

function updateReopenButton(name) {
    lastSavedName = name || '';
    const btn = $('btn-reopen-project');
    if (!btn) return;
    if (lastSavedName) {
        btn.hidden = false;
        btn.textContent = t('btnReopenWithName', { name: lastSavedName });
    } else {
        btn.hidden = true;
    }
}

/* ---------------- 頂部按鈕與語系切換事件綁定 ---------------- */

$('lang-select').addEventListener('change', (e) => {
    if (i18n && i18n.setLang(e.target.value)) {
        refreshDynamicI18n();
    }
});

$('config-source-select').addEventListener('change', async (e) => {
    const targetId = e.target.value;
    const res = await adapter.switchConfigProfile(targetId);
    if (!res || !res.ok) {
        if (res && res.error) showToast(res.error, true);
        updateConfigSourceSelector();
        return;
    }
    lastLoadedMeta = {
        projectName: res.projectName,
        source: res.source,
        imported: !!res.imported
    };
    updateConfigSourceSelector();
    buildUI();
    await core.render($('preview-container'));
    const activeProfile = adapter.getAvailableProfiles().find(p => p.id === res.activeProfileId);
    showToast(t('toastSwitchedProfile', { name: activeProfile ? formatProfileOptionLabel(activeProfile) : res.source }));
});

$('btn-delete-profile').addEventListener('click', async () => {
    const currentId = adapter.activeProfileId;
    const res = await adapter.deleteImportedProfile(currentId);
    if (!res || !res.ok) return;
    lastLoadedMeta = {
        projectName: res.projectName,
        source: res.source,
        imported: !!res.imported
    };
    updateConfigSourceSelector();
    buildUI();
    await core.render($('preview-container'));
    showToast(t('toastDeletedProfile', { name: res.deletedName || '' }));
});

$('btn-select-project').addEventListener('click', async () => {
    const res = await adapter.openProjectFolder();
    await handleProjectLoaded(res);
});

$('btn-reopen-project').addEventListener('click', async () => {
    const res = await adapter.reopenSavedProject();
    await handleProjectLoaded(res);
});

$('btn-reload-project').addEventListener('click', async () => {
    const res = await adapter.reloadCurrentProject();
    if (res.ok) {
        lastLoadedMeta = {
            projectName: res.projectName,
            source: res.source,
            imported: !!res.imported
        };
        buildUI();
        await core.render($('preview-container'));
        setProjectStatus(t('statusProjectOnly', { name: res.projectName }), 'ok');
        updateConfigSourceSelector();
        showToast(t('toastReloaded'));
    } else if (res.error) {
        showToast(res.error, true);
    }
});

$('btn-export-config').addEventListener('click', () => {
    const cfg = core.exportConfigObject(t('configNote'));
    const jsonText = CPMCore.formatConfigJson(cfg);
    downloadTextFile(jsonText, 'cpm_config.json', 'application/json;charset=utf-8');
    showToast(t('toastExported'));
});

$('btn-import-config').addEventListener('click', () => {
    $('input-import-config').value = '';
    $('input-import-config').click();
});

$('input-import-config').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
        const cfg = JSON.parse(await file.text());
        const res = await adapter.applyImportedConfig(cfg, file.name);
        await handleProjectLoaded(res);
    } catch (err) {
        showToast(t('toastImportJsonError', { err: err.message }), true);
    }
});

$('copy-btn').addEventListener('click', () => {
    const codeArea = $('js-code');
    if (!codeArea) return;
    const content = codeArea.value;

    if (content.length > MAX_INLINE_LENGTH) {
        downloadTextFile(content, 'D_cpmgv_Export.txt');
        flashCopyBtn(t('btnDownloadedTxt'));
        return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(content)
            .then(() => flashCopyBtn(t('btnCopied')))
            .catch(() => {
                codeArea.select();
                document.execCommand('copy');
                flashCopyBtn(t('btnCopied'));
            });
    } else {
        codeArea.select();
        document.execCommand('copy');
        flashCopyBtn(t('btnCopied'));
    }
});

/* ---------------- 啟動 ---------------- */

(async function init() {
    if (i18n) {
        const langSelect = $('lang-select');
        if (langSelect) langSelect.value = i18n.lang;
        i18n.applyToDOM();
    }
    initPreviewInteraction();
    const savedName = await adapter.getSavedProjectName();
    if (savedName) updateReopenButton(savedName);
})();
