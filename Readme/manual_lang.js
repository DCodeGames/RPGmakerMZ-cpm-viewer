window.MANUAL_LANG = {
  jp: {
    back_portal: "← 入口へ戻る / Back to Portal",
    dep_prefix: "本システムは CPM (CharacterPictureManager) を基盤として動作します。配布元：",
    dep_link: "トリアコンタンのRPGツクールMV / MZ プラグイン報告所",
    s1_title: "システム仕様とコアメリット",
    s1_support_box: "<strong>サポート機能サマリー：</strong><br>単一アトラスおよびマルチテクスチャ自動結合（<code>cha10a</code>、<code>cha10b</code>...）、水平ミラー反転時の自動座標復元、ステートマシンによる非同期チラつき防止、レイヤー個別シェイク・コマ送りアニメーションに対応しています。<br>※ 動作環境制限や非対応機能については <a href=\"warning.html\">制限事項・警告</a> をご確認ください。",
    s1_why_title: "Atlas（テクスチャアトラス）を導入するメリット",
    s1_why_1: "<strong>ワークフローと素材更新の大幅な簡略化：</strong>画像の手動トリミングや大量のリネーム作業を解消します。",
    s1_why_2: "<strong>メモリ・キャッシュ消費を約 7 割削減：</strong>従来方式では原点位置を揃えるため同サイズの巨大キャンバスで出力し、無効な透明ピクセルがキャッシュを圧迫して Lag の原因になっていました。Atlas 方式は JSON の座標情報をもとに有効ピクセルのみを合成するため、極めて低い負荷でリッチな差分表現が可能です。",
    s1_why_3: "<strong>レイヤー切り替えの管理効率化：</strong>ツクールMZ上での大量レイヤー管理の負担を軽減し、CPM ネイティブの変数指定機能と連動して高速な切り替えを実現します。",
    s2_title: "L1. CPM 動的ファイル名設定",
    s2_desc: "CPM のパス指定は絶対的であり、Atlas 方式もこの仕組みを基盤として動作します。動的パスの指定規則は以下の通りです：",
    s2_img_cap: "図 L1：CPM プラグインパラメータにおける動的パス設定",
    s2_li_1: "<code>cha{variable:41}</code>：Atlas 画像ファイル名に対応（例：変数 41 が 1 の場合、画像は <code>cha1.png</code>。分割時は <code>cha1a</code>、<code>cha1b</code>... を自動結合）。",
    s2_li_2: "<code>body</code>：Atlas 内のフォルダレイヤー名。管理区分に応じて自由に変更可能です。",
    s2_li_3: "<code>45_{variable:45}</code>：Atlas 上で最終的に描画されるレイヤー名に対応します。",
    s2_tip: "<strong>なぜ「変数番号_値」（例：45_{var}）という命名規則にするのか？</strong><br>前髪と後ろ髪を同じ <code>hair</code> フォルダに配置する場合、単純に <code>1.png</code> 等と命名すると名前が衝突します。「変数番号＝固定レイヤー」として命名（例：前髪 <code>45_1.png</code>、後ろ髪 <code>46_1.png</code>）することで、レイヤーを細かく分類しない場合でもファイル名の重複を完全に回避できます。",
    s3_title: "L2. D_LogicCPM_Atlas コア設定とパラメータ",
    s3_img_cap: "図 L2：Atlas コアパラメータ設定",
    s3_li_1: "<strong>空白フレームコード（<code>BlankFrameCode</code>、デフォルト <code>999</code>）：</strong><br>レイヤー変数に指定コードが代入されると、ディスク I/O チェックを即座にスキップし、追加スイッチを消費せずレイヤーを非表示化します。カンマ区切りで複数指定可能（例：<code>999</code> や <code>-1</code> や <code>999,-1</code>）。※ 通常の差分番号との競合を防ぐため、<strong><code>0</code> および <code>1</code> の設定は禁止</strong>されています。",
    s3_li_2: "<strong>図集基準点モード（<code>AtlasAnchorMode</code>）：</strong><br><code>topleft</code>（初期値）：キャンバス左上を指定座標（X, Y）に合わせ、反転時はその場でミラー反転します。<br><code>cpm</code>：CPM 標準の Origin 基準点を再現し、同一キャンバスサイズ下でアトラスと通常画像の座標を完全一致させます。（※ 用途が異なるため通常画像のキャンバスを無理に拡大すると逆最適化になります。それぞれの仕様に合わせて初期座標を設定することを推奨します。）",
    s3_li_3: "<strong>マルチテクスチャ自動結合とプリロード（<code>this.DC_CPM('preload', ...)</code>）：</strong><br>差分が 1 枚の上限を超える場合は <code>cha10a</code>、<code>cha10b</code>... へ連番分割でき、CPM 側は従来通り <code>cha10/パーツパス</code> のままで動作します。演出前に <code>this.DC_CPM('preload', 'cha10');</code> を呼ぶと関連全テクスチャの <code>ready</code> 完了まで待機し、表示遅延を防ぎます。",
    s3_li_4: "<strong>ミラー反転サポート：</strong><br>CPM の反転スイッチ（<code>MirrorSwitch</code> / <code>SceneMirrorSwitch</code>）を直接監視し、JSON の <code>sourceSize</code> を基準に <code>pivot</code> を動的計算するため、手動の座標補正値は不要です。",
    s4_title: "L3. DC_CPM 統一コマンド入口（CPM 拡張シリーズ）",
    s4_api_warn: "<strong>⚠ API 大幅刷新のお知らせ（v1.0）：</strong>本バージョンではスクリプト API を大幅に再設計し、すべての CPM 拡張機能を <code>DC_CPM</code>（非待機）と <code>this.DC_CPM</code>（待機）の統一入口へ集約しました。<strong><code>D_LogicCPM.js</code> はすべての <code>D_LogicCPM_*.js</code> より上に配置してください。</strong>",
    s4_all_title: "DC_CPM — Atlas 汎用エントリ（使用可能コマンド一覧）",
    s4_cheatsheet: `// 待機コマンド（this. 必須）
'preload'   = データの事前読込
'frame'     = 待機型コマ送りアニメ

// 非待機コマンド（グローバル呼び出し）
'loop'      = 背景ループアニメ
'loopstop'  = 背景ループ停止
'move'      = 変数補間移動
'movestop'  = 補間移動停止
'shake'     = レイヤー個別シェイク
'rot'       = パーツスロット回転
'route'     = 通常ピクチャ階層ルーティング
'routestop' = ピクチャルート解除`,
    s4_atlas_title: "D_LogicCPM_Atlas",
    s4_atlas_desc: "<strong>アトラス事前読込：</strong><code>this.DC_CPM('preload', 'cha10', 'cha11');</code><br>1 つ以上のフォルダ／アトラス接頭辞を指定できます（<code>cha10a</code>、<code>cha10b</code>... を自動結合）。関連テクスチャが <code>ready</code> になるまでイベントを待機させます。",
    s4_shake_title: "D_LogicCPM_Shake",
    s4_shake_desc: "<strong>個別シェイク：</strong><code>DC_CPM('shake', target, power, speed, duration, rotation);</code><ul><li><code>target</code>：アクターID（数値）または文字列（<code>'3'</code>、<code>'hair'</code>、<code>'3:hair'</code>、<code>'3,npc,5:back'</code>）。</li><li><code>power</code>：揺れの強さ（初期値 <code>5</code>）。</li><li><code>speed</code>：揺れの速度（初期値 <code>8</code>）。</li><li><code>duration</code>：継続フレーム数（初期値 <code>30</code>）。</li><li><code>rotation</code>：揺れの角度 <code>0~360</code>（初期値 <code>0</code>）。</li></ul>",
    s4_frame_title: "D_LogicCPM_Frame",
    s4_frame_desc: "配列 <code>frames</code> は<strong>範囲省略記法</strong>に対応：<code>[1,2,3]</code>、<code>'1-6'</code>、<code>'6-1'</code>、<code>'1-4, 7, 10-12'</code>、<code>'1-9:2'</code>（ステップ 2）。<ul><li><strong>待機型コマ送り：</strong><code>this.DC_CPM('frame', vId, frames, waitTime, cycles, autoClear);</code><br><code>vId</code> 変数ID｜<code>waitTime</code> 各フレーム待機｜<code>cycles</code> 回数（初期値 <code>1</code>／<code>0</code> 無限）｜<code>autoClear</code> 終了時リセット（初期値 <code>false</code>）。</li><li><strong>背景ループ：</strong><code>DC_CPM('loop', vId, frames, waitTime, mode, cycles, endVal);</code><br><code>mode</code>：<code>'fw'</code> 順再生（初期値）／<code>'pp'</code> 往復｜<code>cycles</code>：初期値 <code>0</code> 無限｜<code>endVal</code>：終了時の値（初期値 <code>null</code>）。</li><li><strong>ループ停止：</strong><code>DC_CPM('loopstop', target, resetVal);</code><br><code>target</code>：変数ID または <code>999</code> 全停止｜<code>resetVal</code>：強制再設定値（初期値 <code>null</code>）。マップ切替時に自動解除。</li></ul>",
    s4_move_title: "D_LogicCPM_Move",
    s4_move_desc: "<code>EaseOutQuad</code> イージングによる変数補間。外部から変数を変更すると自動で補間を停止します。<ul><li><strong>補間開始：</strong><code>DC_CPM('move', '1:=800, 2:+50', 60);</code><br><code>=</code> 絶対値・<code>+</code>/<code>-</code> 相対値、カンマ区切りで複数同時指定可。<code>duration</code> はフレーム数（<code>0</code> で即時移動）。</li><li><strong>補間停止：</strong><code>DC_CPM('movestop', varId);</code>（<code>999</code> で全停止）。</li></ul>",
    s4_rot_title: "D_LogicCPM_Rotate",
    s4_rot_desc: "外部ノードを追加せず CPM スロットを直接回転（非セーブ・ロード時に自動クリア）。<br><code>target</code>：<code>'gear'</code>（全アクター）／<code>'2:gear'</code>（アクター2のみ）／<code>'gear,wheel'</code>（複数）。<em>※ 純粋な数値はパーツ名として扱われます。</em><ul><li><code>DC_CPM('rot', 'spin', target, speed);</code> — 連続回転（度／フレーム、正＝時計回り・負＝反時計回り）。</li><li><code>DC_CPM('rot', 'stop', target);</code> — 現在の角度で停止。</li><li><code>DC_CPM('rot', 'angle', target, deg);</code> — 角度を直接指定（回転速度は維持）。</li><li><code>DC_CPM('rot', 'center', target, x, y);</code> — 回転中心を指定（元キャンバス座標）。省略時はスライス中心へ戻す。</li><li><code>DC_CPM('rot', 'clear', target);</code> — 角度と状態を初期化（<code>999</code> で全解除）。</li></ul>",
    s4_pic_title: "D_LogicCPM_Pic",
    s4_pic_desc: "双子スプライト方式で通常の「ピクチャの表示／移動／回転／色調／消去」を CPM 指定パーツの上下に挟み込みます（セーブデータへ保存）。<ul><li><strong>ルーティング設定：</strong><code>DC_CPM('route', picId, anchor, ...opts);</code><br><code>picId</code>：ピクチャ番号｜<code>anchor</code>：CPM 項目名（例：<code>'前髮'</code>・<code>'2:眼睛'</code>）<br><code>opts</code>（順不同・省略可）：<code>above</code> 上側（初期値）／<code>below</code> 下側｜<code>screen</code> 画面座標（初期値）／<code>actor</code> アクター基準｜<code>keep</code> 消去後もルート維持。</li><li><strong>ルーティング解除：</strong><code>DC_CPM('routestop', target);</code>（ピクチャ番号、または <code>999</code> で全解除）。</li></ul>",
    s5_native_title: "L4. D_Native ネイティブコマンドシリーズ（CPM 非依存）",
    s5_native_intro: "RPG Maker MZ 標準のスイッチ・変数・マクロ・ピクチャを強化するシリーズです。アンダーバーなしの命名で DC_CPM と明確に区別されます。",
    s5_set_title: "D_Native_Set（スイッチ・変数一括操作）",
    s5_set_sw: "<code>DCsw(10, -11, 'presetKey')</code>：スイッチ操作（正数 ON・負数 OFF、マクロ識別子対応）。",
    s5_set_ssw: "<code>this.DCssw('A', '-B')</code>：セルフスイッチ（現在のイベント）。<code>this.DCssw([10], 'A')</code> や <code>this.DCssw([19, 10], 'A')</code> も指定可能。",
    s5_set_var: "<code>DCvar({ 21: 100, 22: 'v3', 23: [1, 2, 3] })</code>：変数操作（固定値・<code>'v3'</code> 変数参照・配列ランダム抽選・<code>DCvar('presetKey')</code> マクロ呼び出し）。",
    s5_set_fill: "<code>DCfill(999, 62, 63, 64)</code>：同一の値を複数変数へ一括代入。",
    s5_macro_title: "D_Native_Macro（グローバルプリセット庫）",
    s5_macro_desc: "<code>window.DC_SETS</code> を集中管理。パラメータ <code>PresetList</code> での GUI 設定、または <code>DC_registerMacro('pose_a', { variables: '21:800, 22:-400', switches: [12] });</code> による動的登録に対応（関数も可）。",
    s5_pic_title: "D_Native_Pic — DCpic 通常ピクチャ統合制御",
    s5_pic_intro: "標準の <code>Game_Picture</code> にコマ送りループと往復移動を追加（同一 <code>picId</code> でアニメ／移動／フェードを並列実行可。ニューゲーム・ロード時に自動クリア）：",
    s5_pic_overview: `'loop'     → DCpic('loop', picId, x, y, size, aniId, frames, waitTime, mode, cycles)
'loopstop' → DCpic('loopstop', target, fadeTime, onComplete)
'move'     → DCpic('move', picId, [sx, sy], [ex, ey], duration, easing, cycles)
'movestop' → DCpic('movestop', target, fadeTime, onComplete)`,
    s5_pic_loop: "<strong>コマ送りループ（<code>'loop'</code>）：</strong>パス固定 <code>img/pictures/picloop/{aniId}/{frame}.png</code>。<br><code>x / y / size</code> は数値または <code>'v23'</code>（<code>size</code> 初期値 <code>100</code>）｜<code>frames</code> は配列・省略記法（<code>'1-6'</code>、<code>'1-4, 7'</code>、<code>'1-9:2'</code>）｜<code>mode</code>：<code>'fw'</code> 順再生（初期値）／<code>'pp'</code> 往復｜<code>cycles</code>：<code>0</code> 無限。",
    s5_pic_loopstop: "<strong>ループ停止（<code>'loopstop'</code>）：</strong><code>target</code> 正数＝停止して画像維持、負数＝停止して消去（<code>999</code> 全維持／<code>-999</code> 全消去）。負数かつ <code>fadeTime &gt; 0</code> でフェードアウト後に消去し <code>onComplete</code> を実行。",
    s5_pic_move: "<strong>往復移動（<code>'move'</code>）：</strong><code>[sx, sy]</code> 始点・<code>[ex, ey]</code> 終点（数値または <code>'v23'</code>）；<code>duration</code> 片道フレーム数；<code>easing</code>：<code>'='</code> 線形／<code>'i'</code> イーズイン／<code>'o'</code> イーズアウト／<code>'io'</code> イーズインアウト（初期値）；<code>cycles</code>：<code>0</code> 無限。稼働中に再呼び出しすると折り返し時に新パラメータを適用。",
    s5_pic_movestop: "<strong>移動停止（<code>'movestop'</code>）：</strong><code>target</code>・<code>fadeTime</code>・<code>onComplete</code> の規則は <code>'loopstop'</code> と同じ（正数維持・負数消去・<code>999 / -999</code> 全体）。",
    s5_title: "L5. Aseprite 出力仕様",
    s5_desc: "サンプルプロジェクト内の Aseprite テンプレートを参照し、スプライトシート出力時は以下のパラメータに従ってください：",
    s5_img_cap: "図 L3：Aseprite スプライトシート出力設定",
    s5_li_1: "<strong>境界のパディング（Border Padding）＆パディング（Spacing）：</strong><code>2 〜 4 px</code> を指定し、非整数倍の拡大縮小時に発生する境界ピクセル滲みを防止します。",
    s5_li_2: "<strong>項目のファイル名（Item Filename）：</strong>必ず <code>{group}/{layer}</code> と記述し、JSON 内のパス階層を CPM の動的ファイル名と一致させてください。",
    s5_li_3: "<strong>出力形式と回転制限：</strong>JSON 形式は <code>Hash</code>（オブジェクト形式）を選択し、スプライトの回転（Rotate）は必ず<strong>オフ</strong>にしてください。"
  },
  en: {
    back_portal: "← Back to Portal",
    dep_prefix: "This system operates on top of CPM (CharacterPictureManager). Original source: ",
    dep_link: "Triacontane's RPG Maker MV / MZ Plugin Depot",
    s1_title: "Specifications & Core Benefits",
    s1_support_box: "<strong>Supported Features Summary:</strong><br>Supports single sheets and automatic multi-texture aggregation (<code>cha10a</code>, <code>cha10b</code>...), automatic coordinate restoration for horizontal mirror flips, state-machine async glitch prevention, independent layer shaking, and frame-by-frame animations.<br>* For platform limits and unsupported features, please check <a href=\"warning.html\">Limits &amp; Warnings</a>.",
    s1_why_title: "Why Use the Atlas System?",
    s1_why_1: "<strong>Streamlined Workflow &amp; Updates:</strong> Eliminates manual image slicing and mass file renaming.",
    s1_why_2: "<strong>~70% Reduction in Memory Cache:</strong> Traditional workflows export all layers at full canvas size to keep anchors aligned, wasting VRAM on empty transparent pixels and causing lag. The Atlas system stitches only valid pixels via JSON coordinates, drastically reducing overhead.",
    s1_why_3: "<strong>Flexible Layer Switching:</strong> Simplifies managing massive layer counts in RPG Maker MZ by pairing native CPM variable bindings with instant texture region swaps.",
    s2_title: "L1. CPM Dynamic File Path Configuration",
    s2_desc: "CPM file paths are absolute, and the Atlas system operates directly on top of them. The core dynamic path pattern is:",
    s2_img_cap: "Figure L1: CPM plugin parameters configured with dynamic layer paths",
    s2_li_1: "<code>cha{variable:41}</code>: Maps to the Atlas filename (e.g., if Variable 41 is 1, it loads <code>cha1.png</code>, or auto-aggregates <code>cha1a</code>, <code>cha1b</code>... if split).",
    s2_li_2: "<code>body</code>: Subfolder/layer group inside the Atlas, adaptable to your art structure.",
    s2_li_3: "<code>45_{variable:45}</code>: Maps to the specific layer key drawn from the Atlas.",
    s2_tip: "<strong>Why use the naming pattern \"VariableID_Value\" (e.g., 45_{var})?</strong><br>If front hair and back hair share the same <code>hair</code> folder, generic names like <code>1.png</code> cause collisions. Naming layers with \"Variable ID = Fixed Layer\" (e.g., <code>45_1.png</code> for front hair, <code>46_1.png</code> for back hair) guarantees globally unique identifiers.",
    s3_title: "L2. D_LogicCPM_Atlas Core & Parameters",
    s3_img_cap: "Figure L2: Atlas core parameter settings",
    s3_li_1: "<strong>Blank Frame Code (<code>BlankFrameCode</code>, Default: <code>999</code>):</strong><br>When a layer variable matches this token, the engine intercepts it, skips disk I/O, and hides the layer without consuming switches. Supports comma-separated tokens (e.g., <code>999</code>, <code>-1</code>, or <code>999,-1</code>). <strong><code>0</code> and <code>1</code> are prohibited</strong> to prevent collisions with standard variation indices.",
    s3_li_2: "<strong>Atlas Anchor Mode (<code>AtlasAnchorMode</code>):</strong><br><code>topleft</code> (Default): Aligns the canvas top-left corner to (X, Y) and flips in place when mirrored.<br><code>cpm</code>: Simulates CPM's native Origin anchor so atlas and loose files share identical coordinates under equal canvas sizes. (Note: Enlarging loose image canvases hurts performance; keep separate initial coordinates per asset type.)",
    s3_li_3: "<strong>Multi-Texture Aggregation &amp; Preload (<code>this.DC_CPM('preload', ...)</code>):</strong><br>Split large variation sets sequentially into <code>cha10a</code>, <code>cha10b</code>, <code>cha10c</code>... while keeping CPM paths unified as <code>cha10/part_path</code>. Calling <code>this.DC_CPM('preload', 'cha10');</code> blocks event execution until all associated textures reach <code>ready</code> state.",
    s3_li_4: "<strong>Mirror Flip Support:</strong><br>Directly reads CPM flip switches (<code>MirrorSwitch</code> / <code>SceneMirrorSwitch</code>) and calculates <code>pivot</code> dynamically using JSON <code>sourceSize</code>—no manual offset adjustments needed.",
    s4_title: "L3. DC_CPM Unified Command Entry (CPM Extensions)",
    s4_api_warn: "<strong>⚠ Major API Overhaul (v1.0):</strong> Script APIs have been refactored across the board, consolidating all CPM extensions under <code>DC_CPM</code> (non-blocking) and <code>this.DC_CPM</code> (blocking). <strong>Place <code>D_LogicCPM.js</code> above all <code>D_LogicCPM_*.js</code> submodules.</strong>",
    s4_all_title: "DC_CPM — Universal Atlas Entry (Command Overview)",
    s4_cheatsheet: `// Blocking commands (require this.)
'preload'   = Preload atlas textures
'frame'     = Blocking frame animation

// Non-blocking commands (global)
'loop'      = Persistent background loop
'loopstop'  = Stop background loop
'move'      = Variable smooth tween
'movestop'  = Stop variable tween
'shake'     = Layer-specific shake
'rot'       = Slot rotation
'route'     = Route native picture into layer
'routestop' = Clear picture route`,
    s4_atlas_title: "D_LogicCPM_Atlas",
    s4_atlas_desc: "<strong>Preload Atlas:</strong> <code>this.DC_CPM('preload', 'cha10', 'cha11');</code><br>Accepts one or more folder/atlas prefixes (auto-aggregates <code>cha10a</code>, <code>cha10b</code>...) and blocks until all textures reach <code>ready</code>.",
    s4_shake_title: "D_LogicCPM_Shake",
    s4_shake_desc: "<strong>Layer Shake:</strong> <code>DC_CPM('shake', target, power, speed, duration, rotation);</code><ul><li><code>target</code>: actor ID (number) or string (<code>'3'</code>, <code>'hair'</code>, <code>'3:hair'</code>, <code>'3,npc,5:back'</code>).</li><li><code>power</code>: shake strength (default <code>5</code>).</li><li><code>speed</code>: shake speed (default <code>8</code>).</li><li><code>duration</code>: frames (default <code>30</code>).</li><li><code>rotation</code>: angle <code>0~360</code> (default <code>0</code>).</li></ul>",
    s4_frame_title: "D_LogicCPM_Frame",
    s4_frame_desc: "<code>frames</code> supports arrays and <strong>range shorthand</strong>: <code>[1,2,3]</code>, <code>'1-6'</code>, <code>'6-1'</code>, <code>'1-4, 7, 10-12'</code>, <code>'1-9:2'</code> (step 2).<ul><li><strong>Blocking sequence:</strong> <code>this.DC_CPM('frame', vId, frames, waitTime, cycles, autoClear);</code><br><code>vId</code> variable ID | <code>waitTime</code> frames per step | <code>cycles</code> count (default <code>1</code>; <code>0</code> infinite) | <code>autoClear</code> reset temp index (default <code>false</code>).</li><li><strong>Background loop:</strong> <code>DC_CPM('loop', vId, frames, waitTime, mode, cycles, endVal);</code><br><code>mode</code>: <code>'fw'</code> forward (default) / <code>'pp'</code> ping-pong | <code>cycles</code>: default <code>0</code> infinite | <code>endVal</code>: resting value (default <code>null</code>).</li><li><strong>Stop loop:</strong> <code>DC_CPM('loopstop', target, resetVal);</code><br><code>target</code>: variable ID or <code>999</code> for all | <code>resetVal</code>: forced value after stop (default <code>null</code>). Auto-clears on map transfer.</li></ul>",
    s4_move_title: "D_LogicCPM_Move",
    s4_move_desc: "<code>EaseOutQuad</code> variable tweening; auto-cancels if the variable is modified externally.<ul><li><strong>Start tween:</strong> <code>DC_CPM('move', '1:=800, 2:+50', 60);</code><br><code>=</code> absolute, <code>+</code>/<code>-</code> relative, comma-separated multi-target; <code>duration</code> in frames (<code>0</code> snaps immediately).</li><li><strong>Stop tween:</strong> <code>DC_CPM('movestop', varId);</code> (<code>999</code> stops all).</li></ul>",
    s4_rot_title: "D_LogicCPM_Rotate",
    s4_rot_desc: "Rotates CPM layer slots directly without injecting external nodes (not saved; cleared on load).<br><code>target</code>: <code>'gear'</code> (all actors), <code>'2:gear'</code> (actor 2 only), <code>'gear,wheel'</code> (multiple). <em>Pure numbers are treated as layer names.</em><ul><li><code>DC_CPM('rot', 'spin', target, speed);</code> — continuous spin (deg/frame; + clockwise, - counter-clockwise).</li><li><code>DC_CPM('rot', 'stop', target);</code> — stop spinning at current angle.</li><li><code>DC_CPM('rot', 'angle', target, deg);</code> — set angle in degrees (keeps spin speed).</li><li><code>DC_CPM('rot', 'center', target, x, y);</code> — set rotation pivot (source canvas coords); omit coords to reset.</li><li><code>DC_CPM('rot', 'clear', target);</code> — reset angle and clear state (<code>999</code> clears all).</li></ul>",
    s4_pic_title: "D_LogicCPM_Pic",
    s4_pic_desc: "Twin-sprite routing that places native Show/Move/Rotate/Tint/Erase Picture commands between CPM layers (saved in save data).<ul><li><strong>Set route:</strong> <code>DC_CPM('route', picId, anchor, ...opts);</code><br><code>picId</code>: picture ID | <code>anchor</code>: CPM item name (e.g., <code>'前髮'</code> or <code>'2:眼睛'</code>)<br><code>opts</code> (any order, optional): <code>above</code> (default) / <code>below</code> | <code>screen</code> (default) / <code>actor</code> | <code>keep</code> keep route after erase.</li><li><strong>Clear route:</strong> <code>DC_CPM('routestop', target);</code> (picture ID, or <code>999</code> to clear all).</li></ul>",
    s5_native_title: "L4. D_Native Commands (Independent of CPM)",
    s5_native_intro: "Enhances native RPG Maker MZ switches, variables, macros, and pictures using underscore-free camelCase names clearly separated from DC_CPM.",
    s5_set_title: "D_Native_Set (Batch Switches & Variables)",
    s5_set_sw: "<code>DCsw(10, -11, 'presetKey')</code>: global switches (positive ON, negative OFF, supports macro keys).",
    s5_set_ssw: "<code>this.DCssw('A', '-B')</code>: self switches (current event); also supports <code>this.DCssw([10], 'A')</code> or <code>this.DCssw([19, 10], 'A')</code>.",
    s5_set_var: "<code>DCvar({ 21: 100, 22: 'v3', 23: [1, 2, 3] })</code>: variables (fixed values, <code>'v3'</code> variable pointers, random pools, or <code>DCvar('presetKey')</code> macro).",
    s5_set_fill: "<code>DCfill(999, 62, 63, 64)</code>: batch-fill multiple variables with the same value.",
    s5_macro_title: "D_Native_Macro (Global Preset Registry)",
    s5_macro_desc: "Centralized <code>window.DC_SETS</code> registry. Configure via <code>PresetList</code> parameter or dynamically with <code>DC_registerMacro('pose_a', { variables: '21:800, 22:-400', switches: [12] });</code> (functions also supported).",
    s5_pic_title: "D_Native_Pic — DCpic Unified Picture Control",
    s5_pic_intro: "Adds frame-loop animations and ping-pong motion to native <code>Game_Picture</code> (a single <code>picId</code> can run anim/move/fade simultaneously; auto-cleared on New Game/Load):",
    s5_pic_overview: `'loop'     → DCpic('loop', picId, x, y, size, aniId, frames, waitTime, mode, cycles)
'loopstop' → DCpic('loopstop', target, fadeTime, onComplete)
'move'     → DCpic('move', picId, [sx, sy], [ex, ey], duration, easing, cycles)
'movestop' → DCpic('movestop', target, fadeTime, onComplete)`,
    s5_pic_loop: "<strong>Frame loop (<code>'loop'</code>):</strong> fixed path <code>img/pictures/picloop/{aniId}/{frame}.png</code>.<br><code>x / y / size</code> accept numbers or <code>'v23'</code> (<code>size</code> default <code>100</code>) | <code>frames</code> supports arrays &amp; shorthand (<code>'1-6'</code>, <code>'1-4, 7'</code>, <code>'1-9:2'</code>) | <code>mode</code>: <code>'fw'</code> (default) / <code>'pp'</code> | <code>cycles</code>: <code>0</code> infinite.",
    s5_pic_loopstop: "<strong>Stop loop (<code>'loopstop'</code>):</strong> positive <code>target</code> stops and keeps frame, negative stops and erases (<code>999</code> keep all / <code>-999</code> erase all). Negative target with <code>fadeTime &gt; 0</code> fades out first, then runs <code>onComplete</code>.",
    s5_pic_move: "<strong>Ping-pong motion (<code>'move'</code>):</strong> <code>[sx, sy]</code> start, <code>[ex, ey]</code> end (numbers or <code>'v23'</code>); <code>duration</code> per leg; <code>easing</code>: <code>'='</code> linear / <code>'i'</code> ease-in / <code>'o'</code> ease-out / <code>'io'</code> ease-in-out (default); <code>cycles</code>: <code>0</code> infinite. Re-calling mid-motion seamlessly applies new params on the next turn.",
    s5_pic_movestop: "<strong>Stop motion (<code>'movestop'</code>):</strong> same <code>target</code>, <code>fadeTime</code>, and <code>onComplete</code> rules as <code>'loopstop'</code> (positive keeps, negative erases, <code>999 / -999</code> all).",
    s5_title: "L5. Aseprite Export Guidelines",
    s5_desc: "Refer to the sample Aseprite templates in the demo project and match the following export settings:",
    s5_img_cap: "Figure L3: Aseprite Sprite Sheet export settings",
    s5_li_1: "<strong>Border Padding &amp; Spacing:</strong> Set to <code>2 - 4 px</code> to prevent edge pixel bleeding during non-integer scaling.",
    s5_li_2: "<strong>Item Filename:</strong> Must be set to <code>{group}/{layer}</code> so JSON keys match CPM dynamic path structures.",
    s5_li_3: "<strong>Format &amp; Rotation Limit:</strong> Export JSON in <code>Hash</code> (object) format and ensure sprite rotation (Rotate) is <strong>unchecked</strong>."
  }
};
