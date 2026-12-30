window.CHANGELOG_ENTRIES = window.CHANGELOG_ENTRIES || {};

window.CHANGELOG_ENTRIES["100"] = {
  tw: `
    <section>
      <h2>版本更新 v1.0 <span class="badge-ver">v1.0</span></h2>
      <div class="tip-box">
        <strong>統一指令入口與核心機能完備（重大更新）：</strong><br>
        本次 <code>v1.0</code> 導入統一分派器 <code>D_LogicCPM.js</code>，將所有 CPM 擴充指令收斂為一致的 <strong><code>DC_CPM(cmd, ...args)</code></strong>（非阻塞）與 <strong><code>this.DC_CPM(cmd, ...args)</code></strong>（阻塞），並補足「部位槽位旋轉（<code>D_LogicCPM_Rotate</code>）」與「原生圖片層級路由（<code>D_LogicCPM_Pic</code>）」。<br>
        ⚠️ <strong>載入順序提醒：</strong> <code>D_LogicCPM.js</code> 必須置於所有 <code>D_LogicCPM_*.js</code> 子模組之前。
      </div>
      <h3>更新項目列表：</h3>
      <ul>
        <li>
          <strong><code>D_LogicCPM.js</code> v2.0.0（新增統一指令分派器）：</strong>
          <ul>
            <li>所有 CPM 子模組改透過 <code>DC_CPM.register</code> / <code>registerBlock</code> 掛載，不再污染大量全域函式名稱。</li>
            <li><strong>阻塞指令（須加 <code>this.</code>）：</strong> <code>this.DC_CPM('preload', ...)</code>、<code>this.DC_CPM('frame', ...)</code>。</li>
            <li><strong>非阻塞背景指令：</strong> <code>loop</code>、<code>loopstop</code>、<code>move</code>、<code>movestop</code>、<code>shake</code>、<code>rot</code>、<code>route</code>、<code>routestop</code>（對非阻塞指令誤加 <code>this.</code> 也會自動安全轉發）。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Atlas.js</code> v2.4.0：</strong>
          <ul>
            <li>新增「幾何公告」（<code>_dcRestPX / _dcRestPY / _dcOffX / _dcOffY</code>），供旋轉模組正確補償切片偏移。</li>
            <li>完整內建鏡像翻轉支援與 <code>AtlasAnchorMode</code>，勿與舊版 <code>AtlasFilp</code> 同時載入。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Rotate.js</code> v1.0.0（新增槽位旋轉）：</strong>
          <ul>
            <li>直接對 CPM 部位槽位進行旋轉，不注入外來節點；支援 <code>spin</code>（持續自轉）、<code>stop</code>、<code>angle</code>、<code>center</code>（指定旋轉中心）、<code>clear</code>（<code>999</code> 全清）。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Pic.js</code> v2.0.0（新增原生圖片路由）：</strong>
          <ul>
            <li>使用「雙胞胎」機制將原生「顯示圖片」夾進 CPM 指定部位的上方／下方（<code>above / below</code>），支援 <code>screen / actor</code>、<code>keep</code>，並會寫入存檔自動還原。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Frame.js</code> v1.0.0 ＆ <code>D_LogicCPM_Move.js</code> v1.1.0 強化：</strong>
          <ul>
            <li>序列動畫新增區間簡寫展開：<code>'1-6'</code>、<code>'6-1'</code>、<code>'1-4, 7, 10-12'</code>、<code>'1-9:2'</code>。</li>
            <li>補間移動改用 <code>EaseOutQuad</code> 緩動曲線，支援 <code>DC_CPM('movestop', varId)</code> 中止（<code>999</code> 全停），外部改值時自動終止任務。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_Native_*</code> 系列獨立重整：</strong>
          <ul>
            <li>原 <code>D_LogicCPM_QuickSet</code> 更名為 <code>D_Native_Set.js</code> v1.1.0（保留 <code>DCsw</code> / <code>this.DCssw</code> / <code>DCvar</code> / <code>DCfill</code>），並搭配 <code>D_Native_Pic.js</code> 與 <code>D_Native_Macro.js</code>。</li>
          </ul>
        </li>
      </ul>
    </section>
  `,
  jp: `
    <section>
      <h2>アップデート履歴 v1.0 <span class="badge-ver">v1.0</span></h2>
      <div class="tip-box">
        <strong>統一コマンドディスパッチャ導入と機能拡充（メジャーアップデート）：</strong><br>
        <code>v1.0</code> では統一ディスパッチャ <code>D_LogicCPM.js</code> を導入し、すべての CPM 拡張コマンドを <strong><code>DC_CPM(cmd, ...args)</code></strong>（非待機）および <strong><code>this.DC_CPM(cmd, ...args)</code></strong>（待機）へ一本化しました。さらに「パーツスロット回転（<code>D_LogicCPM_Rotate</code>）」と「通常ピクチャの階層ルーティング（<code>D_LogicCPM_Pic</code>）」を追加しています。<br>
        ⚠️ <strong>プラグイン順序：</strong> <code>D_LogicCPM.js</code> はすべての <code>D_LogicCPM_*.js</code> より上に配置してください。
      </div>
      <h3>主な更新内容：</h3>
      <ul>
        <li>
          <strong><code>D_LogicCPM.js</code> v2.0.0（統一コマンド入口を新規追加）：</strong>
          <ul>
            <li>各サブモジュールは <code>DC_CPM.register</code> / <code>registerBlock</code> 経由で登録され、グローバル名前空間をクリーンに保ちます。</li>
            <li><strong>待機型コマンド（<code>this.</code> 必須）：</strong> <code>this.DC_CPM('preload', ...)</code>、<code>this.DC_CPM('frame', ...)</code>。</li>
            <li><strong>非待機コマンド：</strong> <code>loop</code>、<code>loopstop</code>、<code>move</code>、<code>movestop</code>、<code>shake</code>、<code>rot</code>、<code>route</code>、<code>routestop</code>（誤って <code>this.</code> を付けても自動転送）。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Atlas.js</code> v2.4.0：</strong>
          <ul>
            <li>回転補正用の幾何情報（<code>_dcRestPX / _dcRestPY / _dcOffX / _dcOffY</code>）をスプライトへ通知する仕組みを追加。</li>
            <li>ミラー反転と <code>AtlasAnchorMode</code> を完全内蔵（旧 <code>AtlasFilp</code> とは併用不可）。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Rotate.js</code> v1.0.0（新規：スロット回転）：</strong>
          <ul>
            <li>外部ノードを追加せず CPM パーツスロットを直接回転。<code>spin</code>、<code>stop</code>、<code>angle</code>、<code>center</code>（回転中心指定）、<code>clear</code>（<code>999</code> で全解除）に対応。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Pic.js</code> v2.0.0（新規：ピクチャ階層ルーティング）：</strong>
          <ul>
            <li>双子スプライト方式で通常の「ピクチャの表示」を CPM の指定パーツの上下（<code>above / below</code>）へ挟み込みます。<code>screen / actor</code>、<code>keep</code> に対応し、セーブデータへも自動保存されます。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Frame.js</code> v1.0.0 ＆ <code>D_LogicCPM_Move.js</code> v1.1.0 強化：</strong>
          <ul>
            <li>コマ送り配列の省略記法に対応：<code>'1-6'</code>、<code>'6-1'</code>、<code>'1-4, 7, 10-12'</code>、<code>'1-9:2'</code>。</li>
            <li>補間移動に <code>EaseOutQuad</code> イージングを採用し、<code>DC_CPM('movestop', varId)</code>（<code>999</code> 全停止）と外部変更時の自動停止に対応。</li>
          </ul>
        </li>
        <li>
          <strong><code>D_Native_*</code> シリーズの独立整理：</strong>
          <ul>
            <li>旧 <code>D_LogicCPM_QuickSet</code> を <code>D_Native_Set.js</code> v1.1.0 へ改名（<code>DCsw</code> / <code>this.DCssw</code> / <code>DCvar</code> / <code>DCfill</code> を維持）。<code>D_Native_Pic.js</code>・<code>D_Native_Macro.js</code> を同梱。</li>
          </ul>
        </li>
      </ul>
    </section>
  `,
  en: `
    <section>
      <h2>Changelog v1.0 <span class="badge-ver">v1.0</span></h2>
      <div class="tip-box">
        <strong>Unified Command Dispatcher &amp; Feature Complete Release (Major Update):</strong><br>
        <code>v1.0</code> introduces the unified dispatcher <code>D_LogicCPM.js</code>, consolidating all CPM extension commands into <strong><code>DC_CPM(cmd, ...args)</code></strong> (non-blocking) and <strong><code>this.DC_CPM(cmd, ...args)</code></strong> (blocking), while adding slot rotation (<code>D_LogicCPM_Rotate</code>) and native picture layer routing (<code>D_LogicCPM_Pic</code>).<br>
        ⚠️ <strong>Load Order:</strong> Place <code>D_LogicCPM.js</code> <strong>above</strong> all <code>D_LogicCPM_*.js</code> submodules.
      </div>
      <h3>Key Updates:</h3>
      <ul>
        <li>
          <strong><code>D_LogicCPM.js</code> v2.0.0 (New Unified Dispatcher):</strong>
          <ul>
            <li>Submodules register cleanly through <code>DC_CPM.register</code> / <code>registerBlock</code> instead of cluttering the global scope.</li>
            <li><strong>Blocking commands (use <code>this.</code>):</strong> <code>this.DC_CPM('preload', ...)</code>, <code>this.DC_CPM('frame', ...)</code>.</li>
            <li><strong>Non-blocking commands:</strong> <code>loop</code>, <code>loopstop</code>, <code>move</code>, <code>movestop</code>, <code>shake</code>, <code>rot</code>, <code>route</code>, <code>routestop</code> (safely forwarded even if prefixed with <code>this.</code>).</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Atlas.js</code> v2.4.0:</strong>
          <ul>
            <li>Publishes rest pivot and slice offset geometry (<code>_dcRestPX / _dcRestPY / _dcOffX / _dcOffY</code>) on sprites for accurate rotation compensation.</li>
            <li>Includes built-in mirror flip support and <code>AtlasAnchorMode</code> (do not load legacy <code>AtlasFilp</code> alongside it).</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Rotate.js</code> v1.0.0 (New Slot Rotation):</strong>
          <ul>
            <li>Rotates CPM layer slots directly without injecting extra nodes. Supports <code>spin</code>, <code>stop</code>, <code>angle</code>, <code>center</code>, and <code>clear</code> (<code>999</code> clears all).</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Pic.js</code> v2.0.0 (New Native Picture Routing):</strong>
          <ul>
            <li>Uses twin sprites to sandwich native Show Picture sprites above/below any CPM layer (<code>above / below</code>, <code>screen / actor</code>, <code>keep</code>), persisted automatically in save data.</li>
          </ul>
        </li>
        <li>
          <strong><code>D_LogicCPM_Frame.js</code> v1.0.0 &amp; <code>D_LogicCPM_Move.js</code> v1.1.0 Enhancements:</strong>
          <ul>
            <li>Frame sequence shorthand expansion: <code>'1-6'</code>, <code>'6-1'</code>, <code>'1-4, 7, 10-12'</code>, <code>'1-9:2'</code>.</li>
            <li><code>EaseOutQuad</code> smoothing for tween moves, plus <code>DC_CPM('movestop', varId)</code> (<code>999</code> stops all) and auto-cancel on external variable changes.</li>
          </ul>
        </li>
        <li>
          <strong><code>D_Native_*</code> Module Separation:</strong>
          <ul>
            <li>Renamed legacy <code>D_LogicCPM_QuickSet</code> to <code>D_Native_Set.js</code> v1.1.0 (<code>DCsw</code> / <code>this.DCssw</code> / <code>DCvar</code> / <code>DCfill</code>), alongside <code>D_Native_Pic.js</code> and <code>D_Native_Macro.js</code>.</li>
          </ul>
        </li>
      </ul>
    </section>
  `
};
