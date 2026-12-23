/**
 * Web 環境專屬配接器（WebAdapter）
 *
 *  支援三種零摩擦資料夾讀取通道（自動偵測切換，全面相容 Brave / Chrome / Edge）：
 *    1. 原生 File System Access API（window.showDirectoryPicker）＋ IndexedDB 記憶上次專案
 *    2. 本機 server.js 唯讀橋接（/api/local/*）— 專為預設關閉 showDirectoryPicker 的本地 Brave 打造：
 *       零「上傳幾千個檔案」確認彈窗、可記憶上次專案路徑、支援一鍵「🔄 重載」磁碟最新圖檔！
 *    3. 純前端 <input type="file" webkitdirectory> 虛擬目錄降級 — 線上靜態網頁開 Brave 也能直接選資料夾運作！
 */
class WebAdapter {
    constructor(core) {
        this.core = core;
        this.dirHandle = null;
        this.picturesDirHandle = null;
        this.projectName = '';
        this.lastPluginsText = '';
        this.lastCustomConfig = null;
        this.projectFileConfig = null;
        this.activeProfileId = 'plugins';
        this.hasParsedPlugins = false;

        this.picturesIndex = null;       // { files: Map<lower, handle>, dirs: Map<lower, handle>, names: string[] }
        this.jsonCache = new Map();      // rootName -> atlasData | null
        this.imageCache = new Map();     // imagePath -> Promise<HTMLImageElement | null>
        this.subDirCache = new Map();    // relDir -> string[]
        this.objectUrls = new Set();

        this._localApiAvailable = null;  // null = 未偵測, true/false
        this._localSavedName = '';

        this.DB_NAME = 'rm_cpmview_web_db';
        this.STORE_NAME = 'handles';
        this.HANDLE_KEY = 'lastProject';
        this.PROFILES_STORAGE_KEY = 'rm_cpmview_profiles_v1';
        this._memoryProfiles = {};

        if (this.core) {
            this.core.fileLoader = this;
        }
    }

    static escapeRegExp(str) {
        return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    static _t(key, fallback) {
        if (typeof window !== 'undefined' && window.cpmI18n) {
            return window.cpmI18n.t(key);
        }
        return fallback;
    }

    /**
     * 將 <input type="file" webkitdirectory> 取得的 FileList 轉為相容 DirectoryHandle 的虛擬目錄樹
     * （供 Brave 線上版／未開 flag 的瀏覽器無縫降級使用）
     */
    static buildVirtualDirHandle(fileList) {
        const files = Array.from(fileList || []);
        if (!files.length) return null;

        const makeDirNode = (name) => ({
            kind: 'directory',
            name,
            isVirtual: true,
            _dirs: new Map(),   // lowerName -> { name, node }
            _files: new Map(),  // lowerName -> { name, handle }
            async getDirectoryHandle(childName) {
                const hit = this._dirs.get(String(childName).toLowerCase());
                if (!hit) throw new Error(`Directory not found: ${childName}`);
                return hit.node;
            },
            async getFileHandle(childName) {
                const hit = this._files.get(String(childName).toLowerCase());
                if (!hit) throw new Error(`File not found: ${childName}`);
                return hit.handle;
            },
            async *entries() {
                for (const { name: dName, node } of this._dirs.values()) {
                    yield [dName, node];
                }
                for (const { name: fName, handle } of this._files.values()) {
                    yield [fName, handle];
                }
            }
        });

        const firstRel = String(files[0].webkitRelativePath || files[0].name || '').replace(/\\/g, '/');
        const firstParts = firstRel.split('/').filter(Boolean);
        const rootName = firstParts.length > 1 ? firstParts[0] : '專案';
        const root = makeDirNode(rootName);

        for (const file of files) {
            const rel = String(file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
            const parts = rel.split('/').filter(Boolean);
            if (!parts.length) continue;

            // 若包含頂層專案資料夾名稱，剝除第一層作為 root 內部相對路徑
            const subParts = (parts.length > 1 && parts[0].toLowerCase() === rootName.toLowerCase())
                ? parts.slice(1)
                : parts;
            if (!subParts.length) continue;

            let curr = root;
            for (let i = 0; i < subParts.length - 1; i++) {
                const seg = subParts[i];
                const lower = seg.toLowerCase();
                if (!curr._dirs.has(lower)) {
                    curr._dirs.set(lower, { name: seg, node: makeDirNode(seg) });
                }
                curr = curr._dirs.get(lower).node;
            }

            const fileName = subParts[subParts.length - 1];
            curr._files.set(fileName.toLowerCase(), {
                name: fileName,
                handle: {
                    kind: 'file',
                    name: fileName,
                    async getFile() { return file; }
                }
            });
        }

        return root;
    }

    /**
     * 建立連接本機 server.js (/api/local/*) 的遠端唯讀 DirectoryHandle
     * 讓本地 Brave 擁有免權限詢問、秒重載磁碟最新檔案與自動記憶路徑的能力
     */
    static buildLocalServerHandle(projectName, relDir = '') {
        const joinRel = (base, child) => (base ? `${base}/${child}` : child);
        let entriesCache = null;

        const ensureEntries = async () => {
            if (entriesCache) return entriesCache;
            const res = await fetch(`/api/local/list?dir=${encodeURIComponent(relDir)}`, { cache: 'no-store' });
            if (!res.ok) throw new Error(`Directory not found: ${relDir}`);
            const data = await res.json();
            if (!data || !data.ok) throw new Error(data.error || 'List failed');
            entriesCache = data.entries || [];
            return entriesCache;
        };

        return {
            kind: 'directory',
            name: projectName,
            isLocalServer: true,
            _resetEntryCache() { entriesCache = null; },
            async getDirectoryHandle(childName) {
                const list = await ensureEntries();
                const targetLower = String(childName).toLowerCase();
                const hit = list.find(x => x.kind === 'directory' && x.name.toLowerCase() === targetLower);
                const actualName = hit ? hit.name : childName;
                if (!hit) throw new Error(`Directory not found: ${childName}`);
                return WebAdapter.buildLocalServerHandle(actualName, joinRel(relDir, actualName));
            },
            async getFileHandle(childName) {
                const list = await ensureEntries();
                const targetLower = String(childName).toLowerCase();
                const hit = list.find(x => x.kind === 'file' && x.name.toLowerCase() === targetLower);
                if (!hit) throw new Error(`File not found: ${childName}`);
                const fileRel = joinRel(relDir, hit.name);
                const fileUrl = `/api/local/file?path=${encodeURIComponent(fileRel)}&t=${Date.now()}`;
                return {
                    kind: 'file',
                    name: hit.name,
                    directUrl: fileUrl,
                    async getFile() {
                        return {
                            name: hit.name,
                            async text() {
                                const r = await fetch(fileUrl, { cache: 'no-store' });
                                if (!r.ok) throw new Error(`Failed to read ${fileRel}`);
                                return await r.text();
                            }
                        };
                    }
                };
            },
            async *entries() {
                const list = await ensureEntries();
                for (const item of list) {
                    if (item.kind === 'directory') {
                        yield [item.name, WebAdapter.buildLocalServerHandle(item.name, joinRel(relDir, item.name))];
                    } else if (item.kind === 'file') {
                        const fileRel = joinRel(relDir, item.name);
                        const fileUrl = `/api/local/file?path=${encodeURIComponent(fileRel)}&t=${Date.now()}`;
                        yield [item.name, {
                            kind: 'file',
                            name: item.name,
                            directUrl: fileUrl,
                            async getFile() {
                                return {
                                    name: item.name,
                                    async text() {
                                        const r = await fetch(fileUrl, { cache: 'no-store' });
                                        if (!r.ok) throw new Error(`Failed to read ${fileRel}`);
                                        return await r.text();
                                    }
                                };
                            }
                        }];
                    }
                }
            }
        };
    }

    /* ---------------- 本機 server.js 橋接偵測 ---------------- */

    async _checkLocalServer() {
        if (typeof fetch === 'undefined') return null;
        try {
            const res = await fetch('/api/local/status', { cache: 'no-store' });
            if (!res.ok) {
                this._localApiAvailable = false;
                return null;
            }
            const data = await res.json();
            if (data && data.ok && data.localServer) {
                this._localApiAvailable = true;
                this._localSavedName = data.hasSaved ? (data.projectName || '') : '';
                return data;
            }
        } catch (e) { /* 非本機 server.js 環境（如 GitHub Pages）時靜默略過 */ }
        this._localApiAvailable = false;
        return null;
    }

    /* ---------------- 專案設定檔記憶與切換（localStorage） ---------------- */

    _readAllProfiles() {
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem(this.PROFILES_STORAGE_KEY);
                const parsed = raw ? JSON.parse(raw) : {};
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (e) { /* 隱私模式時改用記憶體備援 */ }
        return this._memoryProfiles;
    }

    _writeAllProfiles(data) {
        this._memoryProfiles = data || {};
        try {
            if (typeof localStorage === 'undefined') return;
            localStorage.setItem(this.PROFILES_STORAGE_KEY, JSON.stringify(this._memoryProfiles));
        } catch (e) { /* 超過儲存空間或隱私模式時靜默保留於記憶體 */ }
    }

    _getProjectProfileStore(projectName = this.projectName) {
        const all = this._readAllProfiles();
        const key = projectName || 'default';
        const entry = all[key];
        if (!entry || typeof entry !== 'object') {
            return { activeId: '', imported: {} };
        }
        return {
            activeId: typeof entry.activeId === 'string' ? entry.activeId : '',
            imported: (entry.imported && typeof entry.imported === 'object') ? entry.imported : {}
        };
    }

    _saveProjectProfileStore(store, projectName = this.projectName) {
        const all = this._readAllProfiles();
        all[projectName || 'default'] = store;
        this._writeAllProfiles(all);
    }

    getAvailableProfiles() {
        const list = [];
        if (this.hasParsedPlugins) {
            list.push({ id: 'plugins', type: 'plugins', name: 'plugins.js' });
        }
        if (this.projectFileConfig) {
            list.push({ id: 'project_file', type: 'project_file', name: 'cpm_config.json' });
        }
        const store = this._getProjectProfileStore(this.projectName);
        const importedEntries = Object.values(store.imported || {})
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        for (const item of importedEntries) {
            if (item && item.id && item.config) {
                list.push({ id: item.id, type: 'imported', name: item.name || 'cpm_config.json' });
            }
        }
        return list;
    }

    async switchConfigProfile(profileId) {
        if (!this.dirHandle) {
            return { ok: false, error: WebAdapter._t('errNoProjectLoaded', '尚未載入任何專案。') };
        }

        const store = this._getProjectProfileStore(this.projectName);
        let targetConfig = null;
        let resolvedId = profileId;
        let isImported = false;
        let profileName = 'plugins.js';

        if (profileId === 'plugins') {
            targetConfig = null;
            profileName = 'plugins.js';
        } else if (profileId === 'project_file' && this.projectFileConfig) {
            targetConfig = this.projectFileConfig;
            profileName = 'cpm_config.json';
        } else if (store.imported && store.imported[profileId]) {
            targetConfig = store.imported[profileId].config;
            profileName = store.imported[profileId].name || 'cpm_config.json';
            isImported = true;
        } else {
            resolvedId = this.projectFileConfig ? 'project_file' : 'plugins';
            targetConfig = this.projectFileConfig || null;
            profileName = this.projectFileConfig ? 'cpm_config.json' : 'plugins.js';
        }

        this.lastCustomConfig = targetConfig;
        this.activeProfileId = resolvedId;
        store.activeId = resolvedId;
        this._saveProjectProfileStore(store, this.projectName);

        this.core.validValuesCache.clear();
        const loadRes = this.core.loadProjectConfig({
            pluginsJsText: this.lastPluginsText,
            customConfig: targetConfig
        });
        if (!loadRes.ok) return loadRes;
        await this.core.refreshAllValidValues();

        return {
            ok: true,
            projectName: this.projectName,
            source: isImported ? profileName : loadRes.source,
            imported: isImported,
            activeProfileId: this.activeProfileId,
            profiles: this.getAvailableProfiles()
        };
    }

    async deleteImportedProfile(profileId) {
        if (!this.dirHandle || !profileId || !profileId.startsWith('imported:')) {
            return { ok: false };
        }
        const store = this._getProjectProfileStore(this.projectName);
        const removed = store.imported && store.imported[profileId];
        if (!removed) return { ok: false };

        delete store.imported[profileId];
        const fallbackId = this.projectFileConfig ? 'project_file' : 'plugins';
        if (store.activeId === profileId) {
            store.activeId = fallbackId;
        }
        this._saveProjectProfileStore(store, this.projectName);

        const res = await this.switchConfigProfile(store.activeId || fallbackId);
        return { ...res, deletedName: removed.name || 'cpm_config.json' };
    }

    /* ---------------- IndexedDB 記憶上次專案 ---------------- */

    _openDB() {
        return new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') return resolve(null);
            const req = indexedDB.open(this.DB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(this.STORE_NAME)) {
                    db.createObjectStore(this.STORE_NAME);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async saveLastHandle(handle) {
        try {
            const db = await this._openDB();
            if (!db) return;
            await new Promise((resolve, reject) => {
                const tx = db.transaction(this.STORE_NAME, 'readwrite');
                tx.objectStore(this.STORE_NAME).put(handle, this.HANDLE_KEY);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
            db.close();
        } catch (e) { /* 隱私模式或瀏覽器限制時靜默忽略 */ }
    }

    async getSavedHandle() {
        try {
            const db = await this._openDB();
            if (!db) return null;
            const handle = await new Promise((resolve, reject) => {
                const tx = db.transaction(this.STORE_NAME, 'readonly');
                const req = tx.objectStore(this.STORE_NAME).get(this.HANDLE_KEY);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
            db.close();
            return handle;
        } catch (e) {
            return null;
        }
    }

    async getSavedProjectName() {
        if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
            const handle = await this.getSavedHandle();
            if (handle && handle.name) return handle.name;
        }
        const localStatus = await this._checkLocalServer();
        if (localStatus && localStatus.hasSaved && localStatus.projectName) {
            return localStatus.projectName;
        }
        return '';
    }

    /* ---------------- 開啟／續開／重載專案 ---------------- */

    clearCaches() {
        this.objectUrls.forEach(url => {
            try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
        });
        this.objectUrls.clear();
        this.jsonCache.clear();
        this.imageCache.clear();
        this.subDirCache.clear();
        this.picturesIndex = null;
        if (this.core) this.core.validValuesCache.clear();
    }

    _pickViaWebkitDirectory() {
        return new Promise((resolve) => {
            const input = document.getElementById('input-webkit-dir');
            if (!input) {
                return resolve({ ok: false, error: WebAdapter._t('errUnsupportedPicker', '目前瀏覽器不支援資料夾選取，請使用 Chrome / Edge / Brave 開啟。') });
            }
            input.value = '';
            let settled = false;
            const finish = (val) => {
                if (settled) return;
                settled = true;
                window.removeEventListener('focus', onWindowFocus);
                resolve(val);
            };
            const onWindowFocus = () => {
                // 使用者關閉對話框但未選取時不觸發 change，延遲回收狀態
                setTimeout(() => {
                    if (!settled && (!input.files || input.files.length === 0)) {
                        finish({ ok: false, canceled: true });
                    }
                }, 600);
            };
            input.onchange = async () => {
                if (!input.files || input.files.length === 0) {
                    return finish({ ok: false, canceled: true });
                }
                const vHandle = WebAdapter.buildVirtualDirHandle(input.files);
                if (!vHandle) return finish({ ok: false, error: WebAdapter._t('errParseFolderFailed', '無法解析所選的資料夾內容。') });
                const res = await this.loadFromHandle(vHandle);
                finish(res);
            };
            window.addEventListener('focus', onWindowFocus);
            input.click();
        });
    }

    async openProjectFolder() {
        // 通道 1：瀏覽器支援原生 File System Access API（Chrome / Edge / 開啟 flag 的 Brave）
        if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
            try {
                const handle = await window.showDirectoryPicker({ mode: 'read' });
                const res = await this.loadFromHandle(handle);
                if (res.ok) await this.saveLastHandle(handle);
                return res;
            } catch (err) {
                if (err && err.name === 'AbortError') return { ok: false, canceled: true };
                console.error('[WebAdapter] 選擇專案目錄失敗:', err);
                return { ok: false, error: WebAdapter._t('errReadProjectFailed', '專案目錄讀取失敗，請確認選擇的是 RPG Maker MZ 專案根目錄。') };
            }
        }

        // 通道 2：預設 Brave 在本機執行 start.bat / server.js 時，優先走本機唯讀橋接（免上傳警告＋可重載＋可續開）
        const localStatus = (this._localApiAvailable === null)
            ? await this._checkLocalServer()
            : (this._localApiAvailable ? { ok: true } : null);

        if (localStatus) {
            try {
                const pickRes = await fetch('/api/local/pick-folder', { method: 'POST' });
                const pickData = await pickRes.json();
                if (pickData.canceled) {
                    if (!pickData.unsupported) return { ok: false, canceled: true };
                    // 若非 Windows 平台不支援系統選取盒，繼續往下退回 webkitdirectory
                } else if (pickData.ok && pickData.projectName) {
                    const localHandle = WebAdapter.buildLocalServerHandle(pickData.projectName, '');
                    return await this.loadFromHandle(localHandle);
                } else if (pickData.error) {
                    return { ok: false, error: pickData.error };
                }
            } catch (e) {
                console.warn('[WebAdapter] 本機選取對話框失敗，自動切換瀏覽器資料夾選取:', e);
            }
        }

        // 通道 3：純前端 <input webkitdirectory> 降級（Brave 線上版也能直接用！）
        return await this._pickViaWebkitDirectory();
    }

    async reopenSavedProject() {
        // 優先嘗試 IndexedDB 儲存的原生 DirectoryHandle
        if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
            const handle = await this.getSavedHandle();
            if (handle) {
                try {
                    let perm = await handle.queryPermission({ mode: 'read' });
                    if (perm !== 'granted') {
                        perm = await handle.requestPermission({ mode: 'read' });
                    }
                    if (perm !== 'granted') {
                        return { ok: false, canceled: true, error: WebAdapter._t('errPermissionDenied', '未授權讀取資料夾。') };
                    }
                    return await this.loadFromHandle(handle);
                } catch (err) {
                    console.error('[WebAdapter] 續開上次專案失敗:', err);
                    return { ok: false, error: WebAdapter._t('errReopenFailed', '上次的資料夾已移動或無法存取，請重新選擇專案目錄。') };
                }
            }
        }

        // 本機 server.js 記憶的上次資料夾（本地 Brave 一鍵秒開免授權！）
        const localStatus = await this._checkLocalServer();
        if (localStatus && localStatus.hasSaved && localStatus.projectName) {
            const localHandle = WebAdapter.buildLocalServerHandle(localStatus.projectName, '');
            return await this.loadFromHandle(localHandle);
        }

        return { ok: false, error: WebAdapter._t('errNoSavedProject', '沒有找到上次開啟的專案紀錄。') };
    }

    async reloadCurrentProject() {
        if (!this.dirHandle) return { ok: false, error: WebAdapter._t('errNoProjectLoaded', '尚未載入任何專案。') };
        if (this.dirHandle.isLocalServer && typeof this.dirHandle._resetEntryCache === 'function') {
            this.dirHandle._resetEntryCache();
        }
        // 若是線上版 Brave 透過 webkitdirectory 載入，瀏覽器安全機制不允許背景重讀新檔案，直接引導重選資料夾
        if (this.dirHandle.isVirtual) {
            return await this._pickViaWebkitDirectory();
        }
        return await this.loadFromHandle(this.dirHandle);
    }

    async loadFromHandle(dirHandle, overrideConfig = null) {
        this.dirHandle = dirHandle;
        this.projectName = dirHandle.name || '專案';
        this.clearCaches();

        // 1. 嘗試讀取專案根目錄的 cpm_config.json（可選）
        this.projectFileConfig = null;
        try {
            const cfgHandle = await dirHandle.getFileHandle('cpm_config.json');
            const cfgFile = await cfgHandle.getFile();
            this.projectFileConfig = JSON.parse(await cfgFile.text());
        } catch (e) {
            this.projectFileConfig = null;
        }

        // 2. 嘗試讀取 js/plugins.js
        let pluginsJsText = '';
        try {
            const jsDir = await dirHandle.getDirectoryHandle('js');
            const pluginsHandle = await jsDir.getFileHandle('plugins.js');
            const pluginsFile = await pluginsHandle.getFile();
            pluginsJsText = await pluginsFile.text();
        } catch (e) {
            pluginsJsText = '';
        }
        this.hasParsedPlugins = !!this.core.parsePluginsJsData(pluginsJsText);

        // 3. 定位 pictures 目錄（img/pictures → pictures）
        this.picturesDirHandle = null;
        try {
            const imgDir = await dirHandle.getDirectoryHandle('img');
            this.picturesDirHandle = await imgDir.getDirectoryHandle('pictures');
        } catch (e) {
            try {
                this.picturesDirHandle = await dirHandle.getDirectoryHandle('pictures');
            } catch (err) {
                console.warn('[WebAdapter] 找不到 img/pictures 或 pictures 資料夾');
            }
        }

        // 4. 建立 pictures 頂層索引（支援快速多圖集聚合與立繪組 41 跳號）
        await this._buildPicturesIndex();

        // 5. 決定本次套用的設定檔（尊重上次記憶的匯入設定或切換選擇）
        const store = this._getProjectProfileStore(this.projectName);
        let customConfig = null;
        let isImported = false;
        let importedName = '';

        if (overrideConfig) {
            customConfig = overrideConfig;
            this.activeProfileId = this.activeProfileId || 'project_file';
        } else if (store.activeId === 'plugins' && this.hasParsedPlugins) {
            customConfig = null;
            this.activeProfileId = 'plugins';
        } else if (store.activeId && store.imported && store.imported[store.activeId]) {
            customConfig = store.imported[store.activeId].config;
            importedName = store.imported[store.activeId].name || 'cpm_config.json';
            this.activeProfileId = store.activeId;
            isImported = true;
        } else if (this.projectFileConfig) {
            customConfig = this.projectFileConfig;
            this.activeProfileId = 'project_file';
        } else {
            customConfig = null;
            this.activeProfileId = 'plugins';
        }

        this.lastPluginsText = pluginsJsText;
        this.lastCustomConfig = customConfig;
        const loadRes = this.core.loadProjectConfig({ pluginsJsText, customConfig });
        if (!loadRes.ok) return loadRes;

        // 6. 預先掃描所有變數的有效跳號表
        await this.core.refreshAllValidValues();

        return {
            ok: true,
            projectName: this.projectName,
            source: isImported ? importedName : loadRes.source,
            imported: isImported,
            activeProfileId: this.activeProfileId,
            profiles: this.getAvailableProfiles(),
            layerCount: loadRes.layerCount,
            varCount: loadRes.varCount
        };
    }

    /** 匯入外部 cpm_config.json、自動記憶並立即套用到目前專案 */
    async applyImportedConfig(configObj, fileName = 'cpm_config.json') {
        if (!this.dirHandle) {
            return { ok: false, error: WebAdapter._t('errSelectProjectBeforeImport', '請先選擇 RPG Maker 專案目錄，再匯入設定檔。') };
        }
        const cleanName = String(fileName || 'cpm_config.json').trim() || 'cpm_config.json';
        const profileId = `imported:${cleanName}`;
        const store = this._getProjectProfileStore(this.projectName);
        store.imported[profileId] = {
            id: profileId,
            name: cleanName,
            config: configObj,
            updatedAt: Date.now()
        };
        store.activeId = profileId;
        this._saveProjectProfileStore(store, this.projectName);

        return await this.switchConfigProfile(profileId);
    }

    /* ---------------- pictures 目錄索引與資源讀取 ---------------- */

    async _buildPicturesIndex() {
        const files = new Map();
        const dirs = new Map();
        const names = [];
        if (this.picturesDirHandle) {
            try {
                for await (const [name, handle] of this.picturesDirHandle.entries()) {
                    const lower = name.toLowerCase();
                    if (handle.kind === 'file') {
                        files.set(lower, handle);
                        names.push(name);
                    } else if (handle.kind === 'directory') {
                        dirs.set(lower, handle);
                    }
                }
            } catch (e) {
                console.warn('[WebAdapter] 建立 pictures 索引失敗:', e);
            }
        }
        this.picturesIndex = { files, dirs, names };
    }

    async _resolveFileHandle(baseHandle, relativePath) {
        const parts = String(relativePath || '').replace(/\\/g, '/').split('/').filter(Boolean);
        if (!parts.length) throw new Error('empty path');
        let curr = baseHandle;
        for (let i = 0; i < parts.length - 1; i++) {
            curr = await curr.getDirectoryHandle(parts[i]);
        }
        return await curr.getFileHandle(parts[parts.length - 1]);
    }

    /** 供智慧跳號查詢立繪組（cha<數字>）清單 */
    async listGroupIds() {
        if (!this.picturesIndex) return [];
        const idSet = new Set();
        this.picturesIndex.names.forEach(name => {
            const m = name.match(/^cha(\d+)[a-z]?\.json$/i);
            if (m) idSet.add(Number(m[1]));
        });
        for (const dirLower of this.picturesIndex.dirs.keys()) {
            const m = dirLower.match(/^cha(\d+)$/i);
            if (m) idSet.add(Number(m[1]));
        }
        return Array.from(idSet).sort((a, b) => a - b);
    }

    /** 供智慧跳號查詢散圖子資料夾底下的檔案清單 */
    async listSubDirFiles(relativeDir) {
        if (!this.picturesDirHandle) return [];
        const norm = String(relativeDir || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
        if (this.subDirCache.has(norm)) return this.subDirCache.get(norm);

        const parts = norm.split('/').filter(Boolean);
        let curr = this.picturesDirHandle;
        try {
            for (const part of parts) {
                curr = await curr.getDirectoryHandle(part);
            }
            const out = [];
            for await (const [name, handle] of curr.entries()) {
                if (handle.kind === 'file') out.push(name);
            }
            this.subDirCache.set(norm, out);
            return out;
        } catch (e) {
            this.subDirCache.set(norm, []);
            return [];
        }
    }

    /**
     * 取得圖集 JSON（支援單一 cha525.json 與多圖集 cha525a.json, cha525b.json... 聚合）
     */
    async getAtlas(rootName) {
        if (!this.picturesDirHandle || !rootName || rootName === 'back') return null;
        if (this.jsonCache.has(rootName)) return this.jsonCache.get(rootName);

        const cleanName = String(rootName).replace(/\.json$/i, '');
        const idx = this.picturesIndex;

        // 模式 1：單一圖集
        const singleKey = `${cleanName}.json`.toLowerCase();
        if (idx && idx.files.has(singleKey)) {
            try {
                const file = await idx.files.get(singleKey).getFile();
                const data = JSON.parse(await file.text());
                const metaSheet = (data && data.meta && data.meta.image)
                    ? data.meta.image.replace(/\.png$/i, '')
                    : cleanName;
                if (data && data.frames) {
                    for (const k of Object.keys(data.frames)) {
                        data.frames[k]._sheetName = metaSheet;
                    }
                }
                this.jsonCache.set(rootName, data);
                return data;
            } catch (e) {
                console.error(`[WebAdapter] 單一圖集解析失敗 (${cleanName}):`, e);
                this.jsonCache.set(rootName, null);
                return null;
            }
        }

        // 模式 2：多圖集聚合（例如 cha525a.json, cha525b.json...）
        if (idx) {
            const subRegex = new RegExp(`^${WebAdapter.escapeRegExp(cleanName)}([a-z])\\.json$`, 'i');
            const subFiles = idx.names.filter(n => subRegex.test(n)).sort();
            if (subFiles.length > 0) {
                const combined = { frames: {} };
                for (const fname of subFiles) {
                    const subSheetName = fname.replace(/\.json$/i, '');
                    try {
                        const file = await idx.files.get(fname.toLowerCase()).getFile();
                        const parsed = JSON.parse(await file.text());
                        const sheetName = (parsed && parsed.meta && parsed.meta.image)
                            ? parsed.meta.image.replace(/\.png$/i, '')
                            : subSheetName;
                        if (parsed && parsed.frames) {
                            for (const [fk, fv] of Object.entries(parsed.frames)) {
                                fv._sheetName = sheetName;
                                combined.frames[fk] = fv;
                            }
                        }
                    } catch (err) {
                        console.error(`[WebAdapter] 多圖集解析失敗 (${fname}):`, err);
                    }
                }
                this.jsonCache.set(rootName, combined);
                return combined;
            }
        }

        this.jsonCache.set(rootName, null);
        return null;
    }

    /**
     * 取得圖片紋理（支援圖集 PNG、多層散圖路徑與本機直連 URL，並追蹤 ObjectURL 以便釋放）
     */
    async getImage(imagePath) {
        if (!this.picturesDirHandle || !imagePath) return null;
        if (this.imageCache.has(imagePath)) return this.imageCache.get(imagePath);

        const cleanPath = String(imagePath).replace(/\.png$/i, '');
        const promise = (async () => {
            const candidates = [`${cleanPath}.png`, cleanPath];
            for (const cand of candidates) {
                try {
                    let fileHandle = null;
                    if (!cand.includes('/') && this.picturesIndex && this.picturesIndex.files.has(cand.toLowerCase())) {
                        fileHandle = this.picturesIndex.files.get(cand.toLowerCase());
                    } else {
                        fileHandle = await this._resolveFileHandle(this.picturesDirHandle, cand);
                    }

                    let url = '';
                    if (fileHandle.directUrl) {
                        url = fileHandle.directUrl;
                    } else {
                        const file = await fileHandle.getFile();
                        url = URL.createObjectURL(file);
                        this.objectUrls.add(url);
                    }

                    const img = await new Promise((resolve) => {
                        const image = new Image();
                        image.onload = () => resolve(image);
                        image.onerror = () => resolve(null);
                        image.src = url;
                    });
                    if (img) return img;
                } catch (e) {
                    // 嘗試下一個候選路徑
                }
            }
            return null;
        })();

        this.imageCache.set(imagePath, promise);
        return promise;
    }
}

if (typeof window !== 'undefined') window.WebAdapter = WebAdapter;
if (typeof module !== 'undefined' && module.exports) module.exports = { WebAdapter };
