/**
 * RM 立繪預覽工具 — 獨立多語系字典（繁體中文 / English / 日本語）
 * 所有介面文字集中於此維護，新增語系只需於 I18N_DICT 擴充一組鍵值即可。
 */
const I18N_DICT = {
    zh: {
        htmlLang: 'zh-TW',
        pageTitle: 'RM 立繪預覽工具',
        brandSub: '立繪預覽',
        btnSelectProject: '📁 選擇專案',
        btnSelectProjectTitle: '選擇 RPG Maker MZ 專案根目錄（支援 Chrome / Edge / Brave）',
        btnReopenDefault: '↻ 續開上次',
        btnReopenWithName: '↻ 續開：{name}',
        btnReopenTitle: '開啟上次使用的專案',
        btnReload: '🔄 重載',
        btnReloadTitle: '重新讀取設定檔、圖集 JSON 與圖檔快取',
        btnExportConfig: '⬇ 匯出設定檔',
        btnExportConfigTitle: '匯出目前專案的 cpm_config.json（可自訂排序、名稱與分隔線，放回專案根目錄即可自動套用）',
        btnImportConfig: '⬆ 匯入設定',
        btnImportConfigTitle: '從本機匯入 cpm_config.json 立即套用預覽',
        langSelectTitle: '切換介面語言',
        statusNotLoaded: '尚未載入專案',
        statusLoadFailed: '載入失敗',
        statusLoaded: '專案：{name} · 來源：{source}',
        statusProjectOnly: '專案：{name}',
        sourceImportedSuffix: '（已匯入）',
        configSourceTitle: '切換此專案使用的設定來源（自動記憶，下次開啟沿用）',
        profilePlugins: 'plugins.js（外掛預設）',
        profileProjectFile: 'cpm_config.json（專案內建）',
        profileImportedPrefix: '📥 ',
        btnDeleteProfileTitle: '移除此已記憶的匯入設定',
        toastSwitchedProfile: '已切換設定來源：{name}',
        toastDeletedProfile: '已移除記憶設定：{name}',
        emptyHint: '請點擊上方「📁 選擇專案」開啟 RPG Maker MZ 專案根目錄',
        viewHeader: '視圖調整（拖曳平移／滾輪縮放）',
        btnResetView: '重置',
        labelScale: '縮放',
        labelOffsetX: '偏X',
        labelOffsetY: '偏Y',
        varFallbackPrefix: '變數_',
        varRowTooltip: '實際圖檔數：{count}\n+/- 可跳轉數值：{list}',
        codePlaceholder: '勾選左側變數後，將在此產生 DCvar({...}); 腳本',
        btnCopyScript: '複製腳本',
        btnDownloadTxt: '下載指令檔案 (.txt)',
        btnCopied: '已複製！',
        btnDownloadedTxt: '已下載 .txt',
        toastLoaded: '已載入 {name}（{source}）',
        toastReloaded: '已重新載入設定與圖檔快取',
        toastExported: '已下載 cpm_config.json（放回專案根目錄即可自動套用）',
        configNote: 'uiOrder 控制左側排序與名稱；插入 { "id": 0 } 可新增分隔線；name 結尾加 _ 會自動接上變數編號',
        toastImportJsonError: '設定檔 JSON 格式錯誤：{err}',
        errUnsupportedPicker: '目前瀏覽器不支援資料夾選取，請使用 Chrome / Edge / Brave 開啟。',
        errParseFolderFailed: '無法解析所選的資料夾內容。',
        errReadProjectFailed: '專案目錄讀取失敗，請確認選擇的是 RPG Maker MZ 專案根目錄。',
        errPermissionDenied: '未授權讀取資料夾。',
        errReopenFailed: '上次的資料夾已移動或無法存取，請重新選擇專案目錄。',
        errNoSavedProject: '沒有找到上次開啟的專案紀錄。',
        errNoProjectLoaded: '尚未載入任何專案。',
        errSelectProjectBeforeImport: '請先選擇 RPG Maker 專案目錄，再匯入設定檔。'
    },
    en: {
        htmlLang: 'en',
        pageTitle: 'RM Portrait Viewer',
        brandSub: 'Portrait Viewer',
        btnSelectProject: '📁 Open Project',
        btnSelectProjectTitle: 'Select RPG Maker MZ project root folder (Chrome / Edge / Brave)',
        btnReopenDefault: '↻ Reopen Last',
        btnReopenWithName: '↻ Reopen: {name}',
        btnReopenTitle: 'Reopen the last opened project',
        btnReload: '🔄 Reload',
        btnReloadTitle: 'Reload config, atlas JSONs, and image cache from disk',
        btnExportConfig: '⬇ Export Config',
        btnExportConfigTitle: 'Export cpm_config.json (customize order, names & dividers; place in project root to auto-apply)',
        btnImportConfig: '⬆ Import Config',
        btnImportConfigTitle: 'Import a local cpm_config.json and apply immediately',
        langSelectTitle: 'Switch UI language',
        statusNotLoaded: 'No project loaded',
        statusLoadFailed: 'Load failed',
        statusLoaded: 'Project: {name} · Source: {source}',
        statusProjectOnly: 'Project: {name}',
        sourceImportedSuffix: ' (Imported)',
        configSourceTitle: 'Switch active config source for this project (remembered for next time)',
        profilePlugins: 'plugins.js (Plugin Default)',
        profileProjectFile: 'cpm_config.json (Project Root)',
        profileImportedPrefix: '📥 ',
        btnDeleteProfileTitle: 'Remove this saved imported config',
        toastSwitchedProfile: 'Switched config source: {name}',
        toastDeletedProfile: 'Removed saved config: {name}',
        emptyHint: 'Click "📁 Open Project" above to select your RPG Maker MZ project root folder.',
        viewHeader: 'View (Drag to Pan / Wheel to Zoom)',
        btnResetView: 'Reset',
        labelScale: 'Zoom',
        labelOffsetX: 'Off X',
        labelOffsetY: 'Off Y',
        varFallbackPrefix: 'Var_',
        varRowTooltip: 'Available frames: {count}\n+/- step values: {list}',
        codePlaceholder: 'Check variables on the left to generate DCvar({...}); script here.',
        btnCopyScript: 'Copy Script',
        btnDownloadTxt: 'Download Script (.txt)',
        btnCopied: 'Copied!',
        btnDownloadedTxt: 'Downloaded .txt',
        toastLoaded: 'Loaded {name} ({source})',
        toastReloaded: 'Reloaded config and image cache',
        toastExported: 'Downloaded cpm_config.json (place in project root to auto-apply)',
        configNote: 'uiOrder sets sidebar order & labels; add { "id": 0 } for a divider; trailing _ in name appends variable ID',
        toastImportJsonError: 'Invalid config JSON: {err}',
        errUnsupportedPicker: 'Folder selection is not supported in this browser. Please use Chrome, Edge, or Brave.',
        errParseFolderFailed: 'Failed to parse the selected folder.',
        errReadProjectFailed: 'Failed to read project folder. Please select the RPG Maker MZ project root.',
        errPermissionDenied: 'Folder read permission was denied.',
        errReopenFailed: 'The previous folder was moved or is inaccessible. Please select it again.',
        errNoSavedProject: 'No previously opened project found.',
        errNoProjectLoaded: 'No project is currently loaded.',
        errSelectProjectBeforeImport: 'Please open an RPG Maker project folder before importing a config file.'
    },
    ja: {
        htmlLang: 'ja',
        pageTitle: 'RM 立ち絵プレビュー',
        brandSub: '立ち絵プレビュー',
        btnSelectProject: '📁 プロジェクトを開く',
        btnSelectProjectTitle: 'RPG Maker MZ プロジェクトのルートフォルダを選択（Chrome / Edge / Brave 対応）',
        btnReopenDefault: '↻ 前回を再開',
        btnReopenWithName: '↻ 再開：{name}',
        btnReopenTitle: '前回開いたプロジェクトをもう一度開く',
        btnReload: '🔄 再読込',
        btnReloadTitle: '設定ファイル・アトラス JSON・画像キャッシュを再読み込み',
        btnExportConfig: '⬇ 設定を出力',
        btnExportConfigTitle: 'cpm_config.json を出力（並び順・名称・区切り線を編集し、プロジェクト直下に置くと自動適用）',
        btnImportConfig: '⬆ 設定を読込',
        btnImportConfigTitle: 'ローカルの cpm_config.json を読み込んで即座に反映',
        langSelectTitle: '表示言語を切り替え',
        statusNotLoaded: 'プロジェクト未読込',
        statusLoadFailed: '読込失敗',
        statusLoaded: 'プロジェクト：{name} · ソース：{source}',
        statusProjectOnly: 'プロジェクト：{name}',
        sourceImportedSuffix: '（インポート済）',
        configSourceTitle: 'このプロジェクトの設定ソースを切替（次回も自動記憶）',
        profilePlugins: 'plugins.js（プラグイン既定）',
        profileProjectFile: 'cpm_config.json（プロジェクト内）',
        profileImportedPrefix: '📥 ',
        btnDeleteProfileTitle: '保存済みのインポート設定を削除',
        toastSwitchedProfile: '設定ソースを切り替えました：{name}',
        toastDeletedProfile: '保存設定を削除しました：{name}',
        emptyHint: '上の「📁 プロジェクトを開く」をクリックして RPG Maker MZ のプロジェクトフォルダを選択してください。',
        viewHeader: '表示調整（ドラッグ移動／ホイール拡大）',
        btnResetView: 'リセット',
        labelScale: '拡大',
        labelOffsetX: '位置X',
        labelOffsetY: '位置Y',
        varFallbackPrefix: '変数_',
        varRowTooltip: '画像数：{count}\n+/- 切替値：{list}',
        codePlaceholder: '左側の変数にチェックを入れると、ここに DCvar({...}); スクリプトが生成されます。',
        btnCopyScript: 'スクリプトをコピー',
        btnDownloadTxt: 'スクリプトを保存 (.txt)',
        btnCopied: 'コピーしました！',
        btnDownloadedTxt: '.txt を保存しました',
        toastLoaded: '{name} を読み込みました（{source}）',
        toastReloaded: '設定と画像キャッシュを再読み込みしました',
        toastExported: 'cpm_config.json を保存しました（プロジェクト直下に置くと自動適用されます）',
        configNote: 'uiOrder で並び順と名称を設定；{ "id": 0 } を入れると区切り線；name 末尾の _ で変数番号を自動付与',
        toastImportJsonError: '設定ファイルの JSON 形式が不正です：{err}',
        errUnsupportedPicker: 'このブラウザはフォルダ選択に対応していません。Chrome / Edge / Brave をご使用ください。',
        errParseFolderFailed: '選択したフォルダの内容を解析できませんでした。',
        errReadProjectFailed: 'プロジェクトフォルダの読み込みに失敗しました。RPG Maker MZ のルートフォルダを選択してください。',
        errPermissionDenied: 'フォルダの読み取り権限が許可されませんでした。',
        errReopenFailed: '前回のフォルダが見つからないかアクセスできません。もう一度選択してください。',
        errNoSavedProject: '前回開いたプロジェクトの履歴がありません。',
        errNoProjectLoaded: 'プロジェクトが読み込まれていません。',
        errSelectProjectBeforeImport: '先に RPG Maker プロジェクトフォルダを開いてから設定ファイルを読み込んでください。'
    }
};

class CPMI18n {
    constructor(storageKey = 'rm_cpmview_lang') {
        this.storageKey = storageKey;
        this.lang = this._detectInitialLang();
    }

    _detectInitialLang() {
        try {
            if (typeof localStorage !== 'undefined') {
                const saved = localStorage.getItem(this.storageKey);
                if (saved && I18N_DICT[saved]) return saved;
            }
        } catch (e) { /* ignore */ }

        if (typeof navigator !== 'undefined' && navigator.language) {
            const nav = navigator.language.toLowerCase();
            if (nav.startsWith('ja')) return 'ja';
            if (nav.startsWith('en')) return 'en';
        }
        return 'zh';
    }

    setLang(lang) {
        if (!I18N_DICT[lang]) return false;
        this.lang = lang;
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(this.storageKey, lang);
            }
        } catch (e) { /* ignore */ }
        this.applyToDOM();
        return true;
    }

    t(key, params = null) {
        const table = I18N_DICT[this.lang] || I18N_DICT.zh;
        let text = Object.prototype.hasOwnProperty.call(table, key)
            ? table[key]
            : (I18N_DICT.zh[key] || key);
        if (params && typeof params === 'object') {
            for (const [k, v] of Object.entries(params)) {
                text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
            }
        }
        return text;
    }

    applyToDOM(root = typeof document !== 'undefined' ? document : null) {
        if (!root) return;
        if (typeof document !== 'undefined') {
            document.documentElement.lang = this.t('htmlLang');
            document.title = this.t('pageTitle');
        }
        root.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = this.t(el.dataset.i18n);
        });
        root.querySelectorAll('[data-i18n-title]').forEach(el => {
            el.title = this.t(el.dataset.i18nTitle);
        });
        root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            el.placeholder = this.t(el.dataset.i18nPlaceholder);
        });
    }
}

const i18nInstance = new CPMI18n();
if (typeof window !== 'undefined') {
    window.I18N_DICT = I18N_DICT;
    window.CPMI18n = CPMI18n;
    window.cpmI18n = i18nInstance;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { I18N_DICT, CPMI18n, cpmI18n: i18nInstance };
}
