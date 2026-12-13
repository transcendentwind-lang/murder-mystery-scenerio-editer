import { hasBuiltinScenarioFeatures } from "@/scenarios/catalog";
import { genericSynopsis, genericHandouts, genericFullScript } from "./genericScriptGenerator";
export { printWhaleSonarGuideA4 } from "./sonarGuide";
import { MMProject, Character } from "@/types/schema";
import {
  TOKYO_ACTIONS,
  FIELD_ACTIONS,
  DAY3_TOKYO_ACTIONS,
  DAY3_FIELD_ACTIONS,
  DAY4_TOKYO_ACTIONS,
  DAY4_FIELD_ACTIONS,
  DAY5_TOKYO_ACTIONS,
  DAY5_FIELD_ACTIONS,
} from "@/components/GmDashboard";
import { GM_DAY_FLOWCHARTS } from "@/utils/gmFlowchartData";

/**
 * 企画概要・プロット紹介 Markdown 生成
 */
export function generateSynopsisMarkdown(project: MMProject): string {
  if (!hasBuiltinScenarioFeatures(project)) return genericSynopsis(project);
  const chars = project?.characters || [];
  const timeline = project?.timeline || [];
  const playerCount = project?.playerCount || chars.length || 6;

  let md = `# ${project?.title || "無題のシナリオ"}\n\n`;
  md += `- **想定プレイ時間**: 約${project?.durationHours ?? 3}時間\n`;
  md += `- **プレイヤー人数**: ${playerCount}名（GM必須）\n`;
  md += `- **ジャンル**: 協力型インシデント・ミステリー / パニックサスペンス\n\n`;

  md += `## 🌟 1. 作品コンセプト・世界観\n${project?.concept || ""}\n\n`;

  md += `## 🎭 2. プレイヤー体験 (Player Experience)\n${project?.targetExperience || ""}\n\n`;

  md += `## 📜 3. プロット紹介 (あらすじ・真相・解決法)\n${project?.plotSummary || ""}\n\n`;

  md += `## 💡 4. コアギミック (生態系捕食 × クジラ言語パズル × メッセージリレー)\n${project?.gimmickOverview || ""}\n\n`;

  md += `## 👥 5. 登場人物一覧（合同対策本部 ${playerCount}名: 海上保安庁東京本部2名 ＋ 小笠原現地${playerCount === 5 ? "3名" : "4名"}）\n`;
  chars.forEach((c) => {
    md += `### ${c.name} (${c.profession})\n`;
    md += `- **配置**: ${c.location === "headquarters" ? "海上保安庁東京本部" : "小笠原現場"}\n`;
    md += `- **公開プロフィール**: ${c.handout?.publicProfile || ""}\n\n`;
  });

  md += `## 📅 6. 7日間のインシデント進行概要\n`;
  timeline.forEach((t) => {
    md += `### Day ${t.dayNumber}: ${t.situationTitle} (${t.locationName} / ${t.distanceKm}km)\n`;
    md += `- **事象**: ${t.incidentOverview}\n`;
    md += `- **海上保安庁東京本部**: ${t.hqResponse}\n`;
    md += `- **現地救難隊**: ${t.fieldResponse}\n\n`;
  });

  return md;
}

/**
 * 企画概要 プレーンテキスト生成 (.txt用)
 */
export function generateSynopsisPlainText(project: MMProject): string {
  if (!hasBuiltinScenarioFeatures(project)) return genericSynopsis(project);
  const chars = project?.characters || [];
  const timeline = project?.timeline || [];
  const playerCount = project?.playerCount || chars.length || 6;

  let text = `=================================================================\n`;
  text += `【シナリオ企画概要書】\n`;
  text += `タイトル: ${project?.title || "無題のシナリオ"}\n`;
  text += `プレイ人数: ${playerCount}名（GM必須） ｜ 想定時間: 約${project?.durationHours ?? 3}時間\n`;
  text += `=================================================================\n\n`;

  text += `■ 1. 作品コンセプト・世界観\n`;
  text += `${project?.concept || ""}\n\n`;

  text += `■ 2. プレイヤー体験（Player Experience）\n`;
  text += `${project?.targetExperience || ""}\n\n`;

  text += `■ 3. プロット紹介（あらすじ・真相・解決法）\n`;
  text += `${project?.plotSummary || ""}\n\n`;

  text += `■ 4. コアギミック・独自性（生態系捕食 × クジラ言語パズル × メッセージリレー）\n`;
  text += `${project?.gimmickOverview || ""}\n\n`;

  text += `■ 5. 登場人物（合同対策本部 ${playerCount}名: 海上保安庁東京本部2名 ＋ 小笠原現地${playerCount === 5 ? "3名" : "4名"}）\n`;
  chars.forEach((c) => {
    text += `・${c.name} (${c.profession}) [${c.location === "headquarters" ? "海上保安庁東京本部" : "小笠原現場"}]\n`;
    text += `  概要: ${c.handout?.publicProfile || ""}\n\n`;
  });

  text += `■ 6. 7日間のインシデント進行フロー\n`;
  timeline.forEach((t) => {
    text += `・Day ${t.dayNumber}: ${t.situationTitle} (${t.locationName} / ${t.distanceKm}km)\n`;
    text += `  概要: ${t.incidentOverview}\n`;
  });
  text += `\n=================================================================\n`;

  return text;
}

/**
 * キャラクターハンドアウト本紙（6つの構成要素のみ）単体セクション生成ヘルパー
 */
export function formatCharacterHandoutMarkdown(c: Character): string {
  const memoryText = [c.introduction, c.handout?.backgroundTimeline]
    .filter(Boolean)
    .join("\n\n");

  let md = `### ${c.profession}　${c.name}\n`;
  md += `- **所属・氏名**: ${c.profession}　${c.name}\n`;
  md += `- **全員に公開できるプロフィール**: ${c.handout?.publicProfile || "なし"}\n\n`;

  md += `#### 【あなたの内面（公開されないもの）・行動指針】\n`;
  md += `- **誇り・信条・行動指針**: ${c.handout?.internalDrama?.pride || "なし"}\n`;
  md += `- **過去の喪失・悔恨**: ${c.handout?.internalDrama?.loss || "なし"}\n\n`;

  md += `#### 【あなたの記憶】\n${memoryText || "なし"}\n\n`;
  md += `#### 【自己紹介】\n${c.handout?.handoutBody || "なし"}\n\n`;

  md += `---\n\n`;
  return md;
}

/**
 * キャラクターハンドアウト一覧（本紙）Markdown 生成
 */
export function generateHandoutsOnlyMarkdown(project: MMProject): string {
  if (!hasBuiltinScenarioFeatures(project)) return genericHandouts(project);
  const chars = project?.characters || [];
  const playerCount = project?.playerCount || chars.length || 6;

  let md = `# ${project?.title || "無題のシナリオ"} ― 個人ハンドアウト全集\n`;
  md += `- **編成モード**: ${playerCount}名プレイ版（海上保安庁東京本部2名 ＋ 小笠原現地${playerCount === 5 ? "3名" : "4名"}）\n`;
  md += `- **構成**: 所属・氏名 ／ 全員に公開できるプロフィール ／ あなたの内面（公開されないもの）・行動指針 ／ あなたの記憶 ／ 自己紹介\n\n`;
  md += `---\n\n`;

  chars.forEach((c) => {
    md += formatCharacterHandoutMarkdown(c);
  });

  return md;
}

/**
 * 完全シナリオ台本 Markdown 生成 (.md用)
 * 全設定・全HO・全Day進行台本（プレイヤーができること・資料・結果・GMセリフ）・全エビデンス・暗号パズルを完全網羅
 */
export function generateFullScriptMarkdown(project: MMProject): string {
  if (!hasBuiltinScenarioFeatures(project)) return genericFullScript(project);
  const chars = project?.characters || [];
  const evidences = project?.evidences || [];
  const crypticWords = project?.crypticWords || [];
  const playerCount = project?.playerCount || chars.length || 6;

  let md = `# ${project?.title || "無題のシナリオ"}\n\n`;
  md += `- **想定プレイ時間**: 約${project?.durationHours ?? 3}時間\n`;
  md += `- **プレイヤー人数**: ${playerCount}名（GM必須）\n`;
  md += `- **ジャンル**: 協力型インシデント・ミステリー / パニックサスペンス\n\n`;
  md += `---\n\n`;

  // --- 第1章：企画概要 ＆ プロット ---
  md += `## 🌟 第1章：作品コンセプト ＆ プロット概要\n\n`;
  md += `### 1-1. コンセプト\n${project?.concept || ""}\n\n`;
  md += `### 1-2. プレイヤー体験 (Player Experience)\n${project?.targetExperience || ""}\n\n`;
  md += `### 1-3. プロット紹介（真相・あらすじ・解決の全貌）\n${project?.plotSummary || ""}\n\n`;
  md += `### 1-4. コアギミック (生態系捕食 × クジラ言語パズル × メッセージリレー)\n${project?.gimmickOverview || ""}\n\n`;
  md += `---\n\n`;

  // --- 第2章：キャラクターハンドアウト（本紙・6項目） ---
  md += `## 👥 第2章：個人ハンドアウト本紙（全${playerCount}名: 海上保安庁東京本部2名 ＋ 小笠原現地${playerCount === 5 ? "3名" : "4名"}）\n\n`;
  chars.forEach((c) => {
    md += formatCharacterHandoutMarkdown(c);
  });

  // --- 第3章：7日間タイムライン完全進行台本 ---
  md += `## 📅 第3章：7日間インシデント進行 ＆ 完全GMシナリオ台本\n\n`;

  // ゲーム開始前アナウンス
  md += `### 【ゲーム開始前アナウンス】GMからの案内（作品概要・拠点説明・プレイヤー自己紹介・キャラクター選択・ハンドアウト読み込み）\n\n`;
  md += `\`\`\`text\n`;
  md += `本日は、「燃える海を渡る声」にご参加いただきありがとうございます。私はGMを務める⚪︎⚪︎⚪︎といいます。よろしくお願いします。\n\n`;
  md += `この作品は、ライブアクションロールプレイングという種類で、TRPGに近いのですが、サイコロでの判定などはなく、五感を使ったアクションをしていただく内容となっています。今回は特に「音」を使った行動が多くなり、場合によってはご自身の耳で音を確認していただくため、皆様のスマートフォンをご利用いただくことがあります。スマートフォンはすぐに取り出せるよう、お手元にご準備をお願いいたします。\n\n`;
  md += `またこの作品の特徴として、体験型クトゥルフとなっています。クトゥルフ神話とは、この世界のどこか、あるいは宇宙の彼方の異世界の神が、この地球を侵略しようとしているといった物語です。現在の常識とは異なる未知の世界、魔術の世界や宇宙的恐怖の世界を体験していく部分があります。クトゥルフのことを全く知らなくても楽しめますが、もしご存じであればさらに納得感が広がるものと思います。さらに、ゲーム中にキャラクターが死んでしまうことがありえますのでご注意ください。\n\n`;
  md += `それではまずはこの作品の概要をお知らせしていきましょう。\n`;
  md += `（オープニングの地理紹介動画を見せる）\n`;
  md += `小笠原諸島は、東京都に所属している離島で、最も人口の多い父島をはじめとした複数の島で構成されています。独自に進化した生態系が評価され、2011年には世界遺産にも登録されました。東京都であるものの東京湾からの距離は約1000km離れています。近年では、島の西側での火山噴火により島が形成され「西之島」と名付けられています。\n\n`;
  md += `今回の作品は、この小笠原沖で、突如電源喪失した船からの救難信号を受け、太平洋上で遭難した船の捜索にあたります。3名は東京・霞が関にある海上保安庁本部の会議室に集まった「東京本部チーム」、4名は小笠原諸島・父島にある海上保安庁支部の会議室に集まった「小笠原現地チーム」として救助にあたっていただきます。なお、東京・霞が関の本部会議室と父島支部の会議室の通信は常に繋がっている状態としますので、ゲーム中はいつでも自由に会話や情報共有を行っていただけます。\n\n`;
  md += `早速ですが、まずはプレイヤーの皆様の自己紹介を簡単にしていただきたいと思います。\n`;
  md += `（※プレイヤー自己紹介）\n\n`;
  md += `ありがとうございます。それでは、皆様に選んでいただくキャラクターの紹介をしていきましょう。\n`;
  md += `・朝潮（あさしお）は、東京本部の司令塔、皆さんの頼れるリーダーです。この合同捜査本部外とのやりとりの代表になり、各種のミッションを進めていく役割です。\n`;
  md += `・貝浜（かいはま）は、東京本部の中でも特別な立ち位置で、海上保安庁と海上自衛隊をつなぐ橋渡し役、リエゾンという位置で、防衛省側の人間です。\n`;
  md += `・長津（ながつ）は、朝潮を信頼するオペレーターで、各所からの連絡を受け持ちます。Day 1の導入や、進行中の緊急入電アナウンスを読み上げてもらいます。\n`;
  md += `・坂凪（さかなぎ）は、海上保安庁の小笠原支部の人間で、巡視船やヘリコプターなどを手配可能な海難救助隊の現場リーダーです。\n`;
  md += `・太刀魚（たちうお）は、小笠原の父島にある気象庁小笠原観測所の職員です。気象や海流のデータを扱います。\n`;
  md += `・浪寄（なみより）は、小笠原にある海洋科学大学小笠原研究所の准教授で、深海生物の生態やクジラなどの動物行動学を専門にしています。\n`;
  md += `・初瀬（はつせ）は、海難救助の救護技術に優れている一方、島の旧家の家系で神社などとのつながりがあるキャラクターです。\n\n`;
  md += `それでは、担当するキャラクターを選んでいただきたいと思います。\n`;
  md += `（※キャラクター選択・決定）\n\n`;
  md += `それでは、各自のキャラクターのハンドアウトを読み込んでください。何か不明な点があればGMにお尋ねください。\n`;
  md += `（※ハンドアウト読み込み）\n\n`;
  md += `キャラクターの自己紹介は、チーム結成する際の挨拶としてゲーム開始後に行いますので、ご準備をよろしくお願いします。ありがとうございます。東京・霞が関の本部会議室と、小笠原・父島の支部会議室にはそれぞれ対策メンバーが集まり、両拠点の通信回線はすでに繋がっている状態から物語が動き出します。\n`;
  md += `それでは、Let’s get down to the story!\n`;
  md += `\`\`\`\n\n`;

  // Day 1
  md += `### 【Day 1】父島南西沖 (0 km) - 荒海からのメーデー・漂流予測と遭難船救助\n\n`;
  md += `#### 1. 状況とプレイヤーができること\n`;
  md += `- **GMからの開始描写**: 東京・霞が関にある海上保安庁本部の会議室には朝潮・貝浜・長津（6名時はGMが担当）の3名が、約1,000km離れた小笠原諸島・父島にある海上保安庁支部の会議室には坂凪・太刀魚・浪寄・初瀬の4名が集まっており、両会議室が通信回線で結ばれています。\n`;
  md += `- **発生事象**: 民間チャーター船（40t）が全電源喪失。AIS停波、衛星死角。\n`;
  md += `- **海上保安庁東京本部の行動**: 朝潮（PC1）が遭難船スペック（40t船体は風速の5%で風下へ流される特性）を提示。貝浜（PC2）が衛星・AIS使用不能を報告し、海流と風圧流から現在地を割り出す「平行四辺形のベクトル合成法」を提示。\n`;
  md += `- **現地救難隊の行動**: 太刀魚（PC4）が海洋気象ブイ流速データ（真東へ2.0kt）と現場強風（南西から約30kt）を提示してPC1と連動計算（30kt × 5% ＝ 北東へ1.5kt）。浪寄（PC5）が現場海域に到着するまでの所要時間（約40分）を提示し、長津アナウンスの「発信から現在20分経過」と合わせて「1時間後の到着地点」を推測。初瀬（PC6）が遭難直前無線ログを共有。坂凪（PC3）が暗礁海図と照合し、真東の暗礁群を避けて東北東の漂流予測海域へ巡視船で急行・接舷救助。\n`;
  md += `- **開示される資料・証拠**: [ev-vessel-leeway-data] 遭難船スペック ＆ 風圧流データ、[ev-satellite-blindspot] 衛星状況報告書、[ev-reef-chart] 暗礁海図、[ev-ocean-buoy-current] 海洋ブイデータ、[ev-temperature-front] 現場海域への航海所要時間データ、[ev-radio-fragment] 遭難無線ログ、[ev-diver-box-photo] 大型冷凍ボックス、[ev-captain-testimony] 船長の証言。\n`;
  md += `- **調査結果と疑惑**: 船長『巨大生物を見た』vs 謎のダイバーグループ『魚の調査サンプルだ』と食い違い、ダイバーたちは海から引き揚げて箱に入れた約30kgほどのずっしり重いプラスチック冷凍ボックスを持ち去る。\n\n`;

  // Day 2
  md += `### 【Day 2】西之島沖 (約180 km) - 異変の顕在化・西之島噴火と深海シグネチャー\n\n`;
  md += `#### 1. 状況とプレイヤーができること\n`;
  md += `- **GMからの開始描写**: 本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策にあたっています。また、本日より『海洋災害合同対策本部』への格上げに伴い、気象庁と海上保安庁をつなぐ第2オペレーター（気象庁リエゾン）として【舟越（ふなこし）】（GM担当）が合流し、Day 2以降の毎日の開始時ブリーフィング（および海底火山噴火アナウンス・専門用語フォロー）を地図を示しながら担当します。\n`;
  md += `- **発生事象**: 西之島周辺の海底火山が突発的大噴火。水深800m以深を日速約150km（時速約6km / 3.3ノット）で北上する超巨大影を捕捉。\n`;
  md += `- **海上保安庁東京本部のアクション（3択中2枠合議選択）**:\n`;
  (TOKYO_ACTIONS || []).forEach((act) => {
    md += `  - **[${act.id}] ${act.title}** (${act.organization})\n    - 要約: ${act.summary}\n    - 詳細: ${act.detail}\n`;
  });
  md += `- **現地救難隊のアクション（4択中2枠合議選択）**:\n`;
  (FIELD_ACTIONS || []).forEach((act) => {
    md += `  - **[${act.id}] ${act.title}** (${act.organization})\n    - 要約: ${act.summary}\n    - 詳細: ${act.detail}\n`;
  });
  md += `- **調査結果**: Day 1遭難船のスクリュー付着物からダイオウイカの触手筋肉組織を特定。しかし数百メートルの巨大影との間にサイズ矛盾が生じる。また巨大生物が海底付近で海底地震を起こすような特別な振動を発生させ、それが海底火山を刺激・噴火させている因果関係が判明。\n\n`;

  // Day 3
  md += `### 【Day 3】孀婦岩〜鳥島沖 (約400 km) - 洋上ソナー索敵作戦・Day 3合議制調査・写真分析と防衛合議\n\n`;
  md += `#### 1. 状況とプレイヤーができること\n`;
  md += `- **GMからの開始描写（Day 3のみヘリコプター搭乗）**: 本日（Day 3）のみ、小笠原現地チームの4人全員（坂凪・太刀魚・浪寄・初瀬）は父島の会議室を出て大型捜索ヘリコプターに乗り込み、途中の海域に展開する大型巡視船『あきつしま』で洋上給油を受けながら鳥島沖の現場上空へと向かいます。東京本部チームの3名（朝潮・貝浜・長津）は東京・霞が関の会議室におり、ヘリコプター内の4名と無線通信で常時繋がっています。\n`;
  md += `- **発生事象**: 鳥島沖海底カルデラの連動大爆発。海自・海保ヘリによる洋上ソナー索敵作戦。\n`;
  md += `- **プレイヤーの作戦行動**:\n`;
  md += `  - ソノブイ投下（セクターA〜C、深度1〜3）により、セクターB-3で目標の生体反射音を捕捉。\n`;
  md += `  - ヘリによる航空写真撮影（または波形スキャン）を実行。\n`;
  md += `- **ソノブイ索敵終了後 オペレーター緊急報告（北上速度・翌日到達予想の伝達）**:\n`;
  md += `  - 🎙️ **オペレーターからのアナウンス（NG-01 ／ Day 3 途中①指令書）**:「――洋上捜索ヘリより緊急入電！ アクティブソナーにより鳥島沖の深海で巨大生物の現在位置を捕捉いたしました！ これまでの移動経路と時刻から算出すると、巨大生物は【時速約6km・日速約150km】のペースで北上を続けており、このまま進めば明日（Day 4）にはさらに北方の【明神礁（みょうじんしょう）周辺】へ到達する見込みです！」\n`;
  md += `- **東京側アクション（3択中2枠合議選択 / 翌日以降繰り越し可能）**:\n`;
  (DAY3_TOKYO_ACTIONS || []).forEach((act) => {
    md += `  - **[${act.id}] ${act.title}** (${act.organization})\n    - 要約: ${act.summary}\n    - 詳細: ${act.detail}\n`;
  });
  md += `- **小笠原現地アクション（4択中2枠合議選択 / 翌日以降繰り越し可能）**:\n`;
  (DAY3_FIELD_ACTIONS || []).forEach((act) => {
    md += `  - **[${act.id}] ${act.title}** (${act.organization})\n    - 要約: ${act.summary}\n    - 詳細: ${act.detail}\n`;
  });
  md += `- **調査結果**: 海面直下の巨大な影は単一生物ではなく、無数の触手や個体が絡み合った【超巨大群体（コロニー）】である外形構造を把握。1ヶ月前の流星雨で朝潮危機管理官（PC1）が拾い東京へ持ち帰っていた小さな隕石片の分析や八丈島微動解析等に着手。\n`;
  md += `  - 海洋生物学者（PC5）に写真鑑定を相談し、防衛省リエゾン（PC2）に防衛出動の要否を諮問。\n`;
  md += `  - 対策本部全員による合議を経て、海上保安庁東京本部の危機管理官（PC1）が防衛出動・迎撃方針を最終決定。\n\n`;

  // Day 4
  md += `### 【Day 4】明神礁 (約550 km) - 明神礁海底噴火・富士山到達危機と深層クロス調査（Day 3繰り越し蓄積対応）\n\n`;
  md += `#### 1. 状況とプレイヤーができること\n`;
  md += `- **GMからの開始描写（Day 4以降は再び会議室）**: 昨日ヘリコプターで鳥島沖へ出動していた小笠原現地チームの4名も父島へ帰投しており、本日（Day 4）以降は再び、小笠原・父島にある海上保安庁支部の会議室（4名）と、東京・霞が関にある海上保安庁本部の会議室（3名）にそれぞれ集まり、両会議室を通信回線で繋いで対策会議を行っています。\n`;
  md += `- **発生事象**: 明神礁の海底カルデラ噴火。八丈島で火山性群発微動が頻発。日速約150kmで北上する火山フロントが数日後に【富士山直下】に到達し、破局的大噴火を誘発する絶対的危機が発覚。\n`;
  md += `- **東京側アクション（新設2枠 ＋ Day 3未選択枠から1枠合議選択）**:\n`;
  (DAY4_TOKYO_ACTIONS || []).forEach((act) => {
    md += `  - **[${act.id}] ${act.title}** (${act.organization})\n    - 要約: ${act.summary}\n    - 詳細: ${act.detail}\n`;
  });
  md += `- **小笠原現地アクション（新設2枠 ＋ Day 3未選択枠から2枠合議選択）**:\n`;
  (DAY4_FIELD_ACTIONS || []).forEach((act) => {
    md += `  - **[${act.id}] ${act.title}** (${act.organization})\n    - 要約: ${act.summary}\n    - 詳細: ${act.detail}\n`;
  });
  md += `- **調査結果**: 巨大生物は「地磁気」と「隕石が放つ特殊な物質」の2つを感知して北上している可能性が浮上。さらに小笠原・八丈島・三宅島の神社に保管・奉納されていた複数の隕石が盗難にあっており、それらが『青ヶ島沖・八丈島付近・三宅島付近』の海に落とされていた上、小笠原の海から引き揚げられたクーラーボックスが謎のダイバーグループによって【静岡県・富士山麓の民家】宛てに運ばれ、さらに車で山麓へ運ばれていたことが判明！ 海野教授の研究室ノートから人とクジラの盟約口伝が発掘される。\n`;
  md += `- **防衛省の通達**: 内閣法制局の壁（外国の武力攻撃ではないため防衛出動不可）を突破し、『害獣駆除名目』での海上自衛隊部隊の緊急動員が決定される。\n\n`;

  // Day 5
  md += `### 【Day 5】八丈島〜御蔵島沖 (約700 km) - 御蔵島沖噴火・富士山地下微動開始・噴火タイムリミット算出と海自魚雷攻撃後の深海回復\n\n`;
  md += `#### 1. 状況とプレイヤーができること\n`;
  md += `- **発生事象**: 御蔵島沖海底噴火に伴い八丈島で震度3。最も恐れていた【富士山地下深部からの火山性微動】が観測開始。残距離240km・時速5kmから、富士山噴火までの猶予時間（48時間）を算出。\n`;
  md += `- **防衛省の機密遮断**: 自衛隊は作戦行動を最高軍事機密指定し、対策本部への情報提供を遮断。\n`;
  md += `- **Day 5 総力調査アクション**: 自衛隊迎撃の間、東京側の【T-5A 都内にいる元神主の子どもの捜索（吉備津の聴取 EV-26）】および小笠原現地の【F-5A クジラの鳴音（コーダ）構文規則草稿（EV-27）】を開示。\n`;
  md += `- **海自潜水艦の魚雷命中と深海での回復傾向**: 終盤、防衛省作戦本部から貝浜（PC2）へ直通無線（NG-05 ＆ Day 5 指令書）が入電。魚雷群が命中したと思われ、特有の振動と火山性の周期的な微動は一時収まったものの、アクティブソナー（ソナー探知）では【ゆっくりと深海に沈み込みながら、元の大きさに戻っている傾向】が確認される。\n`;
  md += `- **防衛省作戦本部からの緊急意見照会**: 『上層部ではさらに魚雷を投下する飽和攻撃で殲滅できると主張しているが疑問が残る。あいつらはどうして魚雷の命中後に復活してしまうのか？ なぜ富士山を目指すのか？』という至急諮問がPC2経由で浪寄准教授（PC5）らに寄せられる。\n\n`;

  // Day 6
  md += `### 【Day 6】三宅島〜駿河トラフ境界沖 (約830 km) - 朝8時の完全回復・北上再開と実録音響データの解析・24時間以内の撃退作戦立案 ＆ 岸部局長との緊急電話交渉と深夜SOFAR放流\n\n`;
  md += `#### 1. 状況とプレイヤーができること\n`;
  md += `- **戦況推移（朝8時ブリーフィング）**: 朝8時の時点で巨大生物がほとんど同じ大きさまで回復し、駿河トラフ境界に向けて北上を再開。それにあわせて富士山地下の火山性微動も再開。駿河湾までは24時間ほどで到達する見込みとなり、防衛省から速やかに対策をまとめるよう指示が出る。\n`;
  md += `- **Day 6 指令書ミッション**:\n`;
  md += `  - 【ミッション①：海野教授の実録音響データの解析】海野教授の構文規則（EV-27）と4つの実録音響データ（EV-28〜31）を分析、マッコウクジラ音響言語解析システムにアクセスしてください。\n`;
  md += `  - 【ミッション②：海上自衛隊の魚雷以外の方法で24時間以内に巨大生物を撃退する作戦を立案】これまでの全ての情報から、24時間後の駿河湾到達までにどうやって巨大生物を撃退するか、具体的な作戦をまとめてください。\n`;
  md += `- **東京班の夜間捜査による自動回収**: Day 5で選ばれなかった東京情報および海野教授の実録音響データ4件（EV-28〜31）が朝までに100%揃う。\n`;
  md += `- **4段階の開示ロジック（証拠の梯子）**:\n`;
  md += `  1. 【祝詞儀礼の存在】: 噴火や巨大生物出現時、神社では海へ出て祝詞を唱える儀式があった。\n`;
  md += `  2. 【海中筒の音響物理】: 水面での音響反射（インピーダンス不整合）を防ぐため、筒を海中に突っ込んで唱えていた。\n`;
  md += `  3. 【巨大イカ塊捕食の伝承】: 古文書に『巨大生物は地磁気と隕石が放つ特殊な物質を追って北上し、海底付近で特別な振動を起こして海底火山を刺激する』『過去にもマッコウクジラを呼び寄せて巨大なイカの塊りを捕食させた』と記録。\n`;
  md += `  4. 【海野ノートのクジラ言語と柔軟な構文判定】: 伝統の4語祝詞だけでは移動する巨大生物を追いかけるための情報を伝えきれないため、システム上は最大8語（2語×4組）まで許容されている。8語の穴埋めを必須として強制するのではなく、クジラを呼び寄せて巨大生物を撃退するメッセージ（標準構成例：人間とクジラ＋約束、海の下の火山＋探せ、北＋集まれ、大きい・たくさんの餌＋攻撃せよ）が成立していれば柔軟に認める。\n`;
  md += `- **祝詞の神髄**: 日本語の文言そのものではなく、口蓋と舌を強く弾く『吸着破裂音（舌クリック音）』こそが本体。\n`;
  md += `- **『狂気の深淵を覗く』使用時の5分猶予 ＆ 心停止・救命（声かけ）ルール**: アプリで『狂気の深淵を覗く』を使用した場合は5分間の猶予（解読時間＋5分延長）の後、覗いたPCが心臓発作・心停止に陥る。GMの心停止宣言から数分以内に、坂凪（PC3）または初瀬（PC6）による救命処置の口頭宣言（東京班のPCが倒れた場合は通信越しの遠隔救命指示の宣言）と、初瀬の直観（「意識のない人間の耳にも最後まで声は届く」）に基づく仲間からの『名前を呼んで「戻ってこい」「まだ死ぬな」と声をかける』宣言が行われれば息を吹き返す（※身体接触や演技は一切不要）。\n`;
  md += `- **防衛省運用企画局長・岸部との直接電話交渉（Day 6 途中①指令書） ＆ 潜水艦SOFAR層深夜放流（NG-06）**:\n`;
  md += `  - 長津オペレーターの仲介（親戚である岸部局長への直通回線接続）を受け、朝潮危機管理官（PC1）と貝浜リエゾン（PC2）を中心に合同対策本部全員が岸部局長とのホットライン交渉に挑む。\n`;
  md += `  - 『通常兵器の無力化と火山刺激リスク vs マッコウクジラによる捕食』『水深1,000mのSOFAR層（潜水艦）での大出力放流』『クジラが集まるまでの移動時間（6〜8時間＝今夜送信が必要）』の論点を提示（不足時は岸部局長の反論で思考誘導）し、承認を取り付ける。\n`;
  md += `  - 海上自衛隊の第1潜水隊群が深海1,000mのSOFAR層へ急速潜航し、水中スピーカー（水中音響送信機）から人工音源の大出力放流を開始（NG-06）。翌朝の実弾攻撃抑制・待機（スタンドバイ）を確立させる。\n\n`;

  // Day 7
  md += `### 【Day 7】駿河湾付近 (約950 km) - 運命の夜明け・クジラ群の大捕食と微動完全停止 ＆ 政府公式発表の選択とエピローグ\n\n`;
  md += `#### 1. 結末とエピローグシークエンス\n`;
  md += `- **戦況と水深設定（朝ブリーフィング）**: 現状、富士山地下の火山性微動は継続しており、目標は水深600〜1,000mを維持して駿河湾付近まで接近。周辺海域に展開する自衛隊潜水艦部隊は合意通り魚雷発射管を開きながらも攻撃を抑制して待機。\n`;
  md += `- **エピローグシークエンスの全貌**:\n`;
  md += `  1. 【運命の夜明け・クジラ群の到達と生体ソナー大捕食】\n`;
  md += `     - 昨夜から放流された人工音源に応え、夜を徹して太平洋を泳いできたマッコウクジラ群（一頭の白いクジラに続いて100頭以上、さらに後続1,000頭近く）が駿河湾深海へ到達！\n`;
  md += `     - クジラたちは自らの頭部から放つ生体ソナー（エコーロケーション）で巨大生物を探知し、本能のまま深海へ一斉潜航・大捕食を敢行！\n`;
  md += `     - 巨大生物の超群体は完全に呑み込まれ、富士山地下深部の火山性微動は完全停止。自衛隊は一発の実弾も撃たず発射中止（スタンドダウン）。\n`;
  md += `  2. 【オペレーター 作戦成功アナウンス（NG-07-1・NG-07-2）】\n`;
  md += `     - 合同対策本部司令室で水中聴音網（パッシブソナー網）および深海ソナー・光学探知のログを見守るオペレーターによる作戦成功アナウンス。\n`;
  md += `  3. 【防衛省 運用企画局長・岸部からの直通電話・個別資料（Day 7 配布）全7枚（SP-08〜SP-14）配布 ＆ 舟越（気象庁）からの太刀魚宛て緊急連絡（last-mission ➔ 吉備津確認）】\n`;
  md += `     - 防衛省 運用企画局長・岸部から直通電話が入り、「①功績を出さず国家防衛機密として自衛隊が掃討したことにするか」「②対策本部の功績として発表し自衛隊は何もせず解決したとするか」の選択が委ねられる（「少し私の方で時間を稼いでおく。また電話する」で終話）。あわせて個別資料（Day 7 配布）全7枚（🟦青：朝潮・貝浜・長津『組織の論理』、🟪紫：坂凪『組織と現場の狭間』、🟥赤：太刀魚・初瀬『盟約断絶の危機』・浪寄『海野研究の危険性』）が配布され、議論の時間をとる。\n`;
  md += `     - 議論が始まってすぐ、第2オペレーター・舟越（気象庁リエゾン）から気象庁経由の緊急連絡として太刀魚へ指名が入電。海上自衛隊潜水艦部隊の疑問と、クジラが繰り返す同じクリック音の音源解析依頼が伝えられ、アプリのコード入力【last-mission】で4音声を確認。未知の後半2語（ポ・ルル・トーン、タ・タン・ドーン）をDay 5で確保した吉備津へ確認し、『ありがとう・ごちそうさま／（約束が）完了した』という意味だと岸部へ報告することで実弾魚雷の発射を完全中止させる。\n`;
  md += `     - 💡【A案でのクジラ退避メッセージ】：仮にA案であっても、クジラへの退避メッセージ（例：「ド・ドーッカッカッ（人間とクジラ）」「チ・トン・チ（約束）」「ポ・ポポン（南）」「タタ・タト・トン（逃げろ）」など、「逃げろ」を含むメッセージ）を送ることで魚雷・爆雷を回避してもらうことも可能。\n`;
  md += `     - 🟣【第3の選択（GM裁量交渉）】：プレイヤーから「爆雷を投下させず、かつ自衛隊を立てる選択」が提案された場合、岸部は『現場も無意味な攻撃を望んではいない。だが、その方法は総理の指示と違う行動をとることになる。あらためて進言するが、我々は総理に嘘を吐くことはできない。ご納得いただけるかは分からない』と返し、その場のGM裁量で交渉を行う（参考案：自衛隊の深海音響作戦が奏功、国民の生命と国土を守ることを優先等）。\n`;
  md += `  4. 【テレビ臨時ニュース（政府公式発表の全国報道・GM読み上げ・2パターン分岐）】\n`;
  md += `     - プレイヤーの選択に応じ、パターンA（報道A：海上自衛隊が撃滅と報道）またはパターンB（報道B：海洋災害合同対策本部が独自の無力化作戦で日本を救ったヒーローとして報道）をGMが読み上げる。\n`;
  md += `  5. 【エピローグ（それぞれの日常へ）】\n`;
  md += `     - 朝潮の指揮で合同対策本部を解散し、メンバーたちはそれぞれの日常へと帰還する。\n\n`;
  md += `---\n\n`;

  // --- 第3章別冊：GM用進行資料「各Dayごとの成功・失敗分岐フローチャート」 ---
  md += `## 🔀 第3章別冊：各Dayごとの成功・失敗分岐フローチャート（GM進行資料）\n\n`;
  GM_DAY_FLOWCHARTS.forEach((fc) => {
    md += `### ${fc.dayTitle}（${fc.hasFailureBranch ? "成功・失敗・反論分岐あり" : "失敗要素なし・共通進行"}）\n`;
    md += `- **判断・推理ポイント**: ${fc.decisionTaskTitle}\n`;
    md += `- **正解・達成条件**: ${fc.correctConditionSummary}\n`;
    md += `- **基本進行フロー**:\n`;
    fc.flowSteps.forEach((s) => {
      md += `  - ${s}\n`;
    });
    md += `- **成功・失敗・反論による分岐と処理**:\n`;
    fc.branches.forEach((br) => {
      md += `  - **${br.conditionLabel}** (${br.nextStepArrow})\n`;
      md += `    - **結果**: ${br.outcomeTitle}\n`;
      md += `    - **GM処理・セリフ**: ${br.gmActionAndDialogue.replace(/\n/g, " / ")}\n`;
      if (br.penaltyOrCarryOver) {
        md += `    - **ペナルティ・引き継ぎ**: ${br.penaltyOrCarryOver}\n`;
      }
    });
    md += `- **GM進行の要点**: ${fc.gmKeyNote}\n\n`;
  });
  md += `---\n\n`;

  // --- 第4章：証拠マスター一覧 ---
  md += `## 📋 第4章：証拠（エビデンス）マスター一覧\n\n`;
  evidences.forEach((e) => {
    const owner = chars.find((c) => c.id === e.ownerId);
    md += `### [Day ${e.foundPhase}] ${e.title} (${owner?.name || "全員"})\n`;
    md += `- **ID**: \`${e.id}\`\n`;
    md += `- **カテゴリ**: ${e.category}\n`;
    if (e.acquisitionCondition) {
      md += `- **入手条件**: ${e.acquisitionCondition}\n`;
    }
    md += `- **内容**: ${e.description}\n`;
    if (e.glossaryNote) {
      md += `- **用語解説（下部余白）**: ${e.glossaryNote}\n`;
    }
    md += `\n`;
  });
  md += `---\n\n`;

  // --- 第5章：クジラ言語・暗号マトリクス ---
  md += `## 🐋 第5章：クジラ言語・暗号マトリクス（8語新言語祝詞の体系）\n\n`;
  md += `### 5-1. 単語リスト（${crypticWords.length}語）\n`;
  crypticWords.forEach((w) => {
    const holder = chars.find((c) => c.id === w.assignedCharId);
    md += `- **[${w.symbol}] ${w.meaning}** (\`${w.id}\` / 音響特性: ${w.soundPattern || "―"} / 保有担当: ${holder?.name || w.assignedCharId || "全員"} / 出典: ${w.clueSource || "―"})\n`;
  });
  md += `\n`;
  md += `### 5-2. 完成メッセージ文法ルール\n`;
  md += `- **正解シーケンス**: [人間] ➔ [クジラ] ➔ [約束] ➔ [海の下の火山] ➔ [北に向かう] ➔ [探せ] ➔ [巨大な餌] ➔ [集まれ]\n`;
  md += `- **完成文面**: 『${project?.crypticGrammar?.combinedMessage || "人とクジラの約束。海の下の火山を北に向かって探せ。巨大な餌に集まれ"}』\n`;
  md += `- **文法解説**: ${project?.crypticGrammar?.ruleDescription || "太古の盟約の証である「人とクジラの約束」を冒頭に提示し、巨大生物が潜む「海の下の火山を北へ探せ」という位置・行動指示を与え、最後に「巨大な餌に集まれ」という本能的捕食号令で太平洋全域のクジラ群を駿河湾へ集結させる3部構成。"}\n`;

  return md;
}

/**
 * HTMLエスケープヘルパー
 */
function escapeHtml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * ブラウザ標準の印刷ダイアログ（A4白背景・インク節約・改ページ対応）を起動するユーティリティ
 * ポップアップブロックに邪魔されないよう隠しiframe方式で即座に印刷プレビューを開きます
 */
export function printDocumentText(title: string, markdownOrText: string, imageUrl?: string): void {
  if (typeof window === "undefined") return;

  // Markdownテキストを見やすいHTML構造へ簡易変換
  const lines = (markdownOrText || "").split("\n");
  let htmlBody = "";
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.startsWith("# ")) {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      htmlBody += `<h1>${escapeHtml(line.slice(2))}</h1>`;
    } else if (line.startsWith("## ")) {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      htmlBody += `<h2>${escapeHtml(line.slice(3))}</h2>`;
    } else if (line.startsWith("### ")) {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      htmlBody += `<h3>${escapeHtml(line.slice(4))}</h3>`;
    } else if (line.startsWith("#### ")) {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      htmlBody += `<h4>${escapeHtml(line.slice(5))}</h4>`;
    } else if (line === "---") {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      htmlBody += `<hr class="section-divider" />`;
    } else if (line.startsWith("- ") || line.startsWith("  - ")) {
      if (!inList) { htmlBody += "<ul>"; inList = true; }
      const isSub = line.startsWith("  - ");
      const content = escapeHtml(isSub ? line.slice(4) : line.slice(2))
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/`(.+?)`/g, "<code>$1</code>");
      htmlBody += `<li class="${isSub ? "sub-item" : ""}">${content}</li>`;
    } else if (line === "") {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      htmlBody += `<div class="spacer"></div>`;
    } else {
      if (inList) { htmlBody += "</ul>"; inList = false; }
      const formatted = escapeHtml(line)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/`(.+?)`/g, "<code>$1</code>");
      htmlBody += `<p>${formatted}</p>`;
    }
  }
  if (inList) {
    htmlBody += "</ul>";
  }

  if (imageUrl && (/^https?:\/\//.test(imageUrl) || imageUrl.startsWith('/') || /^data:image\/(png|jpeg|webp);base64,/.test(imageUrl))) {
    htmlBody += `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" style="display:block;max-width:100%;height:auto;margin:12px auto;" />`;
  }

  const fullHtml = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 16mm;
    }
    body {
      font-family: "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif;
      color: #111827;
      background: #ffffff;
      line-height: 1.65;
      font-size: 10.5pt;
      margin: 0;
      padding: 0;
    }
    h1 {
      font-size: 18pt;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 6px;
      margin-top: 0;
      margin-bottom: 8px;
      color: #0f172a;
    }
    h2 {
      font-size: 14pt;
      background: #f1f5f9;
      border-left: 5px solid #334155;
      padding: 6px 10px;
      margin-top: 22px;
      margin-bottom: 10px;
      color: #0f172a;
      page-break-after: avoid;
    }
    h3 {
      font-size: 12pt;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
      margin-top: 16px;
      margin-bottom: 8px;
      color: #1e293b;
      page-break-after: avoid;
    }
    h4 {
      font-size: 10.5pt;
      margin-top: 12px;
      margin-bottom: 4px;
      color: #334155;
      page-break-after: avoid;
    }
    p {
      margin: 4px 0;
      white-space: pre-wrap;
    }
    ul {
      margin: 4px 0 8px 0;
      padding-left: 20px;
    }
    li {
      margin-bottom: 3px;
    }
    li.sub-item {
      margin-left: 16px;
      list-style-type: circle;
    }
    code {
      font-family: monospace;
      background: #f1f5f9;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 9.5pt;
    }
    hr.section-divider {
      border: none;
      border-top: 1px dashed #94a3b8;
      margin: 18px 0;
    }
    .spacer {
      height: 6px;
    }
  </style>
</head>
<body>
  ${htmlBody}
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(fullHtml);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 3000);
    }, 250);
  }
}

/**
 * HTMLエスケープヘルパー
 */
function escapeHtmlForB5(str: string = ""): string {
  const escaped = str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
  // Allow safe ruby tags for furigana in handouts
  return escaped
    .replace(/&lt;ruby&gt;/g, "<ruby>")
    .replace(/&lt;\/ruby&gt;/g, "</ruby>")
    .replace(/&lt;rt&gt;/g, "<rt>")
    .replace(/&lt;\/rt&gt;/g, "</rt>");
}

export const CHARACTER_NAME_RUBIES: Record<string, string> = {
  "pc-1": "あ さ し お",
  "pc-2": "か い は ま",
  "pc-3": "さ か な ぎ",
  "pc-4": "た ち う お",
  "pc-5": "な み よ り",
  "pc-6": "は つ せ",
  "pc-7": "な が つ",
};

export const CHARACTER_COMPACT_RUBIES: Record<string, string> = {
  "pc-1": "あさしお",
  "pc-2": "かいはま",
  "pc-3": "さかなぎ",
  "pc-4": "たちうお",
  "pc-5": "なみより",
  "pc-6": "はつせ",
  "pc-7": "ながつ",
};

/**
 * キャラクター名からカッコ表記「（あさしお）」等を除去し、純粋な漢字表記のみを抽出するヘルパー
 */
export function cleanCharacterName(name: string = ""): string {
  return name.replace(/（[^）]*）|\([^)]*\)/g, "").trim();
}

/**
 * JIS B5サイズ（182mm × 257mm）用 キャラクターハンドアウト（3枚組）HTML生成
 * 1枚目：表紙シート（肩書きと名前のみ・白地印刷配慮・最初にプレイヤー達が見る）
 * 2枚目：チームメンバー紹介シート（全7名一覧・自分はグレー表示・公開プロフィール掲載）
 * 3枚目：個人秘匿シート（あなたの内面・行動指針 ＆ あなたの記憶 ＆ 最後に自己紹介ロールプレイ台詞）
 */
export function generateB5HandoutSingleHtml(
  c: Character,
  projectTitle: string,
  index: number,
  allCharacters?: Character[]
): string {
  const characters = allCharacters && allCharacters.length > 0 ? allCharacters : [c];
  const memoryText = [c.introduction, c.handout?.backgroundTimeline]
    .filter(Boolean)
    .join("\n\n");

  const locationText =
    c.location === "headquarters" ? "海上保安庁東京本部" : "小笠原・現地救難隊";

  const ruby = CHARACTER_NAME_RUBIES[c.id] || "";

  /* ----------------------------------------------------
     【1枚目】表紙シート（肩書きと名前のみ・白地・最初にプレイヤー達が見る）
     ---------------------------------------------------- */
  const page1Html = `
  <div class="b5-sheet b5-sheet-cover">
    <!-- ヘッダー -->
    <div class="header-band">
      <div class="header-left">
        <span class="sub-title">合同対策本部 公式記録資料</span>
        <span class="project-title">『${escapeHtmlForB5(projectTitle)}』</span>
      </div>
      <div class="header-right">
        <span class="location-badge">拠点：${locationText}</span>
      </div>
    </div>

    <!-- 中央配役カード（白地・格式ある二重枠・省インク印刷仕様） -->
    <div class="cover-card">
      <div class="cover-location-tag">${locationText}</div>
      <div class="cover-profession">${escapeHtmlForB5(c.profession)}</div>
      ${ruby ? `<div class="cover-ruby">${ruby}</div>` : ""}
      <div class="cover-name">${escapeHtmlForB5(cleanCharacterName(c.name))}</div>
      <div class="cover-affiliation">合同対策本部 構成員 // 『${escapeHtmlForB5(projectTitle)}』</div>
    </div>

    <!-- フッター -->
    <div class="footer-band">
      <span>合同対策本部 記録 // JIS B5 規格ハンドアウト</span>
      <span class="page-num">B5 1/3 頁（表紙）</span>
    </div>
  </div>
  `;

  /* ----------------------------------------------------
     【2枚目】チームメンバー紹介シート（全7名一覧・自分はグレー表示）
     ---------------------------------------------------- */
  const page2Html = `
  <div class="b5-sheet b5-sheet-members">
    <!-- ヘッダー -->
    <div class="header-band">
      <div class="header-left">
        <span class="sub-title">合同対策本部 チーム編成</span>
        <span class="project-title">『${escapeHtmlForB5(projectTitle)}』</span>
      </div>
      <div class="header-right">
        <span class="public-badge">【公開情報】対策本部 参加メンバー一覧（全${characters.length}名）</span>
      </div>
    </div>

    <!-- サブガイドバー -->
    <div class="members-guide-bar">
      <span>※自己紹介フェーズや議論の際、各PCの役職や公開プロフィールを手元で確認できる一覧シートです</span>
      <span class="self-notice">（※灰色の枠は【あなた】です）</span>
    </div>

    <!-- メンバー一覧（全7名） -->
    <div class="members-list">
      ${characters
        .map((m) => {
          const isSelf = m.id === c.id;
          const mRuby = CHARACTER_COMPACT_RUBIES[m.id] || "";
          const mLoc = m.location === "headquarters" ? "東京本部" : "小笠原現地";
          return `
        <div class="member-card ${isSelf ? "member-card-self" : ""}">
          <div class="member-badge-col">
            <span class="member-loc-tag">${mLoc}</span>
            ${isSelf ? '<span class="member-self-tag">あなた</span>' : ""}
          </div>
          <div class="member-info-col">
            <div class="member-header-row">
              <div class="member-name-group">
                <ruby class="member-name">${escapeHtmlForB5(cleanCharacterName(m.name))}${mRuby ? `<rt>${mRuby}</rt>` : ""}</ruby>
              </div>
              <div class="member-profession">${escapeHtmlForB5(m.profession)}</div>
            </div>
            <div class="member-profile">
              ${escapeHtmlForB5(m.handout?.publicProfile || "").replace(/\n/g, " ")}
            </div>
          </div>
        </div>
        `;
        })
        .join("")}
    </div>

    <!-- フッター -->
    <div class="footer-band">
      <span>合同対策本部 記録 // JIS B5 規格ハンドアウト</span>
      <span class="page-num">B5 2/3 頁（メンバー紹介）</span>
    </div>
  </div>
  `;

  /* ----------------------------------------------------
     【3枚目】個人秘匿シート（内面・記憶・自己紹介ロールプレイ台詞）
     ---------------------------------------------------- */
  const page3Html = `
  <div class="b5-sheet b5-sheet-secret">
    <!-- ヘッダー（3段スタック構造） -->
    <div class="secret-header-band">
      <div class="secret-header-sub">合同対策本部</div>
      <div class="secret-header-main">
        <div class="secret-header-title">個人記録　${escapeHtmlForB5(cleanCharacterName(c.name))}</div>
        <div class="location-badge">拠点：${locationText}</div>
      </div>
      <div class="secret-confidential-bar">
        【非公開情報】他のプレイヤーには見せないでください
      </div>
    </div>

    <!-- ① あなたの内面・行動指針（2列グリッド） -->
    <div class="internal-drama-section">
      <div class="section-title-bar">
        <span class="section-title">🔒 あなたの内面・行動指針</span>
      </div>
      <div class="grid-2col">
        <!-- 誇り・信条 -->
        <div class="card card-pride">
          <div class="card-sub-header pride-header">✦ 誇り・信条・行動指針</div>
          <div class="card-content">
            ${escapeHtmlForB5(c.handout?.internalDrama?.pride || "").replace(/\n/g, "<br/>")}
          </div>
        </div>

        <!-- 過去の喪失・悔恨 -->
        <div class="card card-loss">
          <div class="card-sub-header loss-header">✦ 過去の喪失・悔恨</div>
          <div class="card-content">
            ${escapeHtmlForB5(c.handout?.internalDrama?.loss || "").replace(/\n/g, "<br/>")}
          </div>
        </div>
      </div>
    </div>

    <!-- ② あなたの記憶（全幅・ゆったりと読める時系列・背景情報） -->
    <div class="card card-memory">
      <div class="card-header memory-header">
        <span class="card-title">📖 あなたの記憶（当日の状況・背景情報）</span>
      </div>
      <div class="memory-content">
        ${escapeHtmlForB5(memoryText).replace(/\n/g, "<br/>")}
      </div>
    </div>

    <!-- ③ 自己紹介（開始時のセリフ） -->
    <div class="card card-intro">
      <div class="card-header intro-header">
        <span class="card-title">💬 自己紹介（開始時ロールプレイ台詞）</span>
        <span class="intro-hint">※ゲーム開始の自己紹介フェーズでそのまま音読してください</span>
      </div>
      <div class="card-content quote-content">
        ${escapeHtmlForB5(c.handout?.handoutBody || "").replace(/\n/g, "<br/>")}
      </div>
    </div>

    <!-- フッター -->
    <div class="footer-band">
      <span>合同対策本部 記録 // JIS B5 規格ハンドアウト</span>
      <span class="page-num">B5 3/3 頁（個人秘匿シート）</span>
    </div>
  </div>
  `;

  return `
    ${page1Html}
    ${page2Html}
    ${page3Html}
  `;
}

/**
 * B5印刷用共通スタイルシート定義
 */
export const B5_HANDOUT_PRINT_STYLES = `
  @page {
    size: B5 portrait;
    margin: 6mm 8mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Yu Gothic Medium", "Segoe UI", Roboto, Meiryo, sans-serif;
    font-size: 10pt;
    line-height: 1.45;
  }
  .b5-character-package {
    display: contents;
  }
  .b5-sheet {
    width: 100%;
    height: 232mm;
    max-height: 232mm;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
    page-break-after: always !important;
    break-after: page !important;
    overflow: hidden;
  }
  .b5-sheet:last-child,
  .b5-character-package:last-child .b5-sheet:last-child {
    page-break-after: auto !important;
    break-after: auto !important;
  }
  .header-band {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 3.5px;
    margin-bottom: 3px;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sub-title {
    font-size: 8pt;
    font-weight: 700;
    color: #64748b;
    letter-spacing: 0.05em;
  }
  .project-title {
    font-size: 9.5pt;
    font-weight: 900;
    color: #0f172a;
  }
  .header-right {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .confidential-badge {
    background: #0f172a;
    color: #ffffff;
    font-size: 7.5pt;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 3px;
    letter-spacing: 0.05em;
  }
  .public-badge {
    background: #1e3a8a;
    color: #ffffff;
    font-size: 7.5pt;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 3px;
    letter-spacing: 0.05em;
  }
  .location-badge {
    border: 1px solid #cbd5e1;
    background: #f1f5f9;
    color: #334155;
    font-size: 7.5pt;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 3px;
  }

  /* 1枚目：表紙（役職・氏名） */
  .cover-card {
    margin: auto 0;
    padding: 38px 28px;
    background: #ffffff;
    border: 3px double #0f172a;
    border-radius: 6px;
    color: #0f172a;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .cover-location-tag {
    font-size: 10pt;
    font-weight: 700;
    color: #334155;
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    padding: 3px 14px;
    border-radius: 4px;
    letter-spacing: 0.05em;
    margin-bottom: 16px;
  }
  .cover-profession {
    font-size: 15pt;
    font-weight: 800;
    color: #1e293b;
    margin-bottom: 16px;
    letter-spacing: 0.05em;
  }
  .cover-ruby {
    font-size: 12pt;
    font-weight: 700;
    color: #475569;
    letter-spacing: 0.25em;
    padding-left: 0.25em;
    margin-bottom: 5px;
  }
  .cover-name {
    font-size: 34pt;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: 0.18em;
    padding-left: 0.18em;
    line-height: 1.1;
    margin-bottom: 20px;
  }
  .cover-affiliation {
    font-size: 9.5pt;
    font-weight: 600;
    color: #64748b;
    border-top: 1px solid #e2e8f0;
    padding-top: 12px;
    width: 60%;
    letter-spacing: 0.05em;
  }

  /* 2枚目：チームメンバー紹介シート */
  .b5-sheet-members {
    justify-content: flex-start;
    gap: 5px;
  }
  .b5-sheet-members .footer-band {
    margin-top: auto;
  }
  .members-guide-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    padding: 2.5px 8px;
    font-size: 7.5pt;
    color: #475569;
    font-weight: 600;
    margin-bottom: 2px;
  }
  .self-notice {
    color: #64748b;
    font-weight: 700;
  }
  .members-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: none;
  }
  .member-card {
    display: flex;
    align-items: stretch;
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    background: #ffffff;
    padding: 4px 8px;
    gap: 8px;
  }
  .member-card-self {
    background: #f8fafc !important;
    border-color: #cbd5e1 !important;
  }
  .member-card-self .member-name,
  .member-card-self .member-name rt,
  .member-card-self .member-profession,
  .member-card-self .member-profile {
    color: #94a3b8 !important;
  }
  .member-badge-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2.5px;
    min-width: 56px;
    border-right: 1px solid #e2e8f0;
    padding-right: 6px;
  }
  .member-loc-tag {
    font-size: 7pt;
    font-weight: 700;
    background: #e2e8f0;
    color: #475569;
    padding: 1px 4px;
    border-radius: 2px;
    white-space: nowrap;
  }
  .member-self-tag {
    font-size: 7pt;
    font-weight: 800;
    background: #94a3b8;
    color: #ffffff;
    padding: 1px 4px;
    border-radius: 2px;
    white-space: nowrap;
  }
  .member-info-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 1.5px;
  }
  .member-header-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .member-name {
    font-size: 11pt;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: 0.05em;
  }
  .member-name rt {
    font-size: 6.5pt;
    color: #64748b;
  }
  .member-profession {
    font-size: 8.5pt;
    font-weight: 700;
    color: #475569;
  }
  .member-profile {
    font-size: 13.5px;
    line-height: 1.4;
    color: #334155;
  }

  /* 3枚目：個人秘匿シート */
  .b5-sheet-secret {
    justify-content: flex-start;
    gap: 6px;
  }
  .b5-sheet-secret .footer-band {
    margin-top: auto;
  }
  .secret-header-band {
    display: flex;
    flex-direction: column;
    gap: 2px;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 3.5px;
    margin-bottom: 3px;
  }
  .secret-header-sub {
    font-size: 8.5pt;
    font-weight: 700;
    color: #64748b;
    letter-spacing: 0.05em;
  }
  .secret-header-main {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .secret-header-title {
    font-size: 13pt;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: 0.05em;
  }
  .secret-confidential-bar {
    background: #0f172a;
    color: #ffffff;
    font-size: 8.5pt;
    font-weight: 800;
    padding: 2.5px 8px;
    border-radius: 3px;
    letter-spacing: 0.08em;
    text-align: center;
    margin-top: 1px;
  }
  .grid-2col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
  }
  .card {
    border-radius: 5px;
    border: 1px solid #cbd5e1;
    padding: 6px 9px;
    background: #ffffff;
  }
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 2.5px;
    margin-bottom: 4px;
  }
  .card-title {
    font-size: 9pt;
    font-weight: 800;
    color: #1e293b;
  }
  .card-intro {
    background: #eef2ff;
    border-color: #c7d2fe;
    padding: 6px 9px;
  }
  .intro-hint {
    font-size: 7pt;
    color: #4f46e5;
    font-weight: 600;
  }
  .quote-content {
    font-style: italic;
    border-left: 3px solid #6366f1;
    padding-left: 8px;
    color: #0f172a;
    font-size: 14px;
    line-height: 1.48;
  }
  .internal-drama-section {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .section-title-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 2px;
  }
  .section-title {
    font-size: 9pt;
    font-weight: 800;
    color: #0f172a;
  }
  .card-pride {
    background: #fffbeb;
    border-color: #fde68a;
  }
  .pride-header {
    font-size: 8.5pt;
    font-weight: 700;
    color: #78350f;
    border-bottom: 1px solid #fde68a;
    padding-bottom: 2px;
    margin-bottom: 3px;
  }
  .card-loss {
    background: #f8fafc;
    border-color: #e2e8f0;
  }
  .loss-header {
    font-size: 8.5pt;
    font-weight: 700;
    color: #334155;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 2px;
    margin-bottom: 3px;
  }
  .card-pride .card-content,
  .card-loss .card-content {
    font-size: 13.5px;
    line-height: 1.45;
    color: #0f172a;
  }
  .card-memory {
    background: #ffffff;
    border-color: #cbd5e1;
    padding: 6px 9px;
    flex: none;
    display: flex;
    flex-direction: column;
  }
  .memory-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 2.5px;
    margin-bottom: 4px;
  }
  .memory-content {
    font-size: 14px;
    line-height: 1.48;
    color: #0f172a;
  }
  .footer-band {
    margin-top: 3px;
    border-top: 1px solid #e2e8f0;
    padding-top: 2.5px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7pt;
    color: #64748b;
  }
  .page-num {
    font-family: monospace;
  }
  ruby {
    ruby-align: center;
  }
  rt {
    font-size: 0.55em;
    letter-spacing: 0;
    line-height: 1;
    font-weight: normal;
  }
`;

/**
 * JIS B5サイズ印刷ダイアログ実行（単体または全員分一括）
 */
export function printCharacterHandoutsB5(
  characters: Character[],
  projectTitle: string,
  selectedCharId?: string
): void {
  const targetChars = selectedCharId
    ? characters.filter((c) => c.id === selectedCharId)
    : characters;

  if (targetChars.length === 0) return;

  const pagesHtml = targetChars
    .map((c, idx) => {
      const origIndex = characters.findIndex((orig) => orig.id === c.id);
      const sheetHtml = generateB5HandoutSingleHtml(
        c,
        projectTitle,
        origIndex >= 0 ? origIndex : idx,
        characters
      );
      return `<div class="b5-character-package">${sheetHtml}</div>`;
    })
    .join("\n");

  const fullHtml = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtmlForB5(projectTitle)} - B5 個人ハンドアウト</title>
  <style>
    ${B5_HANDOUT_PRINT_STYLES}
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(fullHtml);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 3000);
    }, 450);
  }
}
