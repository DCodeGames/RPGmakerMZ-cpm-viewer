/**
 * CPM 立繪預覽核心引擎（Web 統一版，純邏輯層）
 *
 *  特性：
 *    1. 支援 cpm_config.json 自訂清單（含 { id: 0 } 分隔線、自訂排序與名稱）＋ plugins.js 自動解析雙模式
 *    2. 雙軌渲染：單／多圖集切片（含四段 findFrame 回退）＋ 傳統散圖子資料夾
 *    3. 精準 999 隱藏短路（不誤殺 1999）＋ 防連點亂序 renderToken
 *    4. 智慧 +/- 跳號：掃描圖集與散圖實際存在編號，並固定納入 0 與 999
 *    5. 視圖縮放 (0.1~2.0) 與 XY 平移 (±1500) 狀態管理與零重繪 transform 套用
 */
class CPMCore {
    constructor() {
        this.VIEW_SCALE_MIN = 0.1;
        this.VIEW_SCALE_MAX = 2.0;
        this.VIEW_OFFSET_MIN = -1500;
        this.VIEW_OFFSET_MAX = 1500;
        this.SHORTCUT_HIDE_VALUE = 999;

        this.defaultView = { scale: 0.5, x: 0, y: 0 };
        this.viewScale = this.defaultView.scale;
        this.viewX = this.defaultView.x;
        this.viewY = this.defaultView.y;

        this.layers = [];
        this.uiOrder = [];
        this.varNames = {};
        this.varStatus = {};
        this.groupVarId = 41;
        this.configSource = '';       // 'config' | 'config+plugins' | 'plugins'

        this.validValuesCache = new Map(); // cacheKey -> { values: number[], realCount: number }
        this.renderToken = 0;

        // 外部注入的讀檔配接器（WebAdapter）
        this.fileLoader = null;
    }

    static clamp(val, min, max) {
        return Math.min(max, Math.max(min, val));
    }

    static escapeRegExp(str) {
        return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    static extractVariables(rawPath) {
        const matches = [...String(rawPath || '').matchAll(/\{variable:(\d+)\}/g)];
        return matches.map(m => Number(m[1]));
    }

    /**
     * 解析 RPG Maker MZ 的 js/plugins.js（只回傳解析結果，不直接覆蓋狀態）
     */
    parsePluginsJsData(pluginsJsContent) {
        if (!pluginsJsContent) return null;
        try {
            const getPlugins = new Function(`${pluginsJsContent}; return typeof $plugins !== 'undefined' ? $plugins : [];`);
            const plugins = getPlugins();
            const cpm = (plugins || []).find(p => p && p.name === 'CharacterPictureManager');
            if (!cpm || !cpm.parameters) return null;

            const rawList = JSON.parse(cpm.parameters['PictureList'] || '[]');
            const layers = [];
            const varIdSet = new Set();
            const varNames = {};

            rawList.forEach(itemStr => {
                const item = typeof itemStr === 'string' ? JSON.parse(itemStr) : itemStr;
                const dynPath = (item && item.DynamicFileName) || '';
                const layerName = (item && item.Name) || '';
                if (!dynPath) return;

                const variables = CPMCore.extractVariables(dynPath);
                variables.forEach(v => varIdSet.add(v));

                if (variables.length > 0) {
                    const targetVar = variables[variables.length - 1];
                    if (!varNames[targetVar] || varNames[targetVar].startsWith('變數_')) {
                        varNames[targetVar] = layerName || `變數_${targetVar}`;
                    }
                }

                layers.push({
                    actorId: item.ActorId,
                    name: layerName,
                    rawPath: dynPath,
                    variables
                });
            });

            if (varIdSet.has(41) && (!varNames[41] || varNames[41] === '變數_41')) {
                varNames[41] = '立繪組';
            }

            const uiOrder = Array.from(varIdSet).sort((a, b) => a - b).map(id => ({
                id,
                name: varNames[id] || `變數_${id}`
            }));

            return { layers, uiOrder, varNames };
        } catch (err) {
            console.error('[CPMCore] plugins.js 解析錯誤:', err);
            return null;
        }
    }

    /** 相容舊介面 */
    parsePluginsJs(pluginsJsContent) {
        const res = this.loadProjectConfig({ pluginsJsText: pluginsJsContent, customConfig: null });
        return res.ok;
    }

    /**
     * 統一載入專案設定：
     *   - 同時支援 cpm_config.json 與 js/plugins.js
     *   - cpm_config.json 若含 layers 則優先使用；若只含 uiOrder 則套用在 plugins.js 解析出的圖層上
     */
    loadProjectConfig({ pluginsJsText, customConfig }) {
        const parsed = this.parsePluginsJsData(pluginsJsText);
        const hasCustomLayers = !!(customConfig && Array.isArray(customConfig.layers) && customConfig.layers.length > 0);
        const hasCustomOrder = !!(customConfig && Array.isArray(customConfig.uiOrder) && customConfig.uiOrder.length > 0);

        if (!parsed && !hasCustomLayers) {
            return { ok: false, error: '找不到 CharacterPictureManager 設定，且專案根目錄無 cpm_config.json' };
        }

        // 1. 決定圖層清單
        const rawLayers = hasCustomLayers ? customConfig.layers : parsed.layers;
        this.layers = rawLayers
            .filter(l => l && l.rawPath)
            .map(l => ({
                name: l.name || '',
                rawPath: String(l.rawPath),
                variables: Array.isArray(l.variables) && l.variables.length
                    ? l.variables.map(Number)
                    : CPMCore.extractVariables(l.rawPath)
            }));

        // 2. 自動偵測立繪組變數（例如 cha{variable:41}/...，預設 41）
        this.groupVarId = 41;
        for (const l of this.layers) {
            const m = l.rawPath.replace(/\\/g, '/').match(/^cha\{variable:(\d+)\}\//i);
            if (m) {
                this.groupVarId = Number(m[1]);
                break;
            }
        }

        // 3. 收集所有變數 ID 與名稱
        const varIdSet = new Set();
        this.varNames = Object.assign({}, parsed ? parsed.varNames : {});

        this.layers.forEach(l => {
            l.variables.forEach(v => {
                if (!isNaN(v) && v !== 0) varIdSet.add(v);
            });
            if (l.variables.length > 0) {
                const targetVar = l.variables[l.variables.length - 1];
                if (!this.varNames[targetVar]) this.varNames[targetVar] = l.name || `變數_${targetVar}`;
            }
        });
        if (varIdSet.has(this.groupVarId) && !this.varNames[this.groupVarId]) {
            this.varNames[this.groupVarId] = '立繪組';
        }

        // 4. 決定左側 uiOrder（保留 { id: 0 } 分隔線）
        if (hasCustomOrder) {
            this.uiOrder = customConfig.uiOrder.map(item => {
                const id = (typeof item === 'object' && item !== null) ? Number(item.id) : Number(item);
                if (id === 0) return { id: 0 };
                if (!isNaN(id)) varIdSet.add(id);
                const name = (typeof item === 'object' && item !== null && item.name)
                    ? String(item.name)
                    : (this.varNames[id] || `變數_${id}`);
                return { id, name };
            });
        } else if (parsed) {
            this.uiOrder = parsed.uiOrder;
        } else {
            this.uiOrder = Array.from(varIdSet).sort((a, b) => a - b).map(id => ({
                id,
                name: this.varNames[id] || `變數_${id}`
            }));
        }

        // 5. 初始化變數預設值與視圖預設值
        this.varStatus = {};
        varIdSet.forEach(id => { this.varStatus[id] = 0; });

        if (customConfig && customConfig.defaultVars && typeof customConfig.defaultVars === 'object') {
            for (const [k, v] of Object.entries(customConfig.defaultVars)) {
                const id = Number(k);
                if (!isNaN(id)) this.varStatus[id] = Math.max(0, Number(v) || 0);
            }
        }

        if (customConfig && customConfig.defaultView && typeof customConfig.defaultView === 'object') {
            const dv = customConfig.defaultView;
            this.defaultView = {
                scale: Number.isFinite(Number(dv.scale)) ? CPMCore.clamp(Number(dv.scale), this.VIEW_SCALE_MIN, this.VIEW_SCALE_MAX) : 0.5,
                x: Number.isFinite(Number(dv.x)) ? CPMCore.clamp(Number(dv.x), this.VIEW_OFFSET_MIN, this.VIEW_OFFSET_MAX) : 0,
                y: Number.isFinite(Number(dv.y)) ? CPMCore.clamp(Number(dv.y), this.VIEW_OFFSET_MIN, this.VIEW_OFFSET_MAX) : 0
            };
        } else {
            this.defaultView = { scale: 0.5, x: 0, y: 0 };
        }

        this.viewScale = this.defaultView.scale;
        this.viewX = this.defaultView.x;
        this.viewY = this.defaultView.y;
        this.validValuesCache.clear();

        if (hasCustomLayers) {
            this.configSource = 'cpm_config.json';
        } else if (hasCustomOrder) {
            this.configSource = 'cpm_config.json + plugins.js';
        } else {
            this.configSource = 'plugins.js';
        }

        return {
            ok: true,
            source: this.configSource,
            layerCount: this.layers.length,
            varCount: varIdSet.size
        };
    }

    /** 匯出可供使用者客製排序／名稱／分隔線的 cpm_config.json 物件 */
    exportConfigObject(noteText) {
        const defaultVars = {};
        if (Object.prototype.hasOwnProperty.call(this.varStatus, this.groupVarId)) {
            defaultVars[String(this.groupVarId)] = this.varStatus[this.groupVarId] || 0;
        }
        return {
            _note: noteText || 'uiOrder 控制左側排序與名稱；插入 { "id": 0 } 可新增分隔線；name 結尾加 _ 會自動接上變數編號',
            version: 1,
            defaultVars,
            defaultView: {
                scale: this.viewScale,
                x: this.viewX,
                y: this.viewY
            },
            uiOrder: this.uiOrder.map(item => (item.id === 0 ? { id: 0 } : { id: item.id, name: item.name })),
            layers: this.layers.map(l => ({
                name: l.name,
                rawPath: l.rawPath,
                variables: l.variables.slice()
            }))
        };
    }

    /** 將設定物件格式化為「單行條列、易於手寫編輯」的精簡 JSON 字串 */
    static formatConfigJson(cfg) {
        const inlineObj = (obj) => {
            const entries = Object.entries(obj || {}).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`);
            return entries.length ? `{ ${entries.join(', ')} }` : '{}';
        };
        const formatArr = (arr) => {
            if (!Array.isArray(arr) || !arr.length) return '[]';
            return '[\n' + arr.map(item => `    ${inlineObj(item)}`).join(',\n') + '\n  ]';
        };
        const lines = [];
        if (cfg && cfg._note) {
            lines.push(`  "_note": ${JSON.stringify(cfg._note)}`);
        }
        lines.push(
            `  "version": ${JSON.stringify(cfg.version ?? 1)}`,
            `  "defaultVars": ${inlineObj(cfg.defaultVars)}`,
            `  "defaultView": ${inlineObj(cfg.defaultView)}`,
            `  "uiOrder": ${formatArr(cfg.uiOrder)}`,
            `  "layers": ${formatArr(cfg.layers)}`
        );
        return `{\n${lines.join(',\n')}\n}\n`;
    }

    /* ---------------- 視圖控制 ---------------- */

    setViewState(nextScale, nextX, nextY) {
        if (Number.isFinite(nextScale)) {
            this.viewScale = Math.round(CPMCore.clamp(nextScale, this.VIEW_SCALE_MIN, this.VIEW_SCALE_MAX) * 100) / 100;
        }
        if (Number.isFinite(nextX)) {
            this.viewX = Math.round(CPMCore.clamp(nextX, this.VIEW_OFFSET_MIN, this.VIEW_OFFSET_MAX));
        }
        if (Number.isFinite(nextY)) {
            this.viewY = Math.round(CPMCore.clamp(nextY, this.VIEW_OFFSET_MIN, this.VIEW_OFFSET_MAX));
        }
    }

    resetView() {
        this.setViewState(this.defaultView.scale, this.defaultView.x, this.defaultView.y);
    }

    applyViewTransform(container) {
        if (!container) return;
        const viewport = container.querySelector('#preview-viewport');
        if (viewport) {
            viewport.style.transform = `scale(${this.viewScale}) translate(${this.viewX}px, ${this.viewY}px)`;
        }
    }

    /* ---------------- 變數與智慧跳號 ---------------- */

    setVariable(id, value) {
        const numVal = Math.max(0, Number(value) || 0);
        this.varStatus[id] = numVal;
        if (Number(id) === this.groupVarId) {
            this.validValuesCache.clear();
        }
    }

    getValidValuesCacheKey(varId) {
        const g = this.varStatus[this.groupVarId] || 0;
        return Number(varId) === this.groupVarId ? `gvar|${varId}` : `v${varId}|g${g}`;
    }

    getCachedValidValues(varId) {
        return this.validValuesCache.get(this.getValidValuesCacheKey(varId)) || null;
    }

    /**
     * 非同步掃描單一變數在目前圖集與散圖下所有實際存在的編號（固定含 0 與 999）
     */
    async computeValidValuesForVar(varId) {
        const key = this.getValidValuesCacheKey(varId);
        if (this.validValuesCache.has(key)) return this.validValuesCache.get(key);

        const realSet = new Set();
        const loader = this.fileLoader;
        const VAR_PLACEHOLDER = '__CPM_VAR_TARGET__';

        if (Number(varId) === this.groupVarId && loader && typeof loader.listGroupIds === 'function') {
            const ids = await loader.listGroupIds();
            ids.forEach(n => realSet.add(Number(n)));
        } else {
            const targetLayers = this.layers.filter(l => Array.isArray(l.variables) && l.variables.includes(Number(varId)));

            for (const layer of targetLayers) {
                const template = layer.rawPath
                    .replace(/\{variable:(\d+)\}/g, (_, idStr) => {
                        const id = Number(idStr);
                        return id === Number(varId) ? VAR_PLACEHOLDER : String(this.varStatus[id] || 0);
                    })
                    .replace(/\\/g, '/');

                const slashIndex = template.indexOf('/');
                if (slashIndex === -1) continue;

                const rootName = template.substring(0, slashIndex);
                const frameTpl = template.substring(slashIndex + 1);
                const parts = frameTpl.split(VAR_PLACEHOLDER);
                if (parts.length !== 2) continue;

                const [prefix, suffix] = parts;
                const frameRegex = new RegExp(
                    `^${CPMCore.escapeRegExp(prefix)}(\\d+)${CPMCore.escapeRegExp(suffix)}(?:\\.png)?$`,
                    'i'
                );

                // 1. 從圖集 JSON 收集有效編號（支援多圖集 a/b/c 聚合）
                if (loader && typeof loader.getAtlas === 'function') {
                    const atlas = await loader.getAtlas(rootName);
                    if (atlas && atlas.frames) {
                        for (const fk of Object.keys(atlas.frames)) {
                            const m = fk.replace(/\\/g, '/').match(frameRegex);
                            if (m) realSet.add(Number(m[1]));
                        }
                    }
                }

                // 2. 同時檢查傳統散圖子資料夾
                if (loader && typeof loader.listSubDirFiles === 'function') {
                    const lastSlash = frameTpl.lastIndexOf('/');
                    const subDirRel = lastSlash !== -1 ? `${rootName}/${frameTpl.substring(0, lastSlash)}` : rootName;
                    const fileTpl = lastSlash !== -1 ? frameTpl.substring(lastSlash + 1) : frameTpl;
                    const fileParts = fileTpl.split(VAR_PLACEHOLDER);
                    if (fileParts.length === 2) {
                        const fileRegex = new RegExp(
                            `^${CPMCore.escapeRegExp(fileParts[0])}(\\d+)${CPMCore.escapeRegExp(fileParts[1])}\\.png$`,
                            'i'
                        );
                        const files = await loader.listSubDirFiles(subDirRel);
                        files.forEach(f => {
                            const m = f.match(fileRegex);
                            if (m) realSet.add(Number(m[1]));
                        });
                    }
                }
            }
        }

        const combined = new Set(realSet);
        combined.add(0);
        combined.add(this.SHORTCUT_HIDE_VALUE);

        const values = Array.from(combined).sort((a, b) => a - b);
        const result = { values, realCount: realSet.size };
        this.validValuesCache.set(key, result);
        return result;
    }

    /** 批次預先計算所有介面變數的有效跳號清單（讓後續點擊 +/- 零延遲） */
    async refreshAllValidValues() {
        const ids = [...new Set(this.uiOrder.map(it => it.id).filter(id => id && id !== 0))];
        await Promise.all(ids.map(id => this.computeValidValuesForVar(id)));
    }

    getNextSmartValue(varId, currentVal, step) {
        const info = this.getCachedValidValues(varId);
        const values = info ? info.values : [];
        if (!values.length) return Math.max(0, currentVal + step);

        if (step > 0) {
            const next = values.find(v => v > currentVal);
            return next !== undefined ? next : values[values.length - 1];
        }
        if (step < 0) {
            for (let i = values.length - 1; i >= 0; i--) {
                if (values[i] < currentVal) return values[i];
            }
            return values[0];
        }
        return currentVal;
    }

    /* ---------------- 渲染引擎 ---------------- */

    isHiddenPath(resolvedPath) {
        const normalized = String(resolvedPath || '').replace(/\\/g, '/');
        const lastPart = normalized.split('/').pop() || '';
        return lastPart === String(this.SHORTCUT_HIDE_VALUE) || lastPart.endsWith(`_${this.SHORTCUT_HIDE_VALUE}`);
    }

    findFrame(frames, frameKey) {
        if (!frames || !frameKey) return null;
        if (frames[frameKey]) return frames[frameKey];

        const hasExt = frameKey.toLowerCase().endsWith('.png');
        const altKey = hasExt ? frameKey.slice(0, -4) : `${frameKey}.png`;
        if (frames[altKey]) return frames[altKey];

        const baseKey = frameKey.split('/').pop();
        if (baseKey && frames[baseKey]) return frames[baseKey];
        const altBaseKey = baseKey ? (hasExt ? baseKey.slice(0, -4) : `${baseKey}.png`) : '';
        if (altBaseKey && frames[altBaseKey]) return frames[altBaseKey];

        return null;
    }

    async render(container) {
        if (!container) return;
        const token = ++this.renderToken;
        const loader = this.fileLoader;

        const tasks = this.layers.map(async (layer) => {
            const resolvedPath = layer.rawPath.replace(/\{variable:(\d+)\}/g, (_, vId) => {
                return this.varStatus[vId] || 0;
            });

            if (this.isHiddenPath(resolvedPath)) return null;

            const normalized = resolvedPath.replace(/\\/g, '/');
            const slashIndex = normalized.indexOf('/');

            // 軌道 A：圖集切片模式（含多圖集聚合）
            if (slashIndex !== -1 && loader && loader.getAtlas) {
                const rootName = normalized.substring(0, slashIndex);
                const frameKey = normalized.substring(slashIndex + 1);

                const atlas = await loader.getAtlas(rootName);
                if (atlas && atlas.frames) {
                    const frameData = this.findFrame(atlas.frames, frameKey);
                    if (!frameData) return null;

                    const metaSheet = (atlas.meta && atlas.meta.image)
                        ? atlas.meta.image.replace(/\.png$/i, '')
                        : rootName;
                    const targetSheetName = frameData._sheetName || metaSheet;
                    const img = await loader.getImage(targetSheetName);
                    if (!img) return null;

                    const f = frameData.frame;
                    const src = frameData.spriteSourceSize || { x: 0, y: 0 };
                    const canvas = document.createElement('canvas');
                    canvas.width = f.w;
                    canvas.height = f.h;
                    canvas.className = 'preview-layer';
                    canvas.style.left = `${src.x}px`;
                    canvas.style.top = `${src.y}px`;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
                    return canvas;
                }
            }

            // 軌道 B：散圖載入備援
            if (loader && loader.getImage) {
                const img = await loader.getImage(normalized);
                if (!img) return null;
                const imgEl = document.createElement('img');
                imgEl.src = img.src;
                imgEl.className = 'preview-layer';
                imgEl.style.left = '0px';
                imgEl.style.top = '0px';
                return imgEl;
            }
            return null;
        });

        const nodes = await Promise.all(tasks);
        if (token !== this.renderToken) return;

        const viewport = document.createElement('div');
        viewport.id = 'preview-viewport';
        viewport.style.transform = `scale(${this.viewScale}) translate(${this.viewX}px, ${this.viewY}px)`;
        nodes.forEach(node => {
            if (node) viewport.appendChild(node);
        });

        container.replaceChildren(viewport);
    }

    generateScriptString(selectedIds) {
        const sortedIds = Array.from(selectedIds).sort((a, b) => a - b);
        const entries = sortedIds.map(id => `${id}:${this.varStatus[id] || 0}`).join(', ');
        return entries.length > 0 ? `DCvar({${entries}});` : `DCvar({});`;
    }
}

if (typeof window !== 'undefined') window.CPMCore = CPMCore;
if (typeof module !== 'undefined' && module.exports) module.exports = { CPMCore };
