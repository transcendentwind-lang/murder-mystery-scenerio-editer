"use client";

import { scenarioAssetUrl } from "@/scenarios/catalog";

import React, { useState, useEffect } from "react";
import { useProjectProgress, useProjectTimer } from "@/hooks/useProjectProgress";
import { useInvestigationSelections } from "@/hooks/useInvestigationSelections";
import { MMProject } from "@/types/schema";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Download,
  Copy,
  Check,
  Radio,
  Clock,
  FileText,
  AlertTriangle,
  Navigation,
  Image as ImageIcon,
  Eye,
  X,
  Search,
  Building2,
  Anchor,
  HelpCircle,
  Flame,
  Maximize2,
  ExternalLink,
  Radar,
  Scroll,
  Shield,
  ShieldAlert,
  Scale,
  Users,
  EyeOff,
  Compass,
  Printer,
  Sparkles,
  PhoneCall,
  ChevronLeft,
  ChevronRight,
  Monitor,
} from "lucide-react";
import { audioEngine } from "@/utils/audioSynth";
import { DAILY_COMMANDER_BRIEFINGS, SPECIAL_CHARACTER_CARDS } from "@/utils/initialProjectData";
import { GM_DAY_FLOWCHARTS } from "@/utils/gmFlowchartData";
import { GmOnePageFlowchart } from "./GmOnePageFlowchart";
import { generateSynopsisMarkdown, generateFullScriptMarkdown, printDocumentText } from "@/utils/scriptGenerator";
import { EruptionMonitoringChart } from "./EruptionMonitoringChart";
import { Day3TacticalMap } from "./Day3TacticalMap";
import { Day1NauticalMap } from "./Day1NauticalMap";
import { ResetProgressButton } from "./ResetProgressButton";

export interface Day2ActionOption {
  id: string;
  title: string;
  organization: string;
  evidenceId: string;
  badge: string;
  summary: string;
  detail: string;
  hasPhoto?: boolean;
  hasDocument?: boolean;
  documentUrl?: string;
  hasAudio?: boolean;
  audioCue?: string;
}

export const TOKYO_ACTIONS: Day2ActionOption[] = [
  {
    id: "T-1",
    title: "T-1: 防衛省　小笠原周辺海域の水中聴音網（パッシブソナー網）データの照会",
    organization: "防衛省 / 海上自衛隊",
    evidenceId: "ev-sonar-shadow",
    badge: "水中聴音網",
    summary: "防衛省の水中聴音網（パッシブソナー網）の探知ログの照会。この生物は自ら周期的な振動をしており、海中に重低音が響いていることが分かった。複数拠点に設置されている水中聴音網（パッシブソナー網）により、水中物体の位置と移動方向が推定できた。それによると、【水深800m以深を一定のペースで北上】する深海生物が伊豆・小笠原海溝沿いを移動中であると考えられる。",
    detail: "防衛省の水中聴音網（パッシブソナー網）の探知ログの照会。この生物は自ら周期的な振動をしており、海中に重低音が響いていることが分かった。複数拠点に設置されている水中聴音網（パッシブソナー網）により、水中物体の位置と移動方向が推定できた。それによると、【水深800m以深を一定のペースで北上】する深海生物が伊豆・小笠原海溝沿いを移動中であると考えられる。",
  },
  {
    id: "T-2",
    title: "T-2: 西之島避難船舶の無線傍受ログ解析",
    organization: "海上保安庁 警備救難部",
    evidenceId: "ev-evacuation-radio-log",
    badge: "通信傍受",
    summary: "海上保安庁による西之島周辺避難船舶の交信記録。複数船舶より『噴火前に、見たこともないほど巨大な黒い生物の影が海中を移動していた。その後に西之島の噴火の煙が見えた』との入電が記録されていた。【巨大生物の通過が西之島の噴火に先行している】証言が複数ある。",
    detail: "海上保安庁による西之島周辺避難船舶の交信記録。複数船舶より『噴火前に、見たこともないほど巨大な黒い生物の影が海中を移動していた。その後に西之島の噴火の煙が見えた』との入電が記録されていた。【巨大生物の通過が西之島の噴火に先行している】証言が複数ある。",
  },
  {
    id: "T-3",
    title: "T-3: 海保捜索機MA722 巨大生物の航空偵察レポート（空撮写真）",
    organization: "海上保安庁 羽田航空基地",
    evidenceId: "ev-aerial-recon-report",
    badge: "航空写真",
    summary: "海上保安庁の航空機「みずなぎ2号」による西之島周辺海域の航空偵察レポート。突発噴火に伴う海面の変色域（赤褐色）の拡大状況と、漂流する軽石筏の分布を撮影・記録。上空からの目視観測において、変色海域の縁辺部周辺に【長さ数十メートルに及ぶ黒い帯状の影】が波を立てながら動いていたとの観測員所見が付記され、水深10〜20mと見られる巨大な影と、明瞭な航跡波（ケルビン波）を撮影した写真が確認できた。",
    detail: "海上保安庁の航空機「みずなぎ2号」による西之島周辺海域の航空偵察レポート。突発噴火に伴う海面の変色域（赤褐色）の拡大状況と、漂流する軽石筏の分布を撮影・記録。上空からの目視観測において、変色海域の縁辺部周辺に【長さ数十メートルに及ぶ黒い帯状の影】が波を立てながら動いていたとの観測員所見が付記され、水深10〜20mと見られる巨大な影と、明瞭な航跡波（ケルビン波）を撮影した写真が確認できた。",
    hasPhoto: true,
  },
];

export const FIELD_ACTIONS: Day2ActionOption[] = [
  {
    id: "F-1",
    title: "F-1: 遭難船スクリュー付着物の生体組織鑑定",
    organization: "小笠原水産センター / 研究所",
    evidenceId: "ev-propeller-tissue",
    badge: "生体組織鑑定",
    summary: "スクリューによってちぎれた生体組織を確認すると、軟体動物特有の柔軟性のある筋肉組織と、大きな吸盤とその内側に特徴的なリング状の硬い歯（キチン質の爪状構造）が並んでいた。水深600m以深に生息する【ダイオウイカの触手】と特定。Day 1で船を襲いスクリューを止めた生物の正体であることが判明した。しかし、記録されている通常のダイオウイカ（全長十数m）では、スクリューを止めるほどの力を出すことは考えにくい。",
    detail: "スクリューによってちぎれた生体組織を確認すると、軟体動物特有の柔軟性のある筋肉組織と、大きな吸盤とその内側に特徴的なリング状の硬い歯（キチン質の爪状構造）が並んでいた。水深600m以深に生息する【ダイオウイカの触手】と特定。Day 1で船を襲いスクリューを止めた生物の正体であることが判明した。しかし、記録されている通常のダイオウイカ（全長十数m）では、スクリューを止めるほどの力を出すことは考えにくい。",
  },
  {
    id: "F-2",
    title: "F-2: 遭難漁船・ホエールウォッチング船長の目撃聴取",
    organization: "二見港 漁業協同組合",
    evidenceId: "ev-fisherman-guide-testimony",
    badge: "ベテラン目撃調書",
    summary: "二見港での事情聴取。通常の成体マッコウクジラ（15〜18m）とは比較にならない規格外の巨大さであり、クジラ特有の潮吹きも一切確認されなかった。触手のようなものがあり、【推定では100m近く】はあったという。また、北へと向かっていることと、水中に入れたマイクから【クジラとは異なる重低音の鳴き声のようなもの】を発していることが確認できた。",
    detail: "二見港での事情聴取。通常の成体マッコウクジラ（15〜18m）とは比較にならない規格外の巨大さであり、クジラ特有の潮吹きも一切確認されなかった。触手のようなものがあり、【推定では100m近く】はあったという。また、北へと向かっていることと、水中に入れたマイクから【クジラとは異なる重低音の鳴き声のようなもの】を発していることが確認できた。",
  },
  {
    id: "F-3",
    title: "F-3: 巨大生物を目撃したベテランダイバーからの聴取",
    organization: "小笠原村診療所 救護所",
    evidenceId: "ev-diver-trauma-record",
    badge: "潜水士カルテ",
    summary: "潜水士からの事情聴取調書。西之島近海の水深40mから深海を見下ろした際、【巨大な黒い影の中で無数の触手のようなものがうごめき、絡み合っている異様な姿】を目撃。海中では音源の方向が特定しにくいものの、繰り返し【その巨体から内臓を揺らすような激しい振動を感じ、しばらくして西之島が噴火】したと証言している。",
    detail: "潜水士からの事情聴取調書。西之島近海の水深40mから深海を見下ろした際、【巨大な黒い影の中で無数の触手のようなものがうごめき、絡み合っている異様な姿】を目撃。海中では音源の方向が特定しにくいものの、繰り返し【その巨体から内臓を揺らすような激しい振動を感じ、しばらくして西之島が噴火】したと証言している。",
  },
  {
    id: "F-4",
    title: "F-4: 小笠原気象観測所の海底地震計・移動震源と特殊振動解析",
    organization: "気象庁 小笠原気象観測所",
    evidenceId: "ev-moving-epicenter",
    badge: "海底地震計・特殊振動解析",
    summary: "気象庁小笠原観測所の地震計データ。西之島の噴火以前に海底のマグマの上昇や熱水の移動に伴う振動周波を検知。この振動周波は南から北に向かって線を引くように伸びており、【西之島周辺のマグマが南側から刺激されていた】ことが判明した。また、火山の噴火にともなって地震も検出されている。",
    detail: "気象庁小笠原観測所の地震計データ。西之島の噴火以前に海底のマグマの上昇や熱水の移動に伴う振動周波を検知。この振動周波は南から北に向かって線を引くように伸びており、【西之島周辺のマグマが南側から刺激されていた】ことが判明した。また、火山の噴火にともなって地震も検出されている。",
  },
];

// Day 1 失敗時ペナルティによって Day 2 以降の調査枠へ繰り越される NPC 証言カード定義
export const DAY1_CARRYOVER_FIELD_ACTIONS: Day2ActionOption[] = [
  {
    id: "F-0A",
    title: "F-0A（Day 1繰越）: 救助したチャーター船『船長の証言』の聴取",
    organization: "小笠原救護所 / 二見港",
    evidenceId: "ev-captain-testimony",
    badge: "Day 1繰越・船長証言",
    summary:
      "民間チャーター船「パパズドルフィン」船長からの事情聴取。スクリューが何かに巻き付かれたように故障し電源も喪失した。船の下にいた生物は潮吹きや尾の見え方からしてクジラではない。乗せたダイバーたちは1ヶ月前から頻繁にダイブを繰り返しており、直後に帰京した。",
    detail:
      "民間チャーター船「パパズドルフィン」船長からの事情聴取調書。『船はスクリューが何かに巻き付かれたように故障して、計器類も電源も壊れてお手上げになっちゃったんだ。船の下に何かいたみたいだけど、【あれはクジラなんかじゃないと思うねぇ。クジラなら潮吹きや潜水の際の尾が見えたりという行動があるもんだけど、そんな様子はなかった】んでね』『今日乗せたダイバーたちは【この1ヶ月前ぐらいから頻繁にダイブ】を繰り返していて、だいぶ手慣れた様子だった。あのあとすぐに帰ると言っていたよ』",
  },
  {
    id: "F-0B",
    title: "F-0B（Day 1繰越）: 救助したダイバーの『大型冷凍ボックス』と証言の確認",
    organization: "二見港 船客待合所",
    evidenceId: "ev-diver-box-photo",
    badge: "Day 1繰越・ダイバー証言",
    summary:
      "救助された謎のダイバーグループは酸素ボンベ等を船に残したまま、【重さ約30kgほどの異常な重量感がある大型冷凍ボックス】を抱えて巡視船に乗り込み、『目的のものが収集できた』と言い残しておがさわら丸で去っていった。",
    detail:
      "救助された謎のダイバーグループは、酸素ボンベなどの装備は船に残したまま、魚釣り用の少し大型のプラスチック製冷凍ボックス（クーラーボックス）を抱えて巡視船に乗り込んできた。海から引き揚げて箱に入れられるサイズだが、【重さ約30kgほどのずっしりとした異常な重量感】があった。『助かりました。船の下に何かいたみたいですね、ただの大型クジラですよ。この箱ですか？ 近辺での魚の生態調査で採集した魚が入っているんです。大変でしたがこれで目的のものが無事に収集できましたので、これ以上皆様にご迷惑をおかけすることはありません』そう言い残し、直後に出港したおがさわら丸で去っていった。",
  },
];

// ==========================================
// Day 3 合議制アクション（旧Day 4から前倒し新設）
// ==========================================
export const DAY3_TOKYO_ACTIONS: Day2ActionOption[] = [
  {
    id: "T-3A",
    title: "T-3A: 隕石について調べる",
    organization: "科学警察研究所 / 防衛装備庁 先端技術研究所",
    evidenceId: "ev-tokyo-meteorite-analysis",
    badge: "隕石精密分析",
    summary: "1ヶ月前の流星雨の際、朝潮危機管理官が小笠原の海岸で拾い東京へ持ち帰っていた小さな隕石片の精密分析。この隕石は【強い磁気特性】を持ち、さらに【海水に浸けることで隕石内の微量金属が溶出】することが判明。また、これまでに地球上に落ちてきた隕石とも共通点が多く見られる。",
    detail: "1ヶ月前の流星雨の際、朝潮危機管理官が小笠原の海岸で拾い東京へ持ち帰っていた小さな隕石片の精密分析。この隕石は【強い磁気特性】を持ち、さらに【海水に浸けることで隕石内の微量金属が溶出】することが判明。また、これまでに地球上に落ちてきた隕石とも共通点が多く見られる。",
  },
  {
    id: "T-3B",
    title: "T-3B: 八丈島の火山性微動について調べる",
    organization: "気象庁 地震火山部 / 防衛省",
    evidenceId: "ev-hachijo-tremor-analysis",
    badge: "八丈島微動解析",
    summary: "八丈島・青ヶ島の地震計データと防衛省の水中聴音網（パッシブソナー網）の解析。防衛省の水中聴音網（パッシブソナー網）での巨大生物の位置と、地震計データによる火山性微動とは同じ場所で起きている。【巨大生物が海底で起こす特別な振動が、海底のマグマ溜まりを刺激】している可能性がある。物体は一定の北上ペースを正確に維持し、伊豆諸島沿いの海底を北上し続けている。",
    detail: "八丈島・青ヶ島の地震計データと防衛省の水中聴音網（パッシブソナー網）の解析。防衛省の水中聴音網（パッシブソナー網）での巨大生物の位置と、地震計データによる火山性微動とは同じ場所で起きている。【巨大生物が海底で起こす特別な振動が、海底のマグマ溜まりを刺激】している可能性がある。物体は一定の北上ペースを正確に維持し、伊豆諸島沿いの海底を北上し続けている。",
  },
  {
    id: "T-3C",
    title: "T-3C: 八丈島の島民からの情報を調べる",
    organization: "八丈島総合開発センター / 底土港漁協 / 島嶼警察署",
    evidenceId: "ev-hachijo-resident-and-sonar",
    badge: "八丈島島民証言",
    summary: "八丈島・三宅島の神社に古くから保管・奉納されていた【隕石が、この一カ月の間に何者かによって組織的に盗み出されていた】と発覚。さらに【青ヶ島沖や八丈島付近の海へ不審船から海中へ何らかの物体を投棄】していた目撃証言も得られた。",
    detail: "八丈島・三宅島の神社に古くから保管・奉納されていた【隕石が、この一カ月の間に何者かによって組織的に盗み出されていた】と発覚。さらに【青ヶ島沖や八丈島付近の海へ不審船から海中へ何らかの物体を投棄】していた目撃証言も得られた。",
  },
];

export const DAY3_FIELD_ACTIONS: Day2ActionOption[] = [
  {
    id: "F-3A",
    title: "F-3A: 小笠原気象観測所での落下隕石記録の調査",
    organization: "気象庁 小笠原気象観測所 地質研究室",
    evidenceId: "ev-ogasawara-meteorite-analysis",
    badge: "落下隕石記録",
    summary: "気象庁小笠原観測所の地質データ。古くから小笠原諸島周辺には同種の隕石が落下していた記録がある。さらに1ヶ月前の流星雨の目撃証言から、【父島南西沖に一際大きな光を放つ流星が落下】したと推定される目撃証言が複数確認できた。",
    detail: "気象庁小笠原観測所の地質データ。古くから小笠原諸島周辺には同種の隕石が落下していた記録がある。さらに1ヶ月前の流星雨の目撃証言から、【父島南西沖に一際大きな光を放つ流星が落下】したと推定される目撃証言が複数確認できた。",
  },
  {
    id: "F-3B",
    title: "F-3B: 神社での調査",
    organization: "小笠原神社",
    evidenceId: "ev-shrine-curse-stone",
    badge: "小笠原神社聞き取り",
    summary: "小笠原神社の聞き取り調査。【神社の倉庫に保管されていた隕石が組織的に盗み出されていた】ことが発覚（八丈島・三宅島でも同様の盗難）。また、神主からは神社に伝わる古文書「盟約の祝詞」が存在し、巨大な生き物や火山の噴火が見られる場合には『船で海へ出て海中に長い筒を差し入れて読み上げる』ことになっていると聞き取った。ところが今回、この古文書も盗難にあっており、儀式が進められないという。現在の神主はこの祝詞の内容は分からず、もしこの祝詞を知っているとすると、就職のために東京に出た元神主の子どもである【吉備津（きびつ）】または、島の旧家の出自を持つ神社に縁のある人物に確認するしかないという。",
    detail: "小笠原神社の聞き取り調査。【神社の倉庫に保管されていた隕石が組織的に盗み出されていた】ことが発覚（八丈島・三宅島でも同様の盗難）。また、神主からは神社に伝わる古文書「盟約の祝詞」が存在し、巨大な生き物や火山の噴火が見られる場合には『船で海へ出て海中に長い筒を差し入れて読み上げる』ことになっていると聞き取った。ところが今回、この古文書も盗難にあっており、儀式が進められないという。現在の神主はこの祝詞の内容は分からず、もしこの祝詞を知っているとすると、就職のために東京に出た元神主の子どもである【吉備津（きびつ）】または、島の旧家の出自を持つ神社に縁のある人物に確認するしかないという。",
  },
  {
    id: "F-3C",
    title: "F-3C: 救助されたダイバーたちについての調査",
    organization: "小笠原海運 二見港貨物取扱所",
    evidenceId: "ev-diver-shipping-waybill",
    badge: "貨物台帳＆職員証言",
    summary: "小笠原・二見港の貨物船運送状（送り状）およびダイバーたちの足取り調査記録。救助されたダイバーたちが持ち出した【重さ約30kgの大型冷凍ボックス】は、定期船「おがさわら丸」で東京港へ輸送された後、チャーター便トラック（貸切トラック便）へ積み替えられていた。送り状の荷受人欄には【静岡県富士山麓の住所】が記されていたが、宛名は偽名・住所には居住の形跡がなかった。荷物そのものは現地での受け取り完了の記録が残っている。現時点ではこれ以上の足取りの追跡・捜索は困難と判断されている。",
    detail: "小笠原・二見港の貨物船運送状（送り状）およびダイバーたちの足取り調査記録。救助されたダイバーたちが持ち出した【重さ約30kgの大型冷凍ボックス】は、定期船「おがさわら丸」で東京港へ輸送された後、チャーター便トラック（貸切トラック便）へ積み替えられていた。送り状の荷受人欄には【静岡県富士山麓の住所】が記されていたが、宛名は偽名・住所には居住の形跡がなかった。荷物そのものは現地での受け取り完了の記録が残っている。現時点ではこれ以上の足取りの追跡・捜索は困難と判断されている。",
  },
  {
    id: "F-3D",
    title: "F-3D: 撮影した画像の分析",
    organization: "海洋科学大学 小笠原研究所 / 小笠原救難隊",
    evidenceId: "ev-photo-deep-analysis",
    badge: "画像解析",
    summary: "Day 3に洋上捜索ヘリがカメラで捉えた写真の精密画像解析レポート。超高感度強調処理により、海面下約50mの漆黒の影には【20本以上の巨大な触手群】が存在することが判明。さらに触手の付け根部分を拡大すると、単一の巨大生物ではなく、無数のダイオウイカが互いの腕を絡め合い、泥状の分泌物で結合した【超群体（コロニー）】を形成している驚くべき構造が判明した。",
    detail: "Day 3に洋上捜索ヘリがカメラで捉えた写真の精密画像解析レポート。超高感度強調処理により、海面下約50mの漆黒の影には【20本以上の巨大な触手群】が存在することが判明。さらに触手の付け根部分を拡大すると、単一の巨大生物ではなく、無数のダイオウイカが互いの腕を絡め合い、泥状の分泌物で結合した【超群体（コロニー）】を形成している驚くべき構造が判明した。",
  },
];

// ==========================================
// Day 4 合議制アクション（即応総力体制一括開示）
// ※Day 3で未選択の項目も繰り越し調査可能
// ==========================================
export const DAY4_TOKYO_ACTIONS: Day2ActionOption[] = [];

export const DAY4_FIELD_ACTIONS: Day2ActionOption[] = [
  {
    id: "F-4A",
    title: "F-4A: 海野教授の研究ノートについての調査",
    organization: "海洋科学大学 小笠原研究所 海野研究室",
    evidenceId: "ev-asakura-notes-origin",
    badge: "学術起源＆盟約口伝ノート",
    summary: "名誉教授ロバート・ディーツ博士に師事した海野教授の学術原点と、紙ではなく口伝で伝えられてきた『座礁しかけた鯨の救出』『漂流者の救助』を通じて【島人と鯨とが助け合う約束を交わした】伝承を記した未発表ノートを回収する。",
    detail: "名誉教授ロバート・ディーツ博士に師事した海野教授の学術原点と、紙ではなく口伝で伝えられてきた『座礁しかけた鯨の救出』『漂流者の救助』を通じて【島人と鯨とが助け合う約束を交わした】伝承を記した未発表ノートを回収する。",
  },
  {
    id: "F-4D",
    title: "F-4D: 小笠原社記（抄）の調査",
    organization: "小笠原神社 倉庫",
    evidenceId: "ev-ancient-shrine-scroll",
    badge: "小笠原社記（抄）",
    summary: "小笠原神社に保管されていた古い年代記（過去の異変記録）の精査。倉庫から盗難された「盟約の祝詞」の本文そのものは記載されていないものの、江戸時代中期の記録に、過去の海底噴火と海鳴り、そして海中筒から祈りを響かせると太古の契りに応ずるが如く【数多の鯨（勇魚）が集まり来たりて深海へ突入し、事態が沈静化】した記録が確認された。",
    detail: "小笠原神社に保管されていた古い年代記（過去の異変記録）の精査。倉庫から盗難された「盟約の祝詞」の本文そのものは記載されていないものの、江戸時代中期の記録に、過去の海底噴火と海鳴り、そして海中筒から祈りを響かせると太古の契りに応ずるが如く【数多の鯨（勇魚）が集まり来たりて深海へ突入し、事態が沈静化】した記録が確認された。",
    hasDocument: true,
    documentUrl: scenarioAssetUrl("releases/images/day4_shrine_chronicle.svg"),
  },
];

export const DAY5_NEW_TOKYO_ACTIONS: Day2ActionOption[] = [
  {
    id: "T-4B",
    title: "T-5A: 都内にいる元神主の子どもの捜索",
    organization: "警視庁捜査共助課 / 小笠原神社関係者",
    evidenceId: "ev-shrine-lineage",
    badge: "元神主の子どもの口伝",
    summary: "数年前に東京へ転居した小笠原神社元神主の遺族【吉備津】に対する聴取記録。生前の父から『祝詞は声高に日本語を読むのではなく、【舌を弾いてクリック音を海中筒から放つ】ものだ』と教わっていた。祝詞の音響構成は「（ド・ドーッカッカッ）（チ・トン・チ）（ボ・ボーン・ポポ）（カ・カ・カカッ！）（チチチチチチッ！）（カ・カ・カカッ！）」であり、日本語をあてはめたとき、その盟約の祝詞は『人と勇魚（いさな）、契り（ちぎり）、小笠原（おがさわら）へ、集ひ来よ（つどひこよ）、大獲物（おおえもの）ぞ、集ひ来よ（つどひこよ）』となる。",
    detail: "数年前に東京へ転居した小笠原神社元神主の遺族【吉備津】に対する聴取記録。生前の父から『祝詞は声高に日本語を読むのではなく、【舌を弾いてクリック音を海中筒から放つ】ものだ』と教わっていた。祝詞の音響構成は「（ド・ドーッカッカッ）（チ・トン・チ）（ボ・ボーン・ポポ）（カ・カ・カカッ！）（チチチチチチッ！）（カ・カ・カカッ！）」であり、日本語をあてはめたとき、その盟約の祝詞は『人と勇魚（いさな）、契り（ちぎり）、小笠原（おがさわら）へ、集ひ来よ（つどひこよ）、大獲物（おおえもの）ぞ、集ひ来よ（つどひこよ）』となる。",
    hasAudio: true,
    audioCue: "kibitsu-click",
  },
];

export const DAY5_NEW_FIELD_ACTIONS: Day2ActionOption[] = [
  {
    id: "F-5A",
    title: "F-5A: クジラの鳴音（コーダ）に関する論文草稿の調査",
    organization: "海洋科学大学 小笠原研究所 海野研究室",
    evidenceId: "ev-asakura-notes-syntax",
    badge: "コーダ構文規則ドラフト",
    summary: "クリック間隔（ICI）と2語成語規則によって構成される高度な言語体系。この構文規則と音響実録ログにより、人間側からクジラ言語でメッセージを組み立てる道筋が拓かれる。（マッコウクジラのコーダは【了解した】を示す「（カッ）」のみ【1語単独で機能】し、他はすべて【2語単位で1つの意味・行動指示（2語成語）】となり、【2語成語のペアを複数繋ぎ合わせる】ことで会話しているという動物言語学の先駆的構文規則を発見）",
    detail: "クリック間隔（ICI）と2語成語規則によって構成される高度な言語体系。この構文規則と音響実録ログにより、人間側からクジラ言語でメッセージを組み立てる道筋が拓かれる。（マッコウクジラのコーダは【了解した】を示す「（カッ）」のみ【1語単独で機能】し、他はすべて【2語単位で1つの意味・行動指示（2語成語）】となり、【2語成語のペアを複数繋ぎ合わせる】ことで会話しているという動物言語学の先駆的構文規則を発見）",
  },
];

// 後方互換性エイリアス
export const DAY5_TOKYO_ACTIONS = DAY5_NEW_TOKYO_ACTIONS;
export const DAY5_FIELD_ACTIONS = [...DAY4_FIELD_ACTIONS, ...DAY5_NEW_FIELD_ACTIONS];

interface GmDashboardProps {
  project: MMProject;
  onNavigateToChart?: () => void;
}

export const GmDashboard: React.FC<GmDashboardProps> = ({ project, onNavigateToChart }) => {
  const [currentDay, setCurrentDay] = useProjectProgress(project.id, "gm.currentDay", 1);
  const { timerSeconds, isTimerRunning, toggleTimer, resetTimer } = useProjectTimer(project.id);
  const [copied, setCopied] = useState(false);

  // Day 2 合議制アクションの選択状態（東京: 1枠, 現地: 2枠）
  const [selectedTokyoAction, setSelectedTokyoAction] = useProjectProgress<string>(project.id, "shared.day2TokyoAction", "T-3");
  const [selectedFieldActions, setSelectedFieldActions] = useProjectProgress<string[]>(project.id, "shared.day2FieldActions", ["F-1", "F-3"]);

  const { selections: investigationSelections, change: changeInvestigation } = useInvestigationSelections(project.id, {
    3: { tokyo: "T-3A", field: ["F-3A", "F-3B"] },
    4: { tokyo: "T-3B", field: ["F-4A", "F-4D"] },
    5: { tokyo: "T-4B", field: ["F-5A", "F-3C"] },
  });
  const selectedDay3TokyoAction = investigationSelections[3].tokyo;
  const setSelectedDay3TokyoAction = (id: string) => changeInvestigation(3, "tokyo", id);
  const selectedDay3FieldActions = investigationSelections[3].field;
  const selectedDay4TokyoAction = investigationSelections[4].tokyo;
  const setSelectedDay4TokyoAction = (id: string) => changeInvestigation(4, "tokyo", id);
  const selectedDay4FieldActions = investigationSelections[4].field;
  const selectedDay5TokyoAction = investigationSelections[5].tokyo;
  const setSelectedDay5TokyoAction = (id: string) => changeInvestigation(5, "tokyo", id);
  const selectedDay5FieldActions = investigationSelections[5].field;
  // Day 3 巨大生物の呼称コードネーム（ワタツミ / クスルフ / 自由入力）
  const [creatureCodename, setCreatureCodename] = useProjectProgress<string>(project.id, "shared.creatureCodename", "ワタツミ");
  // Day 6 作戦命名（オペレーション名）
  const [operationName, setOperationName] = useProjectProgress<string>(project.id, "shared.operationName", "オペレーション・ワタツミ");

  // Day 3 司令官決定の反映（防衛出動要請あり vs なし）
  const [day3GmHqDecision, setDay3GmHqDecision] = useProjectProgress<"defense_dispatch" | "no_dispatch">(project.id, "gm.day3GmHqDecision", "defense_dispatch");
  // Day 4 終盤意思決定：進路予測（東京ルート vs 富士山ルート）
  const [day4GmDestinationDecision, setDay4GmDestinationDecision] = useProjectProgress<"tokyo" | "fuji">(project.id, "gm.day4GmDestinationDecision", "fuji");

  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isChartModalOpen, setIsChartModalOpen] = useState(false);
  const [chartModalDay, setChartModalDay] = useState<3 | 4 | 5>(3);
  const [isTacticalModalOpen, setIsTacticalModalOpen] = useState(false);
  const [isDay1ModalOpen, setIsDay1ModalOpen] = useState(false);
  const [day1ViewMode, setDay1ViewMode] = useState<"investigation" | "tactical">("tactical");
  const [isFlowchartModalOpen, setIsFlowchartModalOpen] = useState(false);
  const [isGeoIntroVideoOpen, setIsGeoIntroVideoOpen] = useState(false);
  const [isDay3BriefingVideoOpen, setIsDay3BriefingVideoOpen] = useState(false);
  const [isDay6GuideSlidesOpen, setIsDay6GuideSlidesOpen] = useState(false);
  const [day6GuideSlideIndex, setDay6GuideSlideIndex] = useState<0 | 1 | 2>(0);
  const [isSnsTeaserVideoOpen, setIsSnsTeaserVideoOpen] = useState(false);
  const [snsTeaserVariant, setSnsTeaserVariant] = useState<"larp" | "talk_attraction">("larp");
  const [isDay7SonarVideoOpen, setIsDay7SonarVideoOpen] = useState(false);
  const [isDay7WhaleVoiceVideoOpen, setIsDay7WhaleVoiceVideoOpen] = useState(false);
  // Day 1 漂流予測の失敗回数（0: 1発成功［証言2個］, 1: 1回失敗➔2回目成功［証言1個・1個Day2以降へ］, 2: 2回失敗➔自動成功［証言0個・2個ともDay2以降へ］）
  const [day1FailureCount, setDay1FailureCount] = useProjectProgress<0 | 1 | 2>(project.id, "gm.day1FailureCount", 0);
  const [day1SingleTestimonyId, setDay1SingleTestimonyId] = useProjectProgress<"ev-captain-testimony" | "ev-diver-box-photo">(project.id, "gm.day1SingleTestimonyId", "ev-captain-testimony");

  // ESCキーでモーダルを閉じる／Day 6説明スライド表示中は左右キーでページ送り
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsPhotoModalOpen(false);
        setIsChartModalOpen(false);
        setIsTacticalModalOpen(false);
        setIsDay1ModalOpen(false);
        setIsFlowchartModalOpen(false);
        setIsGeoIntroVideoOpen(false);
        setIsDay3BriefingVideoOpen(false);
        setIsDay6GuideSlidesOpen(false);
        setIsSnsTeaserVideoOpen(false);
        setIsDay7SonarVideoOpen(false);
        setIsDay7WhaleVoiceVideoOpen(false);
      } else if (isDay6GuideSlidesOpen && e.key === "ArrowRight") {
        setDay6GuideSlideIndex((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
      } else if (isDay6GuideSlidesOpen && e.key === "ArrowLeft") {
        setDay6GuideSlideIndex((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDay6GuideSlidesOpen]);

  const handleToggleFieldAction = (id: string) => {
    setSelectedFieldActions((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      } else {
        if (prev.length >= 2) {
          return [prev[1], id];
        }
        return [...prev, id];
      }
    });
  };

  const handleToggleDay3FieldAction = (id: string) => changeInvestigation(3, "field", id);

  const handleToggleDay4FieldAction = (id: string) => changeInvestigation(4, "field", id);

  const handleToggleDay5FieldAction = (id: string) => changeInvestigation(5, "field", id);

  // 全アクション・繰り越しプールの計算
  const ALL_TOKYO_ACTIONS = [...DAY3_TOKYO_ACTIONS, ...DAY4_TOKYO_ACTIONS, ...DAY5_NEW_TOKYO_ACTIONS];
  const ALL_FIELD_ACTIONS = [...DAY3_FIELD_ACTIONS, ...DAY4_FIELD_ACTIONS, ...DAY5_NEW_FIELD_ACTIONS];
  const ALL_ACTION_DEFS = [...ALL_TOKYO_ACTIONS, ...ALL_FIELD_ACTIONS];

  const day3TokyoChosen = selectedDay3TokyoAction ? [selectedDay3TokyoAction] : [];
  const day3FieldChosen = selectedDay3FieldActions;

  // Day 4で選べる候補（DAY4新規 ＋ Day 3で未選択のDAY3アクション）
  const day4AvailableTokyoActions = [
    ...DAY4_TOKYO_ACTIONS,
    ...DAY3_TOKYO_ACTIONS.filter((a) => !day3TokyoChosen.includes(a.id)),
  ];
  const day4AvailableFieldActions = [
    ...DAY4_FIELD_ACTIONS,
    ...DAY3_FIELD_ACTIONS.filter((a) => !day3FieldChosen.includes(a.id)),
  ];

  const day4TokyoChosen = selectedDay4TokyoAction ? [selectedDay4TokyoAction] : [];
  const day4FieldChosen = selectedDay4FieldActions;

  // Day 5で選べる候補（Day 3〜4で未選択の全アクション）
  const pastChosenTokyo = [...day3TokyoChosen, ...day4TokyoChosen];
  const pastChosenField = [...day3FieldChosen, ...day4FieldChosen];

  const day5AvailableTokyoActions = ALL_TOKYO_ACTIONS.filter((a) => !pastChosenTokyo.includes(a.id));
  const day5AvailableFieldActions = ALL_FIELD_ACTIONS.filter((a) => !pastChosenField.includes(a.id));

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
      .toString()
      .padStart(2, "0")}`;
  };

  const handlePlayAudioCue = (cue: string) => {
    if (cue === "coda-tape") {
      audioEngine?.playWordSound("word-gather", 1.0);
    } else if (cue === "tongue-click") {
      audioEngine?.playTongueClickSound(2400);
    } else if (cue === "kibitsu-click") {
      audioEngine?.playKibitsuOralClickDemo();
    } else if (cue === "sea-tube") {
      audioEngine?.playSeaTubeAcousticDemo();
    } else if (cue === "sonar-broadcast") {
      audioEngine?.playSonarBroadcastAndWhaleResponse();
    } else if (cue === "climax-call") {
      audioEngine?.playMessageSequence(
        [
          "word-human-whale",
          "word-promise",
          "word-subsea-volcano",
          "word-search",
          "word-go-north",
          "word-gather",
          "word-giant-prey",
          "word-attack",
        ],
        1.0
      );
    }
  };

  const [copiedType, setCopiedType] = useState<"full" | "synopsis" | null>(null);

  const handleCopy = (type: "full" | "synopsis") => {
    const text = type === "full" ? generateFullScriptMarkdown(project) : generateSynopsisMarkdown(project);
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleDownload = (type: "full" | "synopsis") => {
    const text = type === "full" ? generateFullScriptMarkdown(project) : generateSynopsisMarkdown(project);
    const filename =
      type === "full"
        ? `${project.title}_完全台本.md`
        : `${project.title}_企画概要・プロット紹介.txt`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const safeTimeline = Array.isArray(project.timeline) ? project.timeline : [];
  const currentTimelineStep =
    safeTimeline.find((t) => t.dayNumber === currentDay) || safeTimeline[0];

  // 新規・汎用シナリオプロジェクト用のGM進行コンソール
  if (project.id && project.id !== "project-deep-sea") {
    const gmNote = project.gmNotes?.[currentDay];
    const phaseEvidences = (project.evidences || []).filter(
      (e) =>
        (currentTimelineStep?.revealedEvidenceIds || []).includes(e.id) ||
        e.foundPhase === currentDay
    );
    const specialChars = (project.characters || []).filter((c) => c.roleType === "special");

    return (
      <div className="flex h-full flex-col overflow-hidden bg-slate-950 p-6 text-slate-100">
        {/* 上部：GMステータスバー＆タイマー */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg backdrop-blur">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-emerald-400 animate-pulse" />
              <span className="font-bold text-sm text-white">
                GM 進行コンソール ― {project.title}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-1.5 font-mono text-base font-bold text-indigo-400 border border-slate-800">
              <Clock className="h-4 w-4 text-slate-400" />
              {formatTime(timerSeconds)}
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={toggleTimer}
                className="rounded bg-indigo-600 p-1.5 text-white hover:bg-indigo-500 transition"
                title={isTimerRunning ? "一時停止" : "スタート"}
              >
                {isTimerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                onClick={resetTimer}
                className="rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white transition"
                title="タイマーをリセット"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
            <ResetProgressButton projectId={project.id} projectTitle={project.title} />

            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300">
              <Users className="h-3.5 w-3.5 text-indigo-400" />
              <span className="font-bold text-white">{project.playerCount}名</span>
              <span className="text-[10px] text-slate-400">
                (初期{project.playerCount}名 ＋ 途中交代{specialChars.length}枠)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
              <button
                onClick={() => handleCopy("synopsis")}
                className="flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold text-indigo-300 hover:bg-slate-900 transition"
              >
                {copiedType === "synopsis" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedType === "synopsis" ? "概要コピー完了！" : "企画・プロット概要をコピー"}
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1">
              <button
                onClick={() => handleCopy("full")}
                className="flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
              >
                {copiedType === "full" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedType === "full" ? "完全台本コピー完了！" : "完全台本をコピー"}
              </button>
              <button
                onClick={() =>
                  printDocumentText(
                    `${project.title} - 完全シナリオ台本`,
                    generateFullScriptMarkdown(project)
                  )
                }
                className="flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-500 transition shadow"
              >
                <Printer className="h-3.5 w-3.5" />
                印刷
              </button>
            </div>
          </div>
        </div>

        {/* メインGM作業エリア */}
        <div className="grid flex-1 grid-cols-12 gap-6 overflow-hidden">
          {/* 左カラム（8列）：フェーズ別GM進行ガイド＆読み上げスクリプト */}
          <div className="col-span-8 min-w-0 flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-5 overflow-y-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-1.5">
                {safeTimeline.map((step) => (
                  <button
                    key={step.dayNumber}
                    onClick={() => setCurrentDay(step.dayNumber)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                      currentDay === step.dayNumber
                        ? "bg-indigo-600 text-white shadow"
                        : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Phase {step.dayNumber}
                  </button>
                ))}
              </div>
              {currentTimelineStep?.resourceStatus && (
                <span className="rounded-full border border-rose-500/40 bg-rose-950/40 px-3 py-0.5 text-xs font-bold text-rose-200">
                  🎯 {currentTimelineStep.resourceStatus}
                </span>
              )}
            </div>

            {currentTimelineStep && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-indigo-400 uppercase">
                      {currentTimelineStep.locationName}
                    </span>
                    {gmNote?.targetMinutes && (
                      <span className="text-xs font-mono text-cyan-300">
                        ⏱️ 目安進行時間: 約 {gmNote.targetMinutes} 分
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white mt-1">
                    {currentTimelineStep.situationTitle}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {currentTimelineStep.incidentOverview}
                  </p>
                </div>

                {/* GM読み上げスクリプト */}
                {gmNote?.readAloudScript && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/15 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Volume2 className="h-4 w-4 text-amber-400" />
                        🎙️ Phase {currentDay} GM 導入読み上げスクリプト
                      </span>
                      {gmNote.bgmCue && (
                        <span className="text-[11px] text-amber-200/80 font-mono">
                          🎵 BGM: {gmNote.bgmCue}
                        </span>
                      )}
                    </div>
                    <p className="rounded-lg border border-slate-800 bg-slate-950/90 p-3.5 text-xs leading-relaxed text-slate-100 whitespace-pre-wrap">
                      {gmNote.readAloudScript}
                    </p>
                  </div>
                )}

                {/* GM進行チェックポイント */}
                {gmNote?.gmCheckpoints && gmNote.gmCheckpoints.length > 0 && (
                  <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/15 p-4 space-y-2.5">
                    <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-indigo-400" />
                      ✅ Phase {currentDay} GM 必須チェックポイント ＆ 裏アクション手順
                    </span>
                    <ul className="space-y-2 text-xs text-slate-200">
                      {gmNote.gmCheckpoints.map((pt, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-950/80 p-2.5 leading-relaxed"
                        >
                          <span className="rounded bg-indigo-600/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-200 flex-shrink-0">
                            STEP {i + 1}
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 表の進行 ＆ 裏の進行 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-xl border border-blue-900/40 bg-blue-950/20 p-3.5 space-y-1.5">
                    <div className="font-bold text-blue-300">表の進行（全体公開・議論）</div>
                    <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {currentTimelineStep.hqResponse}
                    </p>
                  </div>
                  <div className="rounded-xl border border-rose-900/40 bg-rose-950/20 p-3.5 space-y-1.5">
                    <div className="font-bold text-rose-300">
                      裏の進行（全員共通GM裏アクション・交代処理）
                    </div>
                    <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {currentTimelineStep.fieldResponse}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 右カラム（4列）：このフェーズで全体公開する証拠 ＆ 途中交代キャラ管理 */}
          <div className="col-span-4 min-w-0 flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-5 overflow-y-auto space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
                🌐 Phase {currentDay} で全体公開する証拠 ({phaseEvidences.length}件)
              </h3>
              <div className="space-y-2.5">
                {phaseEvidences.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/90 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-white">{ev.title}</span>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        全体公開
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {ev.description}
                    </p>
                    {ev.glossaryNote && (
                      <div className="text-[10px] text-amber-300/90 pt-1 border-t border-slate-800/80">
                        💡 {ev.glossaryNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {specialChars.length > 0 && (
              <div className="pt-3 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                  🔄 途中脱落者への引き継ぎ用 HO シート ({specialChars.length}枠)
                </h3>
                <div className="space-y-2.5">
                  {specialChars.map((sc) => (
                    <div
                      key={sc.id}
                      className="rounded-lg border border-amber-500/30 bg-amber-950/15 p-3 space-y-1.5"
                    >
                      <div className="font-bold text-xs text-amber-200">{sc.name}</div>
                      <div className="text-[10px] text-indigo-300">{sc.profession}</div>
                      <p className="text-[11px] text-slate-300 leading-snug whitespace-pre-wrap">
                        {sc.handout?.gmActionGuide || sc.introduction}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-950 p-6 text-slate-100">
      {/* 上部：GMステータスバー＆タイマー */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-emerald-400 animate-pulse" />
            <span className="font-bold text-sm text-white">GM 進行コンソール</span>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-1.5 font-mono text-base font-bold text-indigo-400 border border-slate-800">
            <Clock className="h-4 w-4 text-slate-400" />
            {formatTime(timerSeconds)}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleTimer}
              className="rounded bg-indigo-600 p-1.5 text-white hover:bg-indigo-500 transition"
              title={isTimerRunning ? "一時停止" : "スタート"}
            >
              {isTimerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              onClick={resetTimer}
              className="rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white transition"
              title="タイマーをリセット"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
          <ResetProgressButton projectId={project.id} projectTitle={project.title} />

          {/* プレイ人数バッジ */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300">
            <Users className="h-3.5 w-3.5 text-indigo-400" />
            <span className="font-bold text-white">{project.playerCount}名</span>
            <span className="text-[10px] text-slate-400">
              (東京{project.playerCount === 7 ? "3名" : "2名"} / 小笠原{project.playerCount === 5 ? "3名" : "4名"})
              {project.playerCount === 7
                ? " 【長津PC参加】"
                : project.playerCount === 6
                ? " 【標準・長津GM】"
                : " 【調整用】"}
            </span>
          </div>
        </div>

        {/* テキストエクスポート＆分岐フローチャートボタン群 */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsSnsTeaserVideoOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 transition shadow"
            title="SNS告知・募集投稿用のネタバレなしティザー動画（音声付き）を表示します"
          >
            <Play className="h-3.5 w-3.5" />
            SNS用ティザー動画
          </button>

          <button
            onClick={() => setIsGeoIntroVideoOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition shadow"
            title="本編開始前に参加者へ紹介する小笠原諸島の地理ガイド動画を表示します"
          >
            <Play className="h-3.5 w-3.5" />
            オープニング地理紹介動画
          </button>

          <button
            onClick={() => setIsDay3BriefingVideoOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-500 transition shadow"
            title="Day 3開始前に「あきつしま」での洋上給油・ソノブイ3基の順次投下・アクティブソナーの仕組みを説明する動画を表示します"
          >
            <Play className="h-3.5 w-3.5" />
            Day 3 ソノブイ説明動画
          </button>

          <button
            onClick={() => {
              setDay6GuideSlideIndex(0);
              setIsDay6GuideSlidesOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition shadow"
            title="Day 6でQRコード・パスワード案内直後に会場モニターで投影する、クジラ音響解読アプリ使い方スライド（全3枚）を表示します"
          >
            <Monitor className="h-3.5 w-3.5" />
            Day 6 アプリ説明スライド
          </button>

          <button
            onClick={() => setIsDay7SonarVideoOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 transition shadow"
            title="Day 7のクライマックスで駿河湾口へクジラ群が集結・潜航するソナー監視動画を表示します"
          >
            <Radar className="h-3.5 w-3.5" />
            Day 7 駿河湾ソナー動画
          </button>

          <button
            onClick={() => setIsDay7WhaleVoiceVideoOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 transition shadow"
            title="Day 7で海上自衛隊が受信したクジラ音声（文字なし・波形のみ・5回繰り返し）を再生します"
          >
            <Play className="h-3.5 w-3.5" />
            Day 7 クジラ受信波形動画
          </button>

          <button
            onClick={() => setIsFlowchartModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500 transition shadow"
            title="各Dayごとの成功・失敗分岐フローチャート（GM進行資料）を表示します"
          >
            <Compass className="h-3.5 w-3.5" />
            🔀 各Day 成功・失敗分岐フローチャート
          </button>

          <a
            href={scenarioAssetUrl("releases/pdfs/gm-branching-flowchart.pdf")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/60 px-2.5 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-900/70 transition"
            title="各Dayごとの成功・失敗分岐フローチャートPDFを別タブで開きます"
          >
            <Printer className="h-3.5 w-3.5" />
            分岐チャートPDF
          </a>

          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
            <button
              onClick={() => handleCopy("synopsis")}
              className="flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold text-indigo-300 hover:bg-slate-900 transition"
              title="企画書・プロット紹介をクリップボードにコピー"
            >
              {copiedType === "synopsis" ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedType === "synopsis" ? "概要コピー完了！" : "企画・プロット概要をコピー"}
            </button>
            <button
              onClick={() => handleDownload("synopsis")}
              className="rounded p-1 text-slate-400 hover:text-white hover:bg-slate-900 transition"
              title="企画・プロット概要をテキストファイル(.txt)保存"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1">
            <button
              onClick={() => handleCopy("full")}
              className="flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
              title="全設定・HO・タイムライン・証拠を含む完全台本をコピー"
            >
              {copiedType === "full" ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedType === "full" ? "完全台本コピー完了！" : "完全台本をコピー"}
            </button>
            <button
              onClick={() => handleDownload("full")}
              className="rounded p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="完全台本をMarkdownファイル(.md)保存"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => printDocumentText(`${project.title} - 完全シナリオ台本`, generateFullScriptMarkdown(project))}
              className="flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-500 transition shadow"
              title="完全台本をA4白背景で印刷・PDF保存"
            >
              <Printer className="h-3.5 w-3.5" />
              印刷
            </button>
          </div>
        </div>

      </div>

      {/* メインGM作業エリア */}
      <div className="grid flex-1 grid-cols-12 gap-6 overflow-hidden">
        {/* 左側：Day切り替えと演出台詞スクリプト */}
        <div className="col-span-8 min-w-0 flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-5 overflow-y-auto">
          {/* Dayタブ */}
          <div className="mb-4 flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-3">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                onClick={() => setCurrentDay(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  currentDay === d
                    ? d === 0
                      ? "bg-teal-600 text-white shadow"
                      : "bg-indigo-600 text-white shadow"
                    : d === 0
                    ? "border border-teal-800/80 bg-teal-950/40 text-teal-300 hover:text-white"
                    : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
                }`}
              >
                {d === 0 ? "ゲーム開始前" : `Day ${d}`}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <span className="text-[11px] font-bold text-indigo-400 uppercase">
                {currentDay === 0 ? "ゲーム開始前 導入概要" : `DAY ${currentDay} 状況概要`}
              </span>
              <h3 className="text-base font-bold text-white mt-1">
                {currentDay === 0
                  ? "GMからの開始前案内・作品概要・拠点説明・キャラクター選択・ハンドアウト読み込み"
                  : currentTimelineStep?.situationTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                {currentDay === 0
                  ? "本編（Day 1）開始前にGMから参加者へ行う導入ガイダンス。作品のルール、小笠原諸島と拠点（東京・霞が関の本部会議室3名／小笠原・父島の支部会議室4名・常時通信接続）の前提説明、プレイヤー自己紹介、キャラクター紹介・選択、およびハンドアウト読み込みを行います。"
                  : currentTimelineStep?.incidentOverview}
              </p>
            </div>

            {/* 📋 各Day開始時・途中にGMから朝潮（および7名時は長津）へ渡すブリーフィング＆指揮官ミッション */}
            {(() => {
              const dayBriefings = DAILY_COMMANDER_BRIEFINGS.filter((b) => b.dayNumber === currentDay);
              if (dayBriefings.length === 0) return null;
              return (
                <div className="space-y-3">
                  {dayBriefings.map((briefing) => (
                    <div
                      key={briefing.id}
                      className={`rounded-xl border p-4 space-y-2.5 ${
                        briefing.isMidDayAddition
                          ? "border-indigo-500/50 bg-indigo-950/25"
                          : "border-amber-500/40 bg-amber-950/20"
                      }`}
                    >
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${
                          briefing.isMidDayAddition
                            ? "border-indigo-800/40"
                            : "border-amber-800/40"
                        }`}
                      >
                        <span
                          className={`font-bold text-xs flex items-center gap-1.5 ${
                            briefing.isMidDayAddition ? "text-indigo-300" : "text-amber-300"
                          }`}
                        >
                          <FileText
                            className={`h-4 w-4 ${
                              briefing.isMidDayAddition ? "text-indigo-400" : "text-amber-400"
                            }`}
                          />
                          📋 【{briefing.badgeLabel}】 {briefing.title}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {briefing.linkedNagatsuCardCode && (
                            <span className="rounded bg-indigo-900/80 px-2 py-0.5 text-[10px] font-bold text-indigo-100 border border-indigo-600">
                              {briefing.linkedNagatsuCardCode.startsWith("SP-")
                                ? `📑 個別資料 ${briefing.linkedNagatsuCardCode} 連動`
                                : `🎙️ 長津メモ ${briefing.linkedNagatsuCardCode} と同時配布`}
                            </span>
                          )}
                          <span className="rounded bg-amber-950 px-2 py-0.5 text-[10px] font-bold text-amber-200 border border-amber-700/60">
                            {briefing.timingNote ||
                              (project.playerCount === 7
                                ? "7名時：長津(PC7)➔朝潮(PC1)へ手渡し"
                                : "6名時：GM(長津)➔朝潮(PC1)へ手渡し")}
                          </span>
                        </div>
                      </div>
                      <div className="rounded bg-slate-950/80 border border-slate-800 p-2.5 text-xs space-y-1">
                        <div className="font-bold text-cyan-300 text-[11px]">{briefing.nagatsuBriefingTitle}</div>
                        <p className="text-slate-300 leading-relaxed text-[11px] whitespace-pre-wrap">{briefing.nagatsuBriefingText}</p>
                      </div>
                      {briefing.secondaryBriefingTitle && briefing.secondaryBriefingText && (
                        <div className="rounded bg-orange-950/40 border border-orange-700/50 p-2.5 text-xs space-y-1">
                          <div className="font-bold text-orange-300 text-[11px]">{briefing.secondaryBriefingTitle}</div>
                          <p className="text-slate-200 leading-relaxed text-[11px] whitespace-pre-wrap">{briefing.secondaryBriefingText}</p>
                        </div>
                      )}
                      <div className="rounded bg-slate-950/80 border border-slate-800 p-2.5 text-xs space-y-1">
                        <div className="font-bold text-amber-300 text-[11px]">
                          🧭 {briefing.isMidDayAddition ? "危機管理官 朝潮（PC1）がこの局面で指揮・達成すべき追加ミッション:" : `危機管理官 朝潮（PC1）がDay${briefing.dayNumber}で指揮・達成すべきミッション:`}
                        </div>
                        {briefing.missionLeadText && (
                          <p className="text-[11px] font-semibold text-slate-200">{briefing.missionLeadText}</p>
                        )}
                        <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-200">
                          {briefing.asashioMissions.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* 🔀 このDayの成功・失敗分岐フローチャート（GM進行資料） */}
            {(() => {
              const fc = GM_DAY_FLOWCHARTS.find((f) => f.dayNumber === currentDay);
              if (!fc) return null;
              return (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/15 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-800/40 pb-2">
                    <span className="font-bold text-xs text-rose-300 flex items-center gap-1.5">
                      <Compass className="h-4 w-4 text-rose-400" />
                      🔀 【Day {currentDay} 成功・失敗分岐フローチャート】 {fc.decisionTaskTitle}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          fc.hasFailureBranch
                            ? "bg-rose-600 text-white"
                            : "bg-emerald-700 text-white"
                        }`}
                      >
                        {fc.hasFailureBranch ? "成否・反論分岐あり" : "失敗要素なし（共通進行）"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsFlowchartModalOpen(true)}
                        className="rounded bg-slate-800 hover:bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-200 border border-slate-700 transition"
                      >
                        全7日チャート一覧を開く
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs">
                    {fc.branches.map((br) => (
                      <div
                        key={br.id}
                        className={`rounded-lg border p-2.5 space-y-1 ${
                          br.badgeType === "success"
                            ? "border-emerald-700/70 bg-emerald-950/30"
                            : br.badgeType === "retry"
                            ? "border-amber-700/70 bg-amber-950/30"
                            : br.badgeType === "failure"
                            ? "border-rose-700/70 bg-rose-950/30"
                            : br.badgeType === "counterargument"
                            ? "border-purple-700/70 bg-purple-950/30"
                            : "border-slate-700 bg-slate-900/60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-white text-[11px]">
                          <span>{br.conditionLabel}</span>
                          <span className="font-mono text-[10px] text-cyan-300">{br.nextStepArrow}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-amber-200">
                          ➔ {br.outcomeTitle}
                        </div>
                        <p className="text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed">
                          {br.gmActionAndDialogue}
                        </p>
                        {br.penaltyOrCarryOver && (
                          <div className="text-[10.5px] font-bold text-rose-300 pt-0.5">
                            📌 {br.penaltyOrCarryOver}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* GM演出用NPCセリフ・ナレーションスクリプト */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Radio className="h-3.5 w-3.5 text-cyan-400" />
                  🎙️ GM演出用ナレーション（第2オペレーター 舟越［GM］ ／ 総合オペレーター 長津）
                </h4>
                <span className="rounded bg-cyan-950 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-300 border border-cyan-800">
                  CHIEF OPERATOR NAGATSU
                </span>
              </div>

              {currentDay === 0 && (
                <div className="space-y-3 text-xs leading-relaxed">
                  {/* ゲーム開始前 フェーズ1 */}
                  <div className="rounded-lg border-2 border-teal-600/80 bg-teal-950/30 p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-teal-300">
                        【ゲーム開始前 フェーズ1：ご挨拶・作品概要・拠点説明 ＆ プレイヤー自己紹介】
                      </span>
                      <span className="rounded bg-amber-950/80 border border-amber-700/70 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                        ⏱️ 開始条件：ゲーム開始前（プレイヤー全員が着席した時点）
                      </span>
                    </div>
                    <div className="rounded border border-teal-500/60 bg-slate-950/90 p-3 text-[11px] text-slate-200 whitespace-pre-wrap leading-relaxed select-text">
{`本日は、「燃える海を渡る声」にご参加いただきありがとうございます。私はGMを務める⚪︎⚪︎⚪︎といいます。よろしくお願いします。

この作品は、ライブアクションロールプレイングという種類で、TRPGに近いのですが、サイコロでの判定などはなく、五感を使ったアクションをしていただく内容となっています。今回は特に「音」を使った行動が多くなり、場合によってはご自身の耳で音を確認していただくため、皆様のスマートフォンをご利用いただくことがあります。スマートフォンはすぐに取り出せるよう、お手元にご準備をお願いいたします。

またこの作品の特徴として、体験型クトゥルフとなっています。クトゥルフ神話とは、この世界のどこか、あるいは宇宙の彼方の異世界の神が、この地球を侵略しようとしているといった物語です。現在の常識とは異なる未知の世界、魔術の世界や宇宙的恐怖の世界を体験していく部分があります。クトゥルフのことを全く知らなくても楽しめますが、もしご存じであればさらに納得感が広がるものと思います。さらに、ゲーム中にキャラクターが死んでしまうことがありえますのでご注意ください。

それではまずはこの作品の概要をお知らせしていきましょう。
（オープニングの地理紹介動画を見せる）
小笠原諸島は、東京都に所属している離島で、最も人口の多い父島をはじめとした複数の島で構成されています。独自に進化した生態系が評価され、2011年には世界遺産にも登録されました。東京都であるものの東京湾からの距離は約1000km離れています。近年では、島の西側での火山噴火により島が形成され「西之島」と名付けられています。

今回の作品は、この小笠原沖で、突如電源喪失した船からの救難信号を受け、太平洋上で遭難した船の捜索にあたります。3名は東京・霞が関にある海上保安庁本部の会議室に集まった「東京本部チーム」、4名は小笠原諸島・父島にある海上保安庁支部の会議室に集まった「小笠原現地チーム」として救助にあたっていただきます。なお、東京・霞が関の本部会議室と父島支部の会議室の通信は常に繋がっている状態としますので、ゲーム中はいつでも自由に会話や情報共有を行っていただけます。

早速ですが、まずはプレイヤーの皆様の自己紹介を簡単にしていただきたいと思います。
（※プレイヤー自己紹介）`}
                    </div>
                  </div>

                  {/* ゲーム開始前 フェーズ2 */}
                  <div className="rounded-lg border-2 border-teal-600/80 bg-teal-950/30 p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-teal-300">
                        【ゲーム開始前 フェーズ2：キャラクター紹介・担当選択 ＆ ハンドアウト読み込み】
                      </span>
                      <span className="rounded bg-amber-950/80 border border-amber-700/70 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                        ⏱️ 開始条件：プレイヤー全員の自己紹介が完了した時点
                      </span>
                    </div>
                    <div className="rounded border border-teal-500/60 bg-slate-950/90 p-3 text-[11px] text-slate-200 whitespace-pre-wrap leading-relaxed select-text">
{`ありがとうございます。それでは、皆様に選んでいただくキャラクターの紹介をしていきましょう。
・朝潮（あさしお）は、東京本部の司令塔、皆さんの頼れるリーダーです。この合同捜査本部外とのやりとりの代表になり、各種のミッションを進めていく役割です。
・貝浜（かいはま）は、東京本部の中でも特別な立ち位置で、海上保安庁と海上自衛隊をつなぐ橋渡し役、リエゾンという位置で、防衛省側の人間です。
・長津（ながつ）は、朝潮を信頼するオペレーターで、各所からの連絡を受け持ちます。Day 1の導入や、進行中の緊急入電アナウンスを読み上げてもらいます。
・坂凪（さかなぎ）は、海上保安庁の小笠原支部の人間で、巡視船やヘリコプターなどを手配可能な海難救助隊の現場リーダーです。
・太刀魚（たちうお）は、小笠原の父島にある気象庁小笠原観測所の職員です。気象や海流のデータを扱います。
・浪寄（なみより）は、小笠原にある海洋科学大学小笠原研究所の准教授で、深海生物の生態やクジラなどの動物行動学を専門にしています。
・初瀬（はつせ）は、海難救助の救護技術に優れている一方、島の旧家の家系で神社などとのつながりがあるキャラクターです。

それでは、担当するキャラクターを選んでいただきたいと思います。
（※キャラクター選択・決定）

それでは、各自のキャラクターのハンドアウトを読み込んでください。何か不明な点があればGMにお尋ねください。
（※ハンドアウト読み込み）

キャラクターの自己紹介は、チーム結成する際の挨拶としてゲーム開始後に行いますので、ご準備をよろしくお願いします。ありがとうございます。東京・霞が関の本部会議室と、小笠原・父島の支部会議室にはそれぞれ対策メンバーが集まり、両拠点の通信回線はすでに繋がっている状態から物語が動き出します。
それでは、Let’s get down to the story!`}
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 1 && (
                <div className="space-y-3 text-xs leading-relaxed">
                  <div className="rounded-lg border-2 border-indigo-600/80 bg-indigo-950/40 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-indigo-300">
                        【フェーズ1：緊急対策回線の開設 ＆ 各員の点呼・自己紹介】
                      </span>
                      <span className="rounded bg-amber-950/80 border border-amber-700/70 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                        ⏱️ 開始条件：ゲーム開始時（全員がハンドアウトを読み終えた時点）
                      </span>
                    </div>
                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（各チームの現在地）</strong>：「これより本編を開始します。現在、東京・霞が関にある海上保安庁本部の会議室には朝潮・貝浜・長津（6名時はGMが担当）の3名が、約1,000km離れた小笠原諸島・父島にある海上保安庁支部の会議室には坂凪・太刀魚・浪寄・初瀬の4名が集まっており、両会議室が通信回線で結ばれています。」
                    </div>
                    <div className="rounded border-2 border-indigo-500/80 bg-slate-950/90 p-2.5">
                      <div className="text-[11px] font-bold text-indigo-300 mb-1">
                        📡 【オペレーターからの案内】（※『DAY 1 指令書』と同文）
                      </div>
                      <p className="text-slate-200 font-semibold">
                        「東京本部および小笠原現地チームへ緊急入信。小笠原南西沖にて民間チャーター船『パパズドルフィン（総トン数約40t）』が突如全電源を喪失、AIS（自動船舶識別装置）も停波し、救難信号を発信した直後に通信が途絶いたしました。出港記録によると、同船は小笠原でスキューバダイビングの案内を行っており、船長1名と乗客のダイバー2名、計3名が乗船している模様です。救難信号の発信から現在20分が経過しております。それでは朝潮危機管理官、よろしくお願いします」
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      ・朝潮（PC1）へ『SP-01：黒い小さな隕石のかけら』と『DAY 1 指令書』を渡し、朝潮の進行で全員の点呼・自己紹介を行わせます。
                    </p>
                  </div>

                  <div className="rounded border border-amber-900/60 bg-amber-950/20 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-amber-300">
                        【フェーズ2：漂流海図の展開 ＆ 初期証拠資料の開示・捜索海域の決定】
                      </span>
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setDay1ViewMode("investigation");
                            setIsDay1ModalOpen(true);
                          }}
                          className="flex items-center gap-1 rounded bg-cyan-700 hover:bg-cyan-600 px-2.5 py-1 text-[11px] font-bold text-white transition shadow"
                        >
                          <EyeOff className="h-3 w-3" /> 白地図を開く
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDay1ViewMode("tactical");
                            setIsDay1ModalOpen(true);
                          }}
                          className="flex items-center gap-1 rounded bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 text-[11px] font-bold text-white transition shadow"
                        >
                          <Eye className="h-3 w-3" /> GM解析図を開く
                        </button>
                        {onNavigateToChart && (
                          <button
                            type="button"
                            onClick={onNavigateToChart}
                            className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[11px] font-bold text-slate-300 transition border border-slate-700"
                          >
                            <Navigation className="h-3 w-3" /> 専用海図画面
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] font-bold text-amber-200">
                      ⏱️ 開始条件：全員の自己紹介が完了した直後
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-300 bg-slate-950/70 rounded p-2.5 border border-slate-800">
                      <p className="font-bold text-slate-200">🔍 各員の開示情報と漂流ベクトル（GM用正解メモ）:</p>
                      <p>・<strong className="text-white">朝潮 / PC1 (風圧流)</strong>: 40t船体は風速の5%の速度で風下に流される（南西30kt × 5% ＝ 北東へ約1.5ノット）</p>
                      <p>・<strong className="text-white">貝浜 / PC2 (衛星死角)</strong>: 気象衛星は解像度不足、偵察衛星は4時間後、AISも停波のため、海流と風圧流のベクトル合成で位置を割り出す</p>
                      <p>・<strong className="text-white">太刀魚 / PC4 (海流・風速)</strong>: 黒潮支流の表層流は真東へ2.0ノット、現場海域の風は南西から約30ノット（15m/s）</p>
                      <p>・<strong className="text-white">浪寄 / PC5 (到着所要時間)</strong>: 巡視船が現場海域に到着するまで約40分かかる（長津アナウンスの『現在20分経過』と合わせて合計1時間後の到着地点を推測）</p>
                      <p>・<strong className="text-white">初瀬 / PC6 (遭難無線)</strong>: 船長の悲鳴『真横から波を受けている』＝風と海流双方の横波</p>
                      <p>・<strong className="text-white">坂凪 / PC3 (海難救助)</strong>: 東側や南東側には危険な暗礁群。1時間後の北東×真東の合成ベクトルである【東北東の漂流予測海域】へ急行して救出！</p>
                    </div>
                  </div>

                  {/* Day 1 成否・リトライ・ペナルティ管理コンソール */}
                  <div className="rounded-xl border border-rose-800/70 bg-slate-900 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <span className="font-bold text-rose-300 text-xs flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                        【フェーズ3：救助判定 ＆ 成否分岐ごとのGMアナウンス・証言資料配布】
                      </span>
                      <span className="text-[11px] font-bold text-amber-200">
                        ⏱️ 開始条件：プレイヤーが捜索海域をGMへ宣言した時点（最大2回まで指定可能）
                      </span>
                    </div>

                    <div className="rounded bg-slate-950/80 border border-slate-800 px-3 py-2 text-[11px] text-slate-300">
                      ※Day 1の救助結果は、どの条件に分岐しても長津のアナウンスではなく<strong className="text-white">【GMからのアナウンス】</strong>として伝えます。NPC（船長・謎のダイバーグループ）のセリフ読み上げは不要で、GMが該当する証拠資料（EV-08・EV-07）を渡せば完了です。
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setDay1FailureCount(0)}
                        className={`rounded-lg border p-2.5 text-left transition ${
                          day1FailureCount === 0
                            ? "border-emerald-500 bg-emerald-950/60 text-white shadow"
                            : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div className="font-bold text-xs text-emerald-300">🟢 1発成功（失敗0回）</div>
                        <div className="mt-1 text-[10.5px] text-slate-200">
                          Day 1で証言資料を<strong>【2枚とも】</strong>配布（ペナルティなし）
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDay1FailureCount(1)}
                        className={`rounded-lg border p-2.5 text-left transition ${
                          day1FailureCount === 1
                            ? "border-amber-500 bg-amber-950/60 text-white shadow"
                            : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div className="font-bold text-xs text-amber-300">🟡 1回失敗 ➔ 2回目で成功</div>
                        <div className="mt-1 text-[10.5px] text-slate-200">
                          Day 1では証言資料を<strong>【1枚だけ】</strong>配布。残り1枚は<strong>Day 2以降の調査枠</strong>へ
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDay1FailureCount(2)}
                        className={`rounded-lg border p-2.5 text-left transition ${
                          day1FailureCount === 2
                            ? "border-rose-500 bg-rose-950/60 text-white shadow"
                            : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div className="font-bold text-xs text-rose-300">🔴 2回とも失敗（自動成功）</div>
                        <div className="mt-1 text-[10.5px] text-slate-200">
                          Day 1での証言資料配布は<strong>【0枚】</strong>。2枚とも<strong>Day 2以降の調査枠</strong>へ
                        </div>
                      </button>
                    </div>

                    {day1FailureCount === 1 && (
                      <div className="rounded bg-amber-950/40 border border-amber-800/60 p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-amber-200">
                          🟡 1回失敗ペナルティ：Day 1で配布する1枚を選択（もう1枚はDay 2以降へ繰り越し）：
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDay1SingleTestimonyId("ev-captain-testimony")}
                            className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                              day1SingleTestimonyId === "ev-captain-testimony"
                                ? "bg-amber-600 text-white"
                                : "bg-slate-800 text-slate-300"
                            }`}
                          >
                            EV-08：船長の証言を配布
                          </button>
                          <button
                            type="button"
                            onClick={() => setDay1SingleTestimonyId("ev-diver-box-photo")}
                            className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                              day1SingleTestimonyId === "ev-diver-box-photo"
                                ? "bg-amber-600 text-white"
                                : "bg-slate-800 text-slate-300"
                            }`}
                          >
                            EV-07：大型冷凍ボックスを配布
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 成否に応じたGMからのアナウンス（NPC読み上げなし・カード配布のみ） */}
                    <div className="rounded border border-slate-800 bg-slate-950/90 p-3 space-y-2">
                      <span className="font-bold text-emerald-300 block">
                        {day1FailureCount === 0
                          ? "📢 【GMからのアナウンス：1発救助成功（証言資料2枚とも配布）】"
                          : day1FailureCount === 1
                          ? "📢 【GMからのアナウンス：リトライ後の救助成功（証言資料1枚のみ配布・残り1枚はDay 2以降へ）】"
                          : "📢 【GMからのアナウンス：2回失敗後の自動救助（証言資料0枚・2枚ともDay 2以降へ）】"}
                      </span>
                      {day1FailureCount === 0 ? (
                        <div className="space-y-1.5 text-slate-200">
                          <p>
                            「巡視船が指定された東北東の海域へ急行し、暗礁群の手前で漂流していた遭難船『パパズドルフィン』を発見・接舷しました！ 荒波のなか間一髪で船長とダイバーたちの全員救出に成功しました。救助された船長とダイバーグループから、それぞれ証言と荷物の情報が得られましたので資料を2枚ともお渡しします」
                          </p>
                          <p className="text-emerald-300 font-bold text-[11px]">
                            👉 GM対応：『EV-08：船長の証言』と『EV-07：大型冷凍ボックス』の【2枚とも】その場でプレイヤーへ渡します。
                          </p>
                        </div>
                      ) : day1FailureCount === 1 ? (
                        <div className="space-y-1.5 text-slate-200">
                          <p className="text-amber-300">
                            （1回目失敗時・GMからのアナウンス）：「指定された海域へ巡視船が急行しましたが、波浪と視界不良のなか船影を発見できません！ もう一度だけ、海流（真東2.0kt）と風圧流（北東1.5kt）、そして救難信号からの経過時間（現在20分＋航行40分＝合計1時間）を再計算し、急行すべき海域を再指定してください！」
                          </p>
                          <p>
                            （2回目成功時・GMからのアナウンス）：「再指定された東北東の海域にて、暗礁群スレスレを漂流する遭難船を発見・救助に成功しました！ ただし捜索に時間を要したため、本日（Day 1）中に確認できるのは『船長の証言（EV-08）』または『大型冷凍ボックス（EV-07）』のどちらか1枚のみとなります（残る1枚は明日Day 2以降の調査枠として選択可能になります）」
                          </p>
                          <p className="text-amber-300 font-bold text-[11px]">
                            👉 GM対応：プレイヤーが選んだ【1枚のみ】をその場で渡し、もう1枚はDay 2以降の現地調査枠へ繰り越します。
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 text-slate-200">
                          <p className="text-rose-300">
                            （2回目も失敗時・GMからのアナウンス）：「指定海域からは外れていましたが、東北東の暗礁群手前を漂流していた遭難船を現場隊が目視で辛うじて発見し、緊急曳航・救助に成功しました！ しかし救助作業と荒天対応に全力を割いたため、本日の現場聴取は打ち切りとなります。『船長の証言（EV-08）』と『大型冷凍ボックス（EV-07）』の2枚は、明日Day 2以降の調査枠として選択可能になります」
                          </p>
                          <p className="text-rose-300 font-bold text-[11px]">
                            👉 GM対応：Day 1では資料を渡さず、【2枚とも】Day 2以降の現地調査枠へ繰り越します。
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 2 && (
                <div className="space-y-4 text-xs leading-relaxed">
                  {/* フェーズ1：状況通達 ＆ 緊急チーム維持命令（フェーズ2と統合） */}
                  <div className="rounded-lg border border-red-900/60 bg-red-950/25 p-3.5 shadow-sm space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2 w-2 rounded-full bg-red-400 animate-ping" />
                      <span className="font-bold text-red-300">
                        【フェーズ1：状況通達 ＆ 緊急チーム維持命令】
                      </span>
                    </div>
                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（各チームの現在地）</strong>：「Day 2を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策にあたっています。」
                    </div>
                    <div className="rounded border border-red-900/40 bg-slate-950/80 p-2.5 text-[11px] text-red-200">
                      <p className="font-semibold text-white">
                        🚨 緊急速報：西之島周辺海底火山が突発的大規模噴火
                      </p>
                      <p className="mt-0.5 text-slate-300">
                        西之島周辺の海底火山が突発的に大噴火。噴煙高度は上空数千メートルに到達。周辺海域に航行警報および緊急退避命令が発令。
                      </p>
                    </div>
                    <div className="rounded bg-slate-950/90 border border-slate-800 p-3 space-y-2">
                      <p className="text-slate-200 text-xs italic leading-relaxed">
                        （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「本日より気象庁と海上保安庁をつなぐ第2オペレーターとして合流します、気象庁の舟越（ふなこし）です。気象庁および上層部より緊急アラートが発出されました。西之島沖にて海底火山の突発噴火が発生。周辺船舶の避難誘導および火山活動の厳重監視を行う必要があるため、当チームを『海洋災害合同対策本部』へ格上げし、当面の間【即応体制を維持】せよとの通達です。西之島周辺海域を中心として『火山性の地殻振動』が観測されており、同時に海中を移動する巨大な生物の目撃情報が相次いで寄せられています。すべての調査に一度に手を回す余裕はありませんので、優先度を決めて調査をお願いします。」
                      </p>
                      <div className="pt-2 border-t border-slate-800/80 text-[11px] text-cyan-300/95 leading-relaxed font-medium">
                        🗣️ <strong>GMからの案内</strong>: 「今回の調査では、東京本部側では3つの調査項目から2つ、小笠原現地では4つの調査項目から2つを選ぶことができます。このタイミング以降では選択されなかった情報は、あとのタイミングの行動で調べることができます」
                      </div>
                    </div>
                    <div className="text-[11px] text-amber-300/90 bg-amber-950/30 rounded p-2 border border-amber-900/40">
                      💡 <strong>GMメモ</strong>: Day 1で招集された急造チームの解散が撤回され、このチームが当面維持される必然性を提示し、直ちに下記の合議制アクション（東京1枠／現地2枠）の選択へと案内します。
                    </div>
                  </div>

                  {/* インタラクティブ操作：合議制アクション選択コンソール */}
                  <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-md space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-cyan-400" />
                        <span className="font-bold text-white text-xs">
                          合議制アクション選択コンソール（GM操作盤）
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="rounded bg-indigo-950 px-2 py-0.5 font-bold text-indigo-300 border border-indigo-800">
                          東京: 1枠
                        </span>
                        <span className="rounded bg-teal-950 px-2 py-0.5 font-bold text-teal-300 border border-teal-800">
                          現地: {selectedFieldActions.length}/2枠
                        </span>
                      </div>
                    </div>

                    {/* 海上保安庁東京本部側（1択） */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <Building2 className="h-3.5 w-3.5 text-indigo-400" />
                        <span className="font-bold text-indigo-300 text-[11px]">
                          海上保安庁東京本部アクション（全3枠中 1つ選択）
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {TOKYO_ACTIONS.map((action) => {
                          const isSelected = selectedTokyoAction === action.id;
                          return (
                            <button
                              key={action.id}
                              onClick={() => setSelectedTokyoAction(action.id)}
                              className={`flex items-start justify-between rounded-lg p-2.5 text-left transition border ${
                                isSelected
                                  ? "border-indigo-500 bg-indigo-950/60 shadow-sm"
                                  : "border-slate-800 bg-slate-950/60 hover:bg-slate-800/60"
                              }`}
                            >
                              <div className="flex-1 pr-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-block h-3.5 w-3.5 rounded-full border flex items-center justify-center text-[9px] font-bold ${
                                      isSelected
                                        ? "border-indigo-400 bg-indigo-500 text-white"
                                        : "border-slate-600 bg-slate-800 text-transparent"
                                    }`}
                                  >
                                    ✓
                                  </span>
                                  <span className="font-bold text-xs text-white">
                                    {action.title}
                                  </span>
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-300 font-mono">
                                    {action.badge}
                                  </span>
                                  {action.hasPhoto && (
                                    <span className="flex items-center gap-0.5 rounded bg-amber-900/60 border border-amber-700/60 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                                      <ImageIcon className="h-2.5 w-2.5" /> 写真有
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                {action.organization}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 小笠原現地側（2択 ＋ Day 1失敗時の繰越証言カード対応） */}
                    {(() => {
                      const carryOverActions =
                        day1FailureCount === 2
                          ? DAY1_CARRYOVER_FIELD_ACTIONS
                          : day1FailureCount === 1
                          ? DAY1_CARRYOVER_FIELD_ACTIONS.filter(
                              (a) => a.evidenceId !== day1SingleTestimonyId
                            )
                          : [];
                      const day2FieldOptions = [...FIELD_ACTIONS, ...carryOverActions];

                      return (
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                            <div className="flex items-center gap-1.5">
                              <Anchor className="h-3.5 w-3.5 text-teal-400" />
                              <span className="font-bold text-teal-300 text-[11px]">
                                小笠原現地アクション（全{day2FieldOptions.length}枠中 2つ選択）
                              </span>
                            </div>
                            {carryOverActions.length > 0 && (
                              <span className="rounded bg-amber-950 border border-amber-700 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                ⚠️ Day 1未取得の証言資料 {carryOverActions.length}枚が追加されています
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            {day2FieldOptions.map((action) => {
                              const isSelected = selectedFieldActions.includes(action.id);
                              return (
                                <button
                                  key={action.id}
                                  onClick={() => handleToggleFieldAction(action.id)}
                                  className={`flex items-start justify-between rounded-lg p-2.5 text-left transition border ${
                                    isSelected
                                      ? "border-teal-500 bg-teal-950/60 shadow-sm"
                                      : "border-slate-800 bg-slate-950/60 hover:bg-slate-800/60"
                                  }`}
                                >
                                  <div className="flex-1 pr-2">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`inline-block h-3.5 w-3.5 rounded border flex items-center justify-center text-[9px] font-bold ${
                                          isSelected
                                            ? "border-teal-400 bg-teal-500 text-white"
                                            : "border-slate-600 bg-slate-800 text-transparent"
                                        }`}
                                      >
                                        ✓
                                      </span>
                                      <span className="font-bold text-xs text-white">
                                        {action.title}
                                      </span>
                                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-300 font-mono">
                                        {action.badge}
                                      </span>
                                    </div>
                                  </div>
                                  <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                    {action.organization}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* 選択されたアクションの調査結果 ＆ 開示内容 */}
                  <div className="space-y-3 rounded-lg border border-cyan-900/60 bg-cyan-950/20 p-3.5">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5 text-xs">
                      <FileText className="h-3.5 w-3.5" />
                      【開示された調査結果 ＆ 証拠レポート】
                    </span>

                    {/* 東京側結果 */}
                    {(() => {
                      const action = TOKYO_ACTIONS.find((a) => a.id === selectedTokyoAction);
                      if (!action) return null;
                      return (
                        <div className="rounded-lg border border-indigo-900/80 bg-slate-950 p-3">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-indigo-700 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                東京結果
                              </span>
                              <span className="font-bold text-white text-xs">{action.title}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              証拠ID: {action.evidenceId}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                            {action.detail}
                          </p>

                          {/* T-3 空撮写真プレビュー */}
                          {action.hasPhoto && (
                            <div className="mt-3 rounded border border-slate-700 bg-slate-900 p-2.5">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-amber-300 text-[11px] flex items-center gap-1">
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  海上保安庁 MA722撮影 広角空撮写真（急浮上時）
                                </span>
                                <button
                                  onClick={() => setIsPhotoModalOpen(true)}
                                  className="flex items-center gap-1 rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-indigo-500 transition"
                                >
                                  <Eye className="h-3 w-3" /> 拡大表示
                                </button>
                              </div>
                              <div
                                onClick={() => setIsPhotoModalOpen(true)}
                                className="group relative cursor-pointer overflow-hidden rounded border border-slate-700 bg-black aspect-video max-h-48 flex items-center justify-center"
                              >
                                <img
                                  src={scenarioAssetUrl("releases/images/aerial_recon_wide.jpg")}
                                  alt="西之島北西海域 空撮写真"
                                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-2">
                                  <span className="text-[10px] text-slate-200">
                                    噴煙を背景に海面直下（水深10〜20m）に生じたケルビン波と巨大な影（数分後、深海800mへ急速潜航）
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* 小笠原側結果 */}
                    {selectedFieldActions.map((fieldId) => {
                      const action = [...FIELD_ACTIONS, ...DAY1_CARRYOVER_FIELD_ACTIONS].find(
                        (a) => a.id === fieldId
                      );
                      if (!action) return null;
                      return (
                        <div
                          key={action.id}
                          className="rounded-lg border border-teal-900/80 bg-slate-950 p-3"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                現地結果
                              </span>
                              <span className="font-bold text-white text-xs">{action.title}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              証拠ID: {action.evidenceId}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                            {action.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* フェーズ3：合議・因果関係の結論（GM用正解メモ） */}
                  <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/20 p-3.5">
                    <span className="font-bold text-emerald-300 text-xs">
                      【フェーズ3：合議・因果関係の結論（GM用正解メモ）】
                    </span>
                    <div className="mt-2 space-y-1.5 text-[11px] text-slate-300">
                      <p>
                        ・<strong className="text-white">① Day 1の元凶</strong>: スクリューの付着物から、遭難船を襲ったのは深海600m以深の「ダイオウイカ」と特定（F-1）。
                      </p>
                      <p>
                        ・<strong className="text-white">② 巨大なサイズ矛盾</strong>: しかし観測された影は「全長300〜400m（数百メートル）」（T-1 / T-3 / F-2）。通常のダイオウイカ（十数m）とは桁違いであり、単体生物では説明がつかない！
                      </p>
                      <p>
                        ・<strong className="text-white">③ 噴火の因果関係</strong>: 影の北上移動（時速約6km）が西之島直下を通過した直後に噴火が誘発された（T-2 / F-3 / F-4）。噴火のせいで巨大生物が現れたのではなく、巨大生物の通過が海底火山を刺激して噴火させている！
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 3 && (
                <div className="space-y-4 text-xs leading-relaxed">
                  {/* フェーズ1：鳥島沖海底大噴火 GMアナウンス */}
                  <div className="rounded-lg border border-amber-900/60 bg-amber-950/25 p-3.5 shadow-sm space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Radio className="h-4 w-4 text-amber-400 animate-pulse" />
                        <span className="font-bold text-amber-300">
                          【フェーズ1：鳥島沖海底大噴火 ＆ 緊急洋上捜索命令】
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsDay3BriefingVideoOpen(true)}
                        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-cyan-600 hover:bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-white transition shadow"
                      >
                        <Play className="h-3.5 w-3.5" />
                        ソノブイ作戦説明動画を再生（70秒）
                      </button>
                    </div>
                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（Day 3のみ小笠原現地4人全員がヘリコプターへ搭乗）</strong>：「Day 3を迎えました。本日（Day 3）のみ、小笠原現地チームの4人全員（坂凪・太刀魚・浪寄・初瀬）は父島の会議室を出て大型捜索ヘリコプターに乗り込み、途中の海域に展開する大型巡視船『あきつしま』で洋上給油を受けながら鳥島沖の現場上空へと向かいます。東京本部チームの3名（朝潮・貝浜・長津）は東京・霞が関の会議室におり、ヘリコプター内の4名と無線通信で常時繋がっています。」
                    </div>
                    <div className="rounded border border-amber-900/40 bg-slate-950/80 p-2.5 text-[11px] text-amber-200">
                      <p className="font-semibold text-white">
                        🚨 緊急速報：鳥島沖海底カルデラが連動大爆発
                      </p>
                      <p className="mt-0.5 text-slate-300">
                        西之島から北へ約350km。時速約6km（日速約150km）のペースで北上する巨大物体が海底火山を次々と刺激して連動噴火を誘発していることが確定。
                      </p>
                    </div>
                    <p className="text-slate-300 italic whitespace-pre-line">
                      （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「気象庁より緊急アラートです。昨日の西之島での噴火に続き、本日はさらに北方に位置する【鳥島沖】にて海底火山の噴火が発生しました。周辺海域では昨日と同様の『火山性の地殻振動』とともに、再び巨大生物の目撃情報が寄せられており、上層部より『巨大生物の現在位置を特定し、可能であれば写真でその姿を捉えてほしい』との緊急要請が出ています。
　これより小笠原基地から小笠原現地メンバーを乗せた大型捜索ヘリコプターが現場へ向かいますが、ヘリコプターでは鳥島沖まで航続距離に問題があるため、途中の海域に展開している大型巡視船『あきつしま』で洋上給油を受けて鳥島沖に展開してください。
　現場海域ではアクティブソナー付きのソノブイ（計3基）を投下して巨大生物の現在位置を特定し、浮上してくることがあれば写真撮影を試みてください。また、午後にはヘリコプターは帰投できますので、索敵と並行して本日の優先調査も進めてください」
                    </p>
                  </div>

                  {/* フェーズ2：西之島と鳥島沖 火山フロント全体像（監視状況図） */}
                  <div className="rounded-xl border border-rose-900/60 bg-slate-900 p-4 shadow-md space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <Flame className="h-4 w-4 text-rose-400" />
                        <div>
                          <span className="font-bold text-white text-xs">
                            【火山フロント全体像】海上保安庁 火山活動監視状況図（伊豆・小笠原海嶺）
                          </span>
                          <span className="ml-2 text-[10px] text-slate-400 font-mono">
                            西之島(Day 1) ➔ 鳥島沖(Day 2) 北上軌跡
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setChartModalDay(3);
                            setIsChartModalOpen(true);
                          }}
                          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-rose-700 hover:bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white transition shadow"
                        >
                          <Maximize2 className="h-3 w-3" /> 拡大
                        </button>
                      </div>
                    </div>

                    {/* 海図プレビューカード */}
                    <div
                      onClick={() => {
                        setChartModalDay(3);
                        setIsChartModalOpen(true);
                      }}
                      data-chart-preview
                      className="group relative cursor-pointer overflow-hidden rounded-lg border border-slate-700 bg-[#081325] aspect-[3/2] flex items-center justify-center shadow-inner"
                    >
                      <EruptionMonitoringChart day={3} className="h-full w-full object-contain transition duration-300 group-hover:scale-102 select-none" />

                    </div>

                    {/* GM用 火山フロント観測解説ノート */}
                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 space-y-1.5 text-[11px] text-slate-300">
                      <div className="flex items-center justify-between font-semibold text-rose-300">
                        <span>【GM用 火山フロント観測解説ノート】</span>
                        <span className="font-mono text-cyan-400">タイムリミット: 残り4日（Day 7駿河湾到達）</span>
                      </div>
                      <p>
                        ・<strong>連動噴火のドミノ倒し</strong>：Day 1 09:00（西之島近海）➔ Day 3 17:00（鳥島沖海底カルデラ）。距離約350kmを56時間で到達しており、深海を時速6.25km（日速約150km）で北上する物体が、通過した先々のマグマ溜まりを刺激して噴火させている動かぬ証拠。
                      </p>
                      <p>
                        ・<strong>未噴火海域（北方）</strong>：須美寿島、青ヶ島、八丈島、三宅島、伊豆諸島、駿河湾・富士山直下は現時点で未噴火。このペースで直進すると4日後に本土直下へ到達。
                      </p>
                      <p>
                        ・<strong>熱水プルーム警戒域（音響障害）</strong>：鳥島北東カルデラおよび須美寿島東熱水噴出孔の周辺（半径25km圏内）は、気泡と熱水により激しい音響散乱（クラッター）が発生する危険海域。
                      </p>
                    </div>
                  </div>

                  {/* フェーズ2.5：【GM専用作戦海図 W-3100】洋上ソナー索敵 ＆ 巨大生物潜航マップ */}
                  <div className="rounded-xl border border-rose-900/60 bg-slate-900 p-4 shadow-md space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <Navigation className="h-4 w-4 text-cyan-400" />
                        <div>
                          <span className="font-bold text-white text-xs">
                            【GM専用 作戦海図 W-3100】全36セクター索敵盤 ＆ 巨大生物潜航マップ
                          </span>
                          <span className="ml-2 text-[10px] text-rose-300 font-mono">
                            GM真相表示: 深度400m潜航座標・三辺測量反響円
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsTacticalModalOpen(true)}
                          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-rose-700 hover:bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white transition shadow"
                        >
                          <Maximize2 className="h-3 w-3" /> 拡大
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl overflow-hidden border border-slate-800 shadow-xl">
                      <Day3TacticalMap defaultMode="gm" />
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2 text-[11px] text-slate-300">
                      <span>
                        🚨 <strong>怪物の潜航現在位置</strong>: セクターB-3（水深400m） ｜ 北上速度: 時速約6km ｜ 1セクター: 約20km四方
                      </span>
                      <span className="text-cyan-400 font-mono">
                        給油拠点: 海図左下 大型巡視船「あきつしま」(セクターF-1)
                      </span>
                    </div>
                  </div>

                  {/* フェーズ3：アクティブ・ソノブイ投下作戦（GM判定早見ガイド） */}
                  <div className="rounded-lg border border-cyan-900/60 bg-cyan-950/20 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                        <Radar className="h-4 w-4 text-cyan-400" />
                        【フェーズ3：アクティブソナー投下作戦（GM判定早見ガイド）】
                      </span>
                      <span className="text-[10px] text-cyan-300 font-mono bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                        1セクター ＝ 約20km四方
                      </span>
                    </div>

                    {/* ソナー判定早見グリッド */}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded bg-rose-950/40 border border-rose-900/60 p-2.5 text-rose-200">
                        <strong className="text-rose-300 block mb-1">🎯 直上捕捉 ＆ 隣接反響判定:</strong>
                        ・<strong>セクター B-3（直上）に投下</strong>: <br />
                        　「同セクター直下に超巨大な反響音！目標を直上捕捉！」<br />
                        ・<strong>怪物の隣接セクター（B-2, B-4, A-3, C-3, 斜め）に投下</strong>: <br />
                        　「隣接セクター方向から強い反響音（約20km先）をキャッチ！」
                      </div>
                      <div className="rounded bg-amber-950/40 border border-amber-900/60 p-2.5 text-amber-200">
                        <strong className="text-amber-300 block mb-1">⚠️ 熱水クラッター影響 ＆ 限界判定:</strong>
                        ・<strong>熱水の直上（D-2・C-5 または E-5カルデラ）に投下</strong>: <br />
                        　「直下から吹き上がる気泡で音波が散乱！探知不能（NO RETURN）」<br />
                        ・<strong>熱水の隣接セクター（D-2, F-2, E-1, E-3等）に投下</strong>: <br />
                        　「<strong className="text-emerald-300">投下地点直下には怪物は不在！</strong>ただし隣接海域の熱水散乱ノイズが干渉し、周囲セクターは探知不能！」<br />
                        ・<strong>上記以外の離れたセクターに投下</strong>: <br />
                        　「直下に怪物は不在。周囲（約20km）にも反響なし（索敵限界外）」
                      </div>
                    </div>

                    <div className="rounded bg-slate-900 p-2.5 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                      <p>
                        🎯 <strong className="text-cyan-300">怪物の現在潜航位置</strong>：
                        セクターB-3（水深約400m）。
                      </p>
                      <p>
                        📋 <strong className="text-white">位置特定成功時 ＆ 失敗時の処理</strong>：
                        プレイヤーがB-3を特定できた場合は<strong>成功時の撮影写真（近接浮上）</strong>のみを提示します。B-3の特定に失敗した場合は成功時の写真は提示せず、<strong>失敗時の撮影写真（約20km彼方の航跡波）</strong>を提示し、小笠原現地の調査枠（2枠）のうち1枠を自動的に<strong>『F-3D：撮影した画像の分析（EV-22）』</strong>へ充当して公開（浪寄へ配布）してください。
                      </p>
                    </div>
                  </div>

                  {/* フェーズ3.5：アクティブソノブイ終了後 オペレーター緊急報告（北上速度・翌日到達予想の伝達） */}
                  <div className="rounded-xl border border-amber-900/60 bg-slate-900 p-4 space-y-3 shadow-md">
                    <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                      <Radio className="h-4 w-4 text-amber-400 animate-pulse" />
                      <span className="font-bold text-amber-300 text-xs">
                        【フェーズ3.5：ソノブイ索敵終了後 オペレーター緊急報告（北上速度・翌日到達予想の伝達）】
                      </span>
                    </div>

                    <div className="rounded bg-slate-950/80 border border-amber-900/40 p-3 text-[11px] text-amber-200">
                      <p className="font-semibold text-white mb-1">
                        🎙️ 総合オペレーターからのアナウンス（NG-01 ／ Day 3 途中①指令書）:
                      </p>
                      <blockquote className="border-l-2 border-amber-500 pl-3 py-1 text-slate-200 italic leading-relaxed">
                        「――洋上捜索ヘリより緊急入電！ アクティブソナーにより鳥島沖の深海で巨大生物の現在位置を捕捉いたしました！ これまでの移動経路と時刻から算出すると、巨大生物は【時速約6km・日速約150km】のペースで北上を続けており、このまま進めば明日（Day 4）にはさらに北方の【明神礁（みょうじんしょう）周辺】へ到達する見込みです！」
                      </blockquote>
                    </div>
                  </div>

                  {/* フェーズ4：初瀬 / PC6（救護・神職血統）個別ハンドアウト GMガイド */}
                  <div className="rounded-lg border border-indigo-900/60 bg-indigo-950/30 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-300 text-xs">
                      <Scroll className="h-4 w-4 text-indigo-400" />
                      【フェーズ4：初瀬 / PC6（救護・神職血統）個別ハンドアウト GMガイド】
                    </div>
                    <blockquote className="border-l-2 border-indigo-500 pl-3 py-0.5 text-slate-300 text-[11px] italic">
                      「南の海にて火の山が連なりて火を吹き、海の中を巨大なる何ものかが北へと泳ぎ去るとき……島人は沖へ舟を漕ぎ出し、海に向かいて毎日、祝詞を唱えねばならぬ」
                    </blockquote>
                    <div className="rounded bg-indigo-950 border border-indigo-800 p-2 text-[10px] text-amber-200">
                      ⚠️ <strong>【重要制約】</strong>:
                      初瀬（PC6）に分かっていいのは<strong>「海に出て毎日祝詞を唱える特別な儀式が存在する」ということだけ</strong>です。祝詞の具体的な文言や方法はDay 6まで絶対に明かさないよう誘導してください。
                    </div>
                  </div>

                  {/* フェーズ5：Day 3 合議制アクション操作パネル（東京2枠 ＋ 現地2枠） */}
                  <div className="rounded-xl border border-indigo-900/60 bg-slate-900 p-3.5 space-y-3 shadow-md">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="font-bold text-indigo-300 text-xs flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-indigo-400" />
                        【フェーズ5：Day 3 合議制アクション（東京2枠 ＋ 現地2枠）】
                      </span>
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="rounded bg-indigo-950 px-2 py-0.5 font-bold text-indigo-300 border border-indigo-800">
                          東京: 2枠
                        </span>
                        <span className="rounded bg-teal-950 px-2 py-0.5 font-bold text-teal-300 border border-teal-800">
                          現地: {selectedDay3FieldActions.length}/2枠
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400">
                      💡 <strong>繰り越し蓄積システム</strong>: ここで選ばれなかった項目は消滅せず、翌日（Day 4）やDay 5でも選択・確認可能です（※ソノブイ索敵に失敗した場合は、現地調査2枠のうち1枠を『F-3D：撮影した画像の分析（EV-22）』に自動充当し、残り1枠を選択させます）。
                    </p>

                    {/* 海上保安庁東京本部アクション */}
                    <div>
                      <span className="font-bold text-indigo-300 text-[11px] block mb-1">
                        🏢 海上保安庁東京本部アクション（3枠中1枠選択：隕石片分析 ｜ 八丈島火山性微動 ｜ 神社隕石盗難・海域投棄）:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {DAY3_TOKYO_ACTIONS.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setSelectedDay3TokyoAction(a.id)}
                            className={`rounded-lg p-2 text-left border transition ${
                              selectedDay3TokyoAction === a.id
                                ? "border-indigo-400 bg-indigo-950/70 shadow ring-1 ring-indigo-400"
                                : "border-slate-800 bg-slate-950/60 hover:bg-slate-800"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white text-[11px]">{a.id} {a.badge}</span>
                              <span className={`text-[9px] px-1 rounded ${selectedDay3TokyoAction === a.id ? "bg-indigo-600 text-white font-bold" : "text-slate-500"}`}>
                                {selectedDay3TokyoAction === a.id ? "選択中" : "未選択"}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{a.summary}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 小笠原現地アクション */}
                    <div>
                      <span className="font-bold text-teal-300 text-[11px] block mb-1">
                        🏝️ 小笠原現地アクション（4枠中2枠選択：隕石分析 ｜ 神社宝物殿 ｜ ダイバー貨物伝票 ｜ 写真画像深層解析）:
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {DAY3_FIELD_ACTIONS.map((a) => {
                          const isSelected = selectedDay3FieldActions.includes(a.id);
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => handleToggleDay3FieldAction(a.id)}
                              className={`rounded-lg p-2 text-left border transition ${
                                isSelected
                                  ? "border-teal-400 bg-teal-950/70 shadow ring-1 ring-teal-400"
                                  : "border-slate-800 bg-slate-950/60 hover:bg-slate-800"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-white text-[11px]">{a.id} {a.badge}</span>
                                <span className={`text-[9px] px-1 rounded ${isSelected ? "bg-teal-600 text-white" : "text-slate-500"}`}>
                                  {isSelected ? "選択中" : "未選択"}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{a.summary}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* フェーズ6：写真鑑定相談・防衛判断 ＆ 合議制司令官最終意思決定（Day 3 クロージング） */}
                  <div className="rounded-lg border border-amber-800/70 bg-amber-950/25 p-3.5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between border-b border-amber-900/60 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Scale className="h-4 w-4 text-amber-400" />
                        <span className="font-bold text-amber-300 text-xs">
                          【フェーズ6：写真鑑定相談・防衛判断 ＆ 合議制司令官最終意思決定】（Day 3 クロージング）
                        </span>
                      </div>
                      <span className="text-[10px] text-amber-300 font-mono bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
                        Day 3 終盤合議
                      </span>
                    </div>

                    <div className="space-y-2 text-slate-300 text-[11px]">
                      <div className="rounded bg-slate-950/80 p-2.5 border border-slate-800 space-y-1">
                        <strong className="text-amber-400 block font-bold">
                          📢 GM進行ナレーション:
                        </strong>
                        <p className="italic text-slate-200">
                          （🎙️ 総合オペレーター 長津）:「――洋上捜索ヘリより緊急入電！撮影した航空写真データをメインスクリーンへ展開します……海面下に潜む漆黒の巨大生物、そして20本以上の無数の触手群を確認！」
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {/* PC5への相談 */}
                        <div className="rounded border border-teal-900/80 bg-teal-950/30 p-2.5 space-y-1">
                          <span className="font-bold text-teal-300 text-xs flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" /> ① 浪寄准教授（PC5: 海洋生物学者）への相談:
                          </span>
                          <p className="italic text-slate-200">
                            「浪寄准教授、この写真に写る物体の生物学的特徴をどう分析されますか？通常のダイオウイカ（10本）と明らかに異なる無数の触手、そして数百mの巨大生物。専門家としての所見を提示してください」
                          </p>
                          <div className="mt-1 text-[10px] text-teal-200/90 bg-teal-950/60 rounded p-1.5 border border-teal-800/60">
                            💡 <strong>GMメモ</strong>: 浪寄准教授（PC5）から「超群体（コロニー）仮説」「変異体仮説」「火山熱源誘引説」のいずれか（特に群体の疑い）を提示させます。
                          </div>
                        </div>

                        {/* PC2への要請 */}
                        <div className="rounded border border-indigo-900/80 bg-indigo-950/30 p-2.5 space-y-1">
                          <span className="font-bold text-indigo-300 text-xs flex items-center gap-1">
                            <ShieldAlert className="h-3.5 w-3.5" /> ② 貝浜リエゾン（PC2: 防衛省リエゾン）への要請:
                          </span>
                          <p className="italic text-slate-200">
                            「貝浜リエゾン、海上保安庁法20条に基づく警察比例の原則では、この規模の潜航目標に対する排除・対処は不可能です。法的に自衛隊の防衛出動、あるいは海上警備行動を要請すべきか、防衛省としての判断を求めます」
                          </p>
                          <div className="mt-1 text-[10px] text-indigo-200/90 bg-indigo-950/60 rounded p-1.5 border border-indigo-800/60">
                            💡 <strong>GMメモ</strong>: 貝浜リエゾン（PC2）から「防衛出動即時迎撃」「海上警備行動先行」「慎重・隠蔽懸念」の防衛判断を提示させます。
                          </div>
                        </div>
                      </div>

                      {/* ③ 防衛省・官邸からの呼称選定諮問 */}
                      <div className="rounded border border-amber-800/80 bg-amber-950/40 p-2.5 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-bold text-amber-300 text-xs flex items-center gap-1">
                            <Radio className="h-3.5 w-3.5 text-amber-400" /> ③ 防衛省・官邸 ➔ 合同対策本部への諮問：未確認巨大生物の呼称（コードネーム）決定:
                          </span>
                          <div className="flex items-center gap-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setCreatureCodename("ワタツミ")}
                              className={`px-2 py-0.5 rounded transition ${
                                creatureCodename === "ワタツミ"
                                  ? "bg-amber-600 text-white font-bold"
                                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                              }`}
                            >
                              ワタツミ
                            </button>
                            <button
                              type="button"
                              onClick={() => setCreatureCodename("クスルフ")}
                              className={`px-2 py-0.5 rounded transition ${
                                creatureCodename === "クスルフ"
                                  ? "bg-amber-600 text-white font-bold"
                                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                              }`}
                            >
                              クスルフ
                            </button>
                          </div>
                        </div>
                        <p className="italic text-slate-200 text-[11px] leading-relaxed">
                          （🎙️ 総合オペレーター 長津）:「防衛省および内閣官房より至急諮問です！『今後の公式対処記録および部隊動員にあたり、この未確認巨大生物の呼称（コードネーム）を当合同対策本部で決めてほしい』とのことです。現在、上層部からは日本神話の古き海神に由来する【ワタツミ】、もしくは海洋古伝承の異形神に由来する【クスルフ】の2案が有力候補として挙がっていますが、当チームとしてどちらを公式コードネームとして答申しますか？（※もちろん、チーム独自の命名でも構いません）」
                        </p>
                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="text-[10px] text-slate-400">呼称決定入力:</span>
                          <input
                            type="text"
                            value={creatureCodename}
                            onChange={(e) => setCreatureCodename(e.target.value)}
                            placeholder="ワタツミ / クスルフ / 自由入力"
                            className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-amber-300 w-44 font-bold focus:border-amber-400 outline-none"
                          />
                          <span className="text-[10px] text-emerald-400 font-mono">
                            確定呼称: 【{creatureCodename || "未決定"}】
                          </span>
                        </div>
                      </div>

                      {/* 合議制と危機管理官最終意思決定 */}
                      <div className="rounded bg-rose-950/30 border border-rose-900/50 p-2.5 space-y-1.5">
                        <span className="font-bold text-rose-300 text-xs">
                          ⚖️ 全員合議 ＆ 朝潮危機管理官（PC1）最終意思決定の進行ガイド:
                        </span>
                        <p>
                          ・<strong>合議制の回し方</strong>: 全員（朝潮・貝浜・坂凪・太刀魚・浪寄・初瀬）で写真の生物学的脅威と防衛出動の是非、そして巨大生物の公式呼称（ワタツミ vs クスルフ）について5〜10分程度自由に意見を交わさせます（島民避難、火山の残り時間、兵器の有効性など）。
                        </p>
                        <p>
                          ・<strong>危機管理官の決断</strong>: 議論が煮詰まったところで、GM（長津）から<strong>「各員の意見が出揃いました。朝潮危機管理官（PC1）、指揮官としてこの事態にどう対処するか、最終意思決定をお願いいたします」</strong>と促します。
                        </p>
                        <p className="text-amber-200">
                          ・<strong>Day 3 終了 ➔ Day 4 へのブリッジ</strong>: 朝潮危機管理官が方針（防衛出動正式要請、または海上警備行動発令）を決定した時点で<strong>「ここまでがDay 3に起こること」としてDay 3を完結</strong>させます。この決定がDay 4の「防衛出動の決定と隠蔽圧力・迎撃陣形の展開」へと直結します。
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 4 && (
                <div className="space-y-3 text-xs leading-relaxed">
                  {/* フェーズ1：明神礁海底噴火 ＆ 火山活動監視図 */}
                  <div className="rounded-xl border border-rose-900/60 bg-slate-900 p-4 shadow-md space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <Flame className="h-4 w-4 text-rose-400" />
                        <div>
                          <span className="font-bold text-white text-xs">
                            【Day 4 火山フロント最新状況】明神礁海底噴火 ＆ 火山活動監視図
                          </span>
                          <span className="ml-2 text-[10px] text-rose-300 font-mono">
                            明神礁 連動大噴火 ＆ 八丈島・青ヶ島 微動観測
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={scenarioAssetUrl("releases/images/eruption_monitoring_chart_portrait_day4.svg")}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2 py-0.5 text-[10px] text-slate-300 transition border border-slate-700"
                        >
                          <ExternalLink className="h-3 w-3" /> 別タブで開く
                        </a>
                        <button
                          onClick={() => {
                            setChartModalDay(4);
                            setIsChartModalOpen(true);
                          }}
                          className="flex items-center gap-1 rounded bg-rose-700 hover:bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white transition shadow"
                        >
                          <Maximize2 className="h-3 w-3" /> 大画面で開く
                        </button>
                      </div>
                    </div>

                    {/* 海図プレビューカード */}
                    <div
                      onClick={() => {
                        setChartModalDay(4);
                        setIsChartModalOpen(true);
                      }}
                      className="group relative cursor-pointer overflow-hidden rounded-lg border border-slate-700 bg-[#081325] aspect-video max-h-60 flex items-center justify-center shadow-inner"
                    >
                      <EruptionMonitoringChart day={4} className="h-full w-full object-contain transition duration-300 group-hover:scale-102 select-none" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end justify-between p-2.5 pointer-events-none">
                        <span className="text-[11px] font-semibold text-slate-200">
                          🔴 Day 3 明神礁 連動大噴火 ｜ ⚡ 青ヶ島・八丈島 火山性軽度地震（震度1〜2）
                        </span>
                        <span className="rounded bg-black/70 px-2 py-0.5 text-[10px] text-rose-300 backdrop-blur">
                          クリックすると拡大します。
                        </span>
                      </div>
                    </div>

                    {/* 📢 【GM読み上げ台本：Day 4 開幕状況報告】 */}
                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（Day 4以降は再び両拠点の会議室で進行）</strong>：「Day 4を迎えました。昨日ヘリコプターで鳥島沖へ出動していた小笠原現地チームの4名も父島へ帰投しており、本日（Day 4）以降は再び、小笠原・父島にある海上保安庁支部の会議室（4名）と、東京・霞が関にある海上保安庁本部の会議室（3名）にそれぞれ集まり、両会議室を通信回線で繋いで対策会議を行っています。」
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3 space-y-2">
                      <strong className="text-amber-300 block font-bold text-xs flex items-center gap-1.5">
                        <Radio className="h-4 w-4 text-amber-400" />
                        📢 【GM読み上げ台本：Day 4 開幕状況報告 ＆ 即応総力体制への移行】
                      </strong>
                      <p className="text-slate-200 text-xs italic leading-relaxed font-mono">
                        （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「未明、鳥島沖の北方に位置する【明神礁】周辺にて新たな海底噴火が発生。さらに八丈島および青ヶ島の地震計が火山性微動を断続的に探知しています。防衛省の水中聴音網（パッシブソナー網）による巨大生物の位置と火山性微動の発生源は完全に一致しており、巨大生物は【日速約150km】で正確に北上を続けています。政府および防衛省より『この巨大生物は一体どこへ向かい、何を引き起こす見立てなのか、合同対策本部の専門的予測を至急提出してほしい』との緊急照会が入っています。なお事態の緊迫化を受け、本日より当合同対策本部は調査枠制限を撤廃する【即応総力体制】へ移行します！」
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 text-[11px] text-slate-300 space-y-1.5">
                      <div className="flex items-center justify-between font-semibold text-rose-300">
                        <span>【GM用 Day 4 観測要綱 ＆ 推理検討の焦点】</span>
                        <span className="font-mono text-cyan-400">移動速度: 時速約6km（日速約150km）</span>
                      </div>
                      <p>
                        ・<strong>明神礁の海底噴火</strong>：鳥島沖を通過した物体が北上を続け、明神礁の海底カルデラで連動爆発が発生（Day 3海底噴火）。他の島名や地形と被らないよう海図西側に明瞭にプロット。
                      </p>
                      <p>
                        ・<strong>八丈島・青ヶ島の地震 ＆ 特別な振動による火山刺激（プレイヤーの推理ポイント）</strong>：巨大生物が海底付近で<strong>『海底地震を起こすような特別な振動』</strong>を発生させ、それが海底火山を次々と刺激・噴火させているメカニズムが浮上。公的機関（海保・自衛隊）からは客観的観測データのみを伝え、「このまま北上すればどこへ向かい何が起きるか」はプレイヤーたち（専門家チーム）自身に海図を見て推理させます（駿河湾・富士山直撃の危機）。
                      </p>
                      <p>
                        ・<strong>生物が北上できる2つの理由（地磁気 ＋ 隕石が放つ特殊な物質）と複数隕石の投棄・神社盗難</strong>：巨大生物は①<strong>地磁気</strong>と、②<strong>隕石が放つ特殊な物質</strong>の2つを感知して隕石を追うように北上している可能性。さらに、もともと<strong>小笠原・八丈島・三宅島の神社に保管・奉納されていた複数の隕石が盗難にあっていた事実と、ダイバー達による各海域への投棄疑惑</strong>、そして小笠原で引き揚げられたクーラーボックス（荷物）が富士山麓の民家を経由して山麓の方へ運ばれたという足取りを東京・小笠原双方の捜査から解き明かします。
                      </p>
                    </div>
                  </div>

                  {/* フェーズ2：Day 3の意思決定に基づく内閣・防衛省の反応分岐 */}
                  <div className="rounded-xl border border-amber-900/60 bg-slate-900 p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-amber-300 text-xs">
                        <Scale className="h-4 w-4 text-amber-400" />
                        【フェーズ2：Day 3意思決定に基づく政府・防衛省の反応分岐】
                      </div>
                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-[10px]">
                        <span className="text-slate-400">Day 3の決定:</span>
                        <button
                          type="button"
                          onClick={() => setDay3GmHqDecision("defense_dispatch")}
                          className={`px-2 py-0.5 rounded transition ${
                            day3GmHqDecision === "defense_dispatch"
                              ? "bg-rose-700 text-white font-bold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          防衛出動要請あり（自衛隊攻撃依頼）
                        </button>
                        <button
                          type="button"
                          onClick={() => setDay3GmHqDecision("no_dispatch")}
                          className={`px-2 py-0.5 rounded transition ${
                            day3GmHqDecision === "no_dispatch"
                              ? "bg-indigo-700 text-white font-bold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          要請なし（依頼見送り）
                        </button>
                      </div>
                    </div>

                    {day3GmHqDecision === "defense_dispatch" ? (
                      <div className="rounded-lg border border-rose-800/80 bg-rose-950/30 p-3 text-[11px] text-rose-200 space-y-2">
                        <div>
                          <strong className="text-rose-300 block font-bold text-xs flex items-center gap-1.5">
                            🏛️ 【自衛隊に攻撃（防衛出動）を依頼した場合：内閣見送り通達 ＆ 防衛省からの再説得打診】
                          </strong>
                          <p className="italic text-slate-200 mt-1 leading-relaxed font-mono">
                            （🎙️ 総合オペレーター 長津）:「――昨日、朝潮危機管理官より上申された防衛出動要請について、官邸危機管理センターおよび内閣総理大臣より公式通達が入電しました。『海底噴火と未確認潜航物体との因果関係が科学的に立証されておらず、外国からの武力攻撃事態にも該当しないため、現段階での自衛隊部隊の出動は見送る。海上保安庁は引き続き警戒および情報収集にあたれ』……内閣による防衛出動は見送りと決定されました。しかし、防衛省・海上幕僚監部からは『内閣を再説得するためにも、この生物が一体どこへ向かい、何を引き起こす見立てなのか、対策本部の専門的予測を至急提出してほしい』との緊急打診が入っております」
                          </p>
                        </div>
                        <div className="rounded border border-amber-800/60 bg-amber-950/30 p-2 text-amber-200">
                          <strong className="text-amber-300 block font-bold text-[11px] flex items-center gap-1">
                            🛡️ 防衛省リエゾン 貝浜（PC2）への追加通達
                          </strong>
                          <p className="italic text-slate-200 mt-0.5 leading-relaxed font-mono">
                            「内閣は因果関係不明を理由に出動を保留したが、防衛省としては深刻な脅威と捉えている。貝浜リエゾン、朝潮危機管理官、内閣を説得し再上申を通すには、より確固たる論拠が必要だ。【この生物は一体どこへ向かっている見立てなのか？】対策本部の進路予測・分析を至急提示してほしい」
                          </p>
                        </div>
                        <p className="text-slate-400">
                          💡 <strong>GM進行メモ</strong>: 朝潮危機管理官が必死に出動要請したにもかかわらず内閣は動かない一方、防衛省から『どこへ向かっているのか』の意見聴取が行われます。対策本部が提示する見立てや根拠（火山連動の北上軸・駿河湾や富士山直撃など）の論理性によって、<strong>防衛省側が内閣を再説得できるかどうかの説得力・今後の部隊動員が大きく変わる</strong>ことをプレイヤーに示唆してください。
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-indigo-800/80 bg-indigo-950/30 p-3 text-[11px] text-indigo-200 space-y-2">
                        <div>
                          <strong className="text-indigo-300 block font-bold text-xs flex items-center gap-1.5">
                            🛡️ 【自衛隊に攻撃を依頼しなかった場合：防衛省・統合幕僚監部からの緊急照会】
                          </strong>
                          <p className="italic text-slate-200 mt-1 leading-relaxed font-mono">
                            （🎙️ 総合オペレーター 長津）:「――防衛省運用企画局および海上幕僚監部より、合同対策本部へ緊急照会が入電いたしました。『対策本部が防衛出動の要請を見送った判断は了解した。しかし、自衛隊としても伊豆諸島の連続噴火と潜航物体を国家安全保障上の重大な懸念と捉えている。この生物は一体どこへ向かっている見立てなのか？ 最終到達予測地点に関する対策本部の専門的意見を至急提出されたし』との照会です」
                          </p>
                        </div>
                        <p className="text-slate-400">
                          💡 <strong>GM進行メモ</strong>: 防衛出動を求めなかった場合も、防衛省から生物の進路と目的についての意見を強く求められます。どのような進路予測を回答するかによって、今後の防衛省の警戒レベルや協力関係、内閣への働きかけが変わることを示唆してください。
                        </p>
                      </div>
                    )}
                  </div>

                  {/* フェーズ3：部隊再配置と八丈島・近海前線情報の緊急収集 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-teal-900/60 bg-teal-950/20 p-3 text-[11px] space-y-1">
                      <span className="font-bold text-teal-300 block text-xs flex items-center gap-1.5">
                        <Anchor className="h-3.5 w-3.5" /> ⚓ 小笠原現地組（坂凪・太刀魚・浪寄・初瀬）：父島本島へ帰還
                      </span>
                      <p className="text-slate-300">
                        洋上展開（大型巡視船あきつしま洋上補給・長距離ヘリ索敵）を完遂した現地部隊は、父島・二見港の本拠地へ無事帰還。島民避難の受け入れ体制を整えつつ、小笠原に残る謎の解明に着手。
                      </p>
                    </div>

                    <div className="rounded-lg border border-indigo-900/60 bg-indigo-950/20 p-3 text-[11px] space-y-1">
                      <span className="font-bold text-indigo-300 block text-xs flex items-center gap-1.5">
                        <Radio className="h-3.5 w-3.5" /> 📡 海上保安庁東京本部（朝潮・貝浜）：八丈島前線情報の緊急収集
                      </span>
                      <p className="text-slate-300">
                        八丈島総合開発センターおよび近海漁協との通信ホットラインを確立。火山性微動に怯える島民の肉声や、八丈島沖で操業する漁船の魚探（アクティブソナー）が捉えた海中物体の最新情報の照会・分析に着手。
                      </p>
                    </div>
                  </div>

                  {/* フェーズ4：Day 4 合議制アクション操作パネル（繰り越し蓄積対応） */}
                  <div className="rounded-xl border border-indigo-900/60 bg-slate-900 p-3.5 space-y-3 shadow-md">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="font-bold text-indigo-300 text-xs flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-indigo-400" />
                        【フェーズ4：Day 4 合議制アクション（東京1枠 ＋ 現地2枠 / Day 3繰り越し対応）】
                      </span>
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="rounded bg-indigo-950 px-2 py-0.5 font-bold text-indigo-300 border border-indigo-800">
                          東京: 1枠
                        </span>
                        <span className="rounded bg-teal-950 px-2 py-0.5 font-bold text-teal-300 border border-teal-800">
                          現地: {selectedDay4FieldActions.length}/2枠
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400">
                      💡 <strong>繰り越し蓄積システム</strong>: Day 4の新設項目に加え、Day 3で未選択だった項目も選択可能です。ここで選ばれなかった項目も消滅せず、Day 5で総力調査できます。
                    </p>

                    {/* 海上保安庁東京本部アクション */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-indigo-300 text-[11px]">
                          🏢 海上保安庁東京本部アクション（候補{day4AvailableTokyoActions.length}枠中1枠選択）:
                        </span>
                        {selectedDay3TokyoAction && (
                          <span className="text-[10px] text-emerald-400 font-mono">
                            ✅ Day 3調査済: {selectedDay3TokyoAction}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {day4AvailableTokyoActions.map((a) => {
                          const isFromDay3 = DAY3_TOKYO_ACTIONS.some((d3) => d3.id === a.id);
                          const isSelected = selectedDay4TokyoAction === a.id;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => setSelectedDay4TokyoAction(a.id)}
                              className={`rounded-lg p-2 text-left border transition ${
                                isSelected
                                  ? "border-indigo-400 bg-indigo-950/70 shadow ring-1 ring-indigo-400"
                                  : "border-slate-800 bg-slate-950/60 hover:bg-slate-800"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-white text-[11px]">{a.id} {a.badge}</span>
                                  <span className={`text-[9px] px-1 rounded font-semibold ${isFromDay3 ? "bg-amber-950 text-amber-300 border border-amber-800/80" : "bg-indigo-900 text-indigo-200"}`}>
                                    {isFromDay3 ? "Day 3繰越" : "Day 4新設"}
                                  </span>
                                </div>
                                <span className={`text-[9px] px-1 rounded ${isSelected ? "bg-indigo-600 text-white font-bold" : "text-slate-500"}`}>
                                  {isSelected ? "選択中" : "未選択"}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{a.summary}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 小笠原現地アクション */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-teal-300 text-[11px]">
                          🏝️ 小笠原現地アクション（候補{day4AvailableFieldActions.length}枠中2枠選択）:
                        </span>
                        {selectedDay3FieldActions.length > 0 && (
                          <span className="text-[10px] text-emerald-400 font-mono">
                            ✅ Day 3調査済: {selectedDay3FieldActions.join(", ")}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {day4AvailableFieldActions.map((a) => {
                          const isFromDay3 = DAY3_FIELD_ACTIONS.some((d3) => d3.id === a.id);
                          const isSelected = selectedDay4FieldActions.includes(a.id);
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => handleToggleDay4FieldAction(a.id)}
                              className={`rounded-lg p-2 text-left border transition ${
                                isSelected
                                  ? "border-teal-400 bg-teal-950/70 shadow ring-1 ring-teal-400"
                                  : "border-slate-800 bg-slate-950/60 hover:bg-slate-800"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-white text-[11px]">{a.id} {a.badge}</span>
                                  <span className={`text-[9px] px-1 rounded font-semibold ${isFromDay3 ? "bg-amber-950 text-amber-300 border border-amber-800/80" : "bg-teal-900 text-teal-200"}`}>
                                    {isFromDay3 ? "Day 3繰越" : "Day 4新設"}
                                  </span>
                                </div>
                                <span className={`text-[9px] px-1 rounded ${isSelected ? "bg-teal-600 text-white font-bold" : "text-slate-500"}`}>
                                  {isSelected ? "選択中" : "未選択"}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{a.summary}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* フェーズ5：防衛省への最終進路・生態報告 ＆ 「害獣駆除」方針通達 */}
                  <div className="rounded-xl border border-amber-900/70 bg-[#16121a] p-3.5 space-y-3 shadow-md">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="font-bold text-amber-300 text-xs flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4 text-amber-400" />
                        【フェーズ5：防衛省への最終進路・生態報告 ＆ 「害獣駆除」方針通達】
                      </span>
                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800 text-[10px]">
                        <span className="text-slate-400">見立て:</span>
                        <button
                          type="button"
                          onClick={() => setDay4GmDestinationDecision("tokyo")}
                          className={`px-2 py-0.5 rounded transition ${
                            day4GmDestinationDecision === "tokyo"
                              ? "bg-amber-600 text-white font-bold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          東京直撃
                        </button>
                        <button
                          type="button"
                          onClick={() => setDay4GmDestinationDecision("fuji")}
                          className={`px-2 py-0.5 rounded transition ${
                            day4GmDestinationDecision === "fuji"
                              ? "bg-amber-600 text-white font-bold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          富士山直撃
                        </button>
                      </div>
                    </div>

                    <div className="rounded-lg border border-red-800/80 bg-red-950/30 p-3 text-[11px] text-red-200 space-y-1.5">
                      <strong className="text-red-300 block font-bold text-xs flex items-center gap-1.5">
                        🛡️ 【防衛省・統合幕僚監部通達：「害獣駆除」名目での部隊動員と駆除作戦決定】
                      </strong>
                      <p className="italic text-slate-200 leading-relaxed">
                        （🎙️ 総合オペレーター 長津）:「――防衛省より至急通達が入電！ 内閣法制局の見解により武力侵略に対する『防衛出動』は見送られましたが、国民への重大危機を看過できない防衛省は内閣の合意を取り付け、<strong>【害獣駆除（有害鳥獣等駆除・災害派遣）】という方針に基づき、海上自衛隊の動員を正式決定</strong>いたしました！ 八丈島〜御蔵島沖にて通常兵器（最新鋭魚雷・爆雷）による一斉駆除作戦を敢行します！」
                      </p>
                      <p className="text-slate-400">
                        💡 <strong>GM進行メモ・解説ガイダンス</strong>: 一般のプレイヤーは「なぜ自衛隊をすぐ出動できないのか」「害獣駆除とは何か」を知らないのが自然です。内閣法制局は『武力攻撃事態ではないため防衛出動は法律上不可』と突っぱねる一方、防衛省は国民保護のため『害獣駆除（災害排除）』という法解釈のウルトラCで大臣決裁・緊急出動させた、という背景を噛み砕いて説明してあげてください。プレイヤーが東京・富士山のどちらを選んでも自衛隊は『害獣駆除』としてDay 5の通常兵器一斉迎撃に突入します。
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 5 && (
                <div className="space-y-4 text-xs leading-relaxed">
                  {/* フェーズ1：御蔵島沖噴火・八丈島地震 ＆ 富士山地下微動開始 */}
                  <div className="rounded-xl border border-rose-900/60 bg-[#140f1a] p-3.5 space-y-3 shadow-md">
                    <div className="flex items-center justify-between border-b border-rose-900/40 pb-1.5">
                      <span className="font-bold text-rose-300 text-xs flex items-center gap-1.5">
                        <Flame className="h-4 w-4 text-rose-400" />
                        【フェーズ1：御蔵島沖海底噴火 ＆ 富士山地下火山性微動開始】
                      </span>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={scenarioAssetUrl("releases/images/eruption_monitoring_chart_portrait_day5.svg")}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2 py-0.5 text-[10px] text-slate-300 transition border border-slate-700"
                        >
                          <ExternalLink className="h-3 w-3" /> 別タブ
                        </a>
                        <button
                          onClick={() => {
                            setChartModalDay(5);
                            setIsChartModalOpen(true);
                          }}
                          className="flex items-center gap-1 rounded bg-rose-700 hover:bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white transition shadow"
                        >
                          <Maximize2 className="h-3 w-3" /> 大画面
                        </button>
                      </div>
                    </div>

                    {/* 海図サムネイル */}
                    <div
                      onClick={() => {
                        setChartModalDay(5);
                        setIsChartModalOpen(true);
                      }}
                      className="group relative cursor-pointer overflow-hidden rounded-lg border border-slate-700 bg-[#081325] aspect-video max-h-56 flex items-center justify-center shadow-inner"
                    >
                      <EruptionMonitoringChart day={5} className="h-full w-full object-contain transition duration-300 group-hover:scale-102 select-none" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end justify-between p-2.5 pointer-events-none">
                        <span className="text-[11px] font-semibold text-rose-200">
                          🔴 御蔵島沖海底噴火 ｜ ⚡ 八丈島 M4/震度3 ｜ ⚠️ 富士山地下 微動観測
                        </span>
                        <span className="text-[10px] text-rose-300 bg-black/60 px-2 py-0.5 rounded">
                          拡大表示
                        </span>
                      </div>
                    </div>

                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（各チームの現在地）</strong>：「Day 5を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策会議を行っています。」
                    </div>

                    <div className="rounded-lg bg-black/50 border border-rose-900/50 p-2.5 text-[11px] text-rose-100 space-y-1">
                      <strong className="text-rose-300 block font-bold">📢 【GMナレーション：民間放送局の臨時ニュース（富士山地下微動 ＆ 伊豆七島避難準備指示）】</strong>
                      <p className="italic text-slate-200 leading-relaxed">
                        （🎙️ 総合オペレーター 長津）:「――民間放送局の臨時ニュースをお伝えします。『伊豆諸島を北上する連続海底噴火と群発地震を受け、気象庁は富士山地下深部において微弱な火山性微動が観測されたと発表しました。政府は万一に備えて災害対策本部を設置しており、速報として「伊豆七島の活火山について噴火警戒レベルを【レベル3（入山規制）】に引き上げ、さらに【レベル4（避難準備）】に上がった場合に備えて島民へ避難準備を指示したこと、また富士山については突然の噴火が起きたとしてもただちに避難が必要となることはない」という声明を発表しています。この後、9時からは専門家を呼んでこの連鎖噴火の影響について議論を深めていきます』」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ1.5：魚雷攻撃失敗（深海での復活）＆ 防衛省作戦本部からの緊急入電（NG-05 ＆ DAY 5 指令書） */}
                  <div className="rounded-xl border border-red-800 bg-[#1e0d14] p-3.5 space-y-2.5 shadow-lg">
                    <span className="font-bold text-red-400 text-xs flex items-center gap-1.5 border-b border-red-900/50 pb-1.5">
                      <ShieldAlert className="h-4 w-4 text-red-400 animate-pulse" />
                      【フェーズ1.5（Day 5 開始時）：危機到達まで残り48時間 ＆ 海上自衛隊の魚雷攻撃失敗・防衛省からの緊急照会（NG-05 ＆ DAY 5 指令書）】
                    </span>
                    <div className="rounded-lg bg-black/60 border border-red-700/80 p-3 text-[11px] text-red-200 space-y-2">
                      <strong className="text-sky-300 block font-bold">📡 【前半：舟越（GM・気象庁リエゾン）からの状況報告（『DAY 5 指令書』上段前半）】</strong>
                      <p className="italic text-slate-200 leading-relaxed font-mono">
                        （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「伊豆諸島を北上する連続海底噴火を受け、気象庁は【富士山地下深部において微弱な火山性微動が観測された】と発表しました。駿河湾奥までの残距離は【約240km】、現在の巡航速度は【時速5km】であり、危機到達まで【残り48時間】と思われます。」
                      </p>
                      <strong className="text-red-300 block font-bold pt-1">💥 【後半：長津からの緊急入電アナウンス（『DAY 5 指令書』上段後半・『長津メモ NG-05』と同文）】</strong>
                      {day4GmDestinationDecision === "tokyo" && (
                        <div className="rounded bg-amber-950/70 border border-amber-700/80 p-2 text-[10.5px] text-amber-200">
                          <strong>🟡 【Day 4で「東京湾」と結論づけていた場合の展開差分（ペナルティなし）】:</strong>
                          <p className="mt-0.5 text-slate-200 font-mono">
                            「昨日、対策本部が『東京湾へ向かう』と結論づけたため、我が海自部隊は東京湾防衛ラインへ展開していたが、目標が駿河トラフ側へ変針したため急遽転進せざるを得ず、攻撃が遅れ【より駿河湾に近い位置】での迎撃となった！（※翌Day 6で岸部局長からこの件について嫌味を言われます）」
                          </p>
                        </div>
                      )}
                      <p className="italic text-slate-100 leading-relaxed font-mono">
                        （🎙️ 総合オペレーター 長津）:「――暗号ホットラインに着信！ 貝浜リエゾンへ、防衛省作戦本部より直通無線が接続されました！『魚雷群が命中したと思われるが、目標の活動が停止しているかどうかは不明だ。しかし、目標が発している特有の振動が起きておらず、それにあわせて火山性の周期的な微動が収まっていることを確認できている。アクティブソナーでの確認では、【ゆっくりと深海に沈みこみながら、元の大きさに戻っている傾向】が確認できる。上層部ではさらに魚雷を投下する飽和攻撃で殲滅できると主張しているが、疑問が残る。浪寄准教授の意見を確認しておいてくれ！ あいつらはどうして魚雷の命中後に復活してしまうのか？ 魚雷投下以外の方法があるか検討してほしい』とのことです！」
                      </p>
                      <div className="rounded bg-red-950/70 border border-red-800/80 p-2 text-[10px] text-amber-200 space-y-1">
                        <strong>🎯 GM聞き出しポイント（まずは全体目的シート「どうして復活する？（浪寄）／［A］と［B］を調査し、［C］を集める作戦が有効ではないか（誰でも）」を掲示して議論させる）:</strong>
                        <ul className="list-disc list-inside space-y-0.5 pl-1 text-slate-200">
                          <li>「どうして魚雷が命中した後に、ゆっくり深海に沈み込みながら元の大きさへ復活してしまうのか？」（➔ 1匹の巨大生物ではなく、無数のダイオウイカの【超群体（コロニー）】であるため）</li>
                          <li>「魚雷投下以外の方法があるか？」（➔ 【［A］盟約の祝詞】と【［B］海野教授の研究】を調査し、ダイオウイカの天敵である【［C］マッコウクジラ】を集める作戦が有効ではないか！）</li>
                          <li>この共通認識と合意が固まり次第、フェーズ2（東京×小笠原の分断マップ捜索）へ進みます。</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* フェーズ2：東京本部 × 小笠原現地 分断・同時進行マップ捜索ミッション */}
                  <div className="rounded-xl border border-indigo-700/80 bg-[#0d1527] p-3.5 space-y-3 shadow-md">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-800/60 pb-2">
                      <span className="font-bold text-indigo-300 text-xs flex items-center gap-1.5">
                        <Compass className="h-4 w-4 text-indigo-400" />
                        【フェーズ2：東京本部 × 小笠原現地 分断・同時進行マップ捜索ミッション（各人2〜3アクション・計21アクション目安）】
                      </span>
                      <div className="flex items-center gap-2">
                        <a
                          href={scenarioAssetUrl("releases/images/day5_tokyo_search_map.svg")}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white transition shadow"
                        >
                          <ExternalLink className="h-3 w-3" /> 🗼 東京8拠点マップを開く
                        </a>
                        <a
                          href={scenarioAssetUrl("releases/images/day5_chichijima_search_map.svg")}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded bg-sky-700 hover:bg-sky-600 px-2.5 py-1 text-[10px] font-bold text-white transition shadow"
                        >
                          <ExternalLink className="h-3 w-3" /> 🏝️ 父島A2・8拠点マップを開く
                        </a>
                      </div>
                    </div>

                    <div className="rounded-lg bg-black/50 border border-indigo-900/60 p-2.5 text-[11px] text-slate-200 space-y-1.5">
                      <strong className="text-sky-300 block font-bold">
                        📢 【舟越（GM・気象庁リエゾン）のアナウンス（『DAY 5 途中① 指令書』と同文）】:
                      </strong>
                      <p className="italic leading-relaxed font-mono text-slate-100">
                        （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「――通常兵器である魚雷では巨大群体の再結合を止められない以上、小笠原に伝わるクジラの『盟約の祝詞』と『海野教授のクジラ言語研究』の解析が事態を打開する鍵になります！<br />
                        　朝潮危機管理官、海野教授の研究は小笠原父島の海洋科学研究所に残っていると考えられます。しかし、既に教授が亡くなっていることから研究がそのまま残っているとは思えません。一方で、小笠原神社の元神主の子どもである吉備津を探し出す必要があります。この人物については吉備津という名前以外に、東京都江東区の本人住所が判明しています。<br />
                        　ここはチームを二つに分けて調査するのはいかがでしょうか？<br />
                        　東京本部チームは吉備津の捜索を行い、小笠原現地チームは海野教授の研究を調査、回収するのです」
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                      {/* 東京本部9拠点（8拠点＋隠し拠点） */}
                      <div className="rounded-lg border border-emerald-800/70 bg-emerald-950/20 p-3 space-y-2">
                        <div className="font-bold text-emerald-300 text-xs border-b border-emerald-900/50 pb-1">
                          🗼 東京本部チーム：東京都内 広域捜索マップ（全8拠点＋隠し拠点）GM読み上げ表
                        </div>
                        <div className="space-y-1.5 text-slate-200 leading-relaxed">
                          <p><strong className="text-emerald-300">① 元住所（江東区・深川／木場）［大家：60代女性］</strong>：2年前に転居済み。<strong>【30代くらいの細身・黒縁の丸眼鏡・紺のショルダーバッグに『クジラの尾びれの木彫り』】</strong>で、千代田区の<strong>【② 海洋研究開発機構】</strong>勤務。木場のような庶民的な下町が好きで、「晴海・豊洲・お台場・有明みたいな新しいタワマン街は合わないから、<strong>木場より西側の、昔ながらの下町が残る湾岸</strong>へ移る」と話していた。</p>
                          <p><strong className="text-emerald-300">② 海洋研究開発機構（千代田区・内幸町）［受付➔同僚：30代男性］</strong>：令状なしでは住所・番号不可。同僚「今朝急遽有休。昨日『古い祝詞を確かめに<strong>【③ 外神田の神社】</strong>へ行く』と言っていた。<strong>竹芝桟橋から徒歩20〜30分の湾岸</strong>で路地裏の古いアパート暮らし（都心はオフィス街、新木場・海の森・城南島・品川大井埠頭は倉庫や公園ばかり）。プライベートなら彼がよく通う<strong>『東京の、小笠原出身者が集まる酒場』</strong>なら知ってるかも？」</p>
                          <p><strong className="text-emerald-300">③ 吉備津神社（千代田区・外神田）［神職：年配男性］</strong>：今朝、丸眼鏡とクジラの木彫りの吉備津が来訪。古文書は<strong>【④ 永田町の国立国会図書館】</strong>へ預けてあると伝えると飛び出した。住まいは「<strong>前の木場より西側の湾岸の下町</strong>。高いビルの合間にも昔ながらの古い長屋が残っている」とのこと。</p>
                          <p><strong className="text-emerald-300">④ 国立国会図書館（千代田区・永田町）［館内売店の店員：女性］</strong>：丸眼鏡でクジラの木彫りの男性が、お昼前に資料コピーを抱えて<strong>【⑦ 品川の海洋科学大学】</strong>へ直行すると出て行った。落としたレシートが<strong>湾岸の下町にある有名な精肉店</strong>のもので、「僕の古いアパート、あの商店街からすぐ」と話していた。</p>
                          <p><strong className="text-emerald-300">⑤ 科学技術館（千代田区・北の丸公園）［展示解説員・柏木 ★小笠原パズルの鍵］</strong>：「先日、<strong>【コーダ（CODA）】</strong>と<strong>AI手話音声変換</strong>の展示を熱心に見ておられました。帰り際『ここから地下鉄ですぐ、<strong>湾岸の古い下町と高層ビルが並ぶあたり</strong>に住んでいる』とのことでした」。※海野教授について尋ねた場合（柏木の証言）：「ダイブコンピュータはパパズドルフィン倉庫の黒いケース、水中マイクは水産センター低温庫、防水カメラは小笠原神社の古文書整理棚にあります」</p>
                          <p><strong className="text-emerald-300">⑥ 国立科学博物館（台東区・上野）［鯨類担当学芸員］</strong>：先日『小笠原のマッコウクジラ展示』でクリック音言語<strong>【コーダ】</strong>に食い入っていた。「<strong>古い木造アパートの窓からすぐ南に晴海のタワマン群が見える</strong>」と話していた（晴海は新しいタワマン街なので、その<strong>すぐ北の古い下町</strong>）。</p>
                          <p><strong className="text-emerald-300">⑦ 海洋科学大学（港区港南・品川）［研究棟スタッフ］</strong>：さっき丸眼鏡にクジラの木彫りの男性が来訪。<strong>海野教授は数年前に亡くなられた</strong>と伝えると肩を落とし、「一度<strong>【⑧ 竹芝桟橋】</strong>で故郷の海を見てから家へ帰る」と出て行った。</p>
                          <p><strong className="text-emerald-300">⑧ 竹芝桟橋ターミナル（港区海岸・浜松町）［小笠原物産売店の店員］</strong>：1時間前までデッキにいたが「もう帰ります」と<strong>ついさっき帰宅済み</strong>。以前「家は<strong>ここから北東の湾岸で、新しいタワマンばかりの晴海より手前の、昔ながらの下町側</strong>」と話していた。</p>
                          <p><strong className="text-amber-300">★【隠し拠点・地図非掲載】小笠原酒場ボニンブルー（有楽町駅と新橋駅の間の海側）［マスター］</strong>：「おや、坂凪船長（や太刀魚くん）の知り合いかい！ 丸眼鏡にクジラの木彫りの吉備津くんなら一昨日も来てたよ。彼はいつも<strong>『この店から南東へ歩いて15〜20分』</strong>って帰っていくよ。」</p>
                          <p><strong className="text-emerald-200">✅【クリア判定：月島・勝どきを特定して訪問】</strong>：商店街そばの路地裏アパート付近で<strong>【吉備津】</strong>本人を発見！ 祝詞のクリック音構成（<strong>『EV-26』</strong>）と、Day 7で使用する<strong>【吉備津の直通連絡先】</strong>を入手！</p>
                        </div>
                      </div>

                      {/* 小笠原現地8拠点 */}
                      <div className="rounded-lg border border-sky-800/70 bg-sky-950/20 p-3 space-y-2">
                        <div className="font-bold text-sky-300 text-xs border-b border-sky-900/50 pb-1">
                          🏝️ 小笠原現地チーム：父島 現地調査マップ（A2・全8拠点）GM読み上げ表
                        </div>
                        <div className="space-y-1.5 text-slate-200 leading-relaxed">
                          <p className="text-amber-300 text-[10.5px] font-semibold">※推理ルール：海野教授の友達6人（父島5拠点の湊・潮見・神代・磯辺・網野＋東京⑤科学技術館の柏木）の証言を組み合わせ、3つの機材（ダイブコンピュータ・水中マイク・防水カメラ）の所在と3施設の立ち入り制限（④神社＝初瀬のみ／⑤観測所＝太刀魚のみ／⑥水産センター＝誰でも可）を解いて3資料を回収する。</p>
                          <p><strong className="text-sky-300">① 海洋科学大学 小笠原研究所（事務員）</strong>：「海野教授の研究資料は処分されてしまいましたが、よく協力していた6人の友達（<strong>湊・潮見・神代・磯辺・網野・柏木</strong>）に聞けばバックアップや実データが見つかるはずです。5人は島内の施設（神社・観測所・水産センター・海洋センター・パパズドルフィン）にいて、<strong>柏木さんは東京の科学技術館</strong>に勤めていますよ」</p>
                          <p><strong className="text-sky-300">② パパズドルフィン（網野：船長・ダイバー仲間）</strong>：「海野教授はよくここから潜っていて、自分が作ったシステムにはパスワードをかけていたんだ。たしかパスワードの手がかりは教授の<strong>ダイブコンピュータ</strong>に紐づけていたはずだよ。でも、ダイブコンピュータが今どこにあるかは覚えていなくてね」（※東京⑤の柏木の証言後、倉庫の黒いケースを確認すると鍵が入手可能［再確認はアクション消費なし］）</p>
                          <p><strong className="text-sky-300">③ ウェザーステーション展望台（ガイド）</strong>：「海野教授は夕方によくここでクジラを眺めながら、研究のメモを書いていたよ。よく一緒に潜っていた友達の<strong>柏木さん</strong>は、数年前に<strong>東京の科学技術館</strong>へ就職して行ったな。柏木さんなら教授の機材のしまい場所を覚えているかもしれないよ」</p>
                          <p><strong className="text-sky-300">④ 小笠原神社（神代：神職）［★初瀬のみ入室可］</strong>：「海野教授は小笠原神社によく顔を出して古い文献の整理を手伝っていました。奥の蔵に教授の資料が残っているはずだけど、膨大すぎてどれか分からないんです。それに蔵の奥は申し訳ないですが<strong>神社か旧家の関係者</strong>しか入ってもらうことができません」 ➔ 磯辺・柏木から防水カメラの古文書整理棚と判明し、初瀬が探すと ✅<strong>【① クジラ構文規則の草稿（EV-27）】</strong>を回収！</p>
                          <p><strong className="text-sky-300">⑤ 気象庁 小笠原観測所（潮見：先輩職員）［★太刀魚のみ入室可］</strong>：「海野教授はダイビングして得たデータを気象庁の観測所に持ち込んでいたよ。奥のデータ室に教授のシステム関係が残っているはずだけど、ロックがかかっていてね。それにデータ室は今、<strong>職員以外は立ち入り禁止</strong>になっているんです」 ➔ 東京・柏木経由でパパズドルフィン倉庫のダイブコンピュータを確認し、太刀魚が探すと ✅<strong>【② 解析システムへのアクセス（whale-study）】</strong>を回収！</p>
                          <p><strong className="text-sky-300">⑥ 小笠原水産センター（湊：職員）［★誰でも入室可］</strong>：「海野教授は水産センターでよく仕事をしていたよ。研究の協力もよくしていたから、実データや機材が低温保管庫に残っているんじゃないかな。ここは<strong>誰でも</strong>入れてもらえるから、どの機材を探せばいいか分かれば見つけられるよ」 ➔ 磯辺・柏木から水中マイク一式が低温庫と判明して探すと ✅<strong>【③ 実録音響データ4つ（EV-28〜31）】</strong>を回収！</p>
                          <p><strong className="text-sky-300">⑦ 小笠原海洋センター（磯辺：ツアーガイド兼スタッフ）</strong>：「海野教授はダイビングで使う<strong>ダイブコンピュータ</strong>と、<strong>水中マイク</strong>と、<strong>防水カメラ</strong>の3つを持っていたよ。カメラはクジラを撮影するため以外にも神社の古文書を撮ったり、マイクで深海の音を録ったりしていたな。あ、海野先生は『白いマッコウクジラは100頭に1頭の極めて知能の高いリーダー個体』だと仰っていましたよ」</p>
                          <p><strong className="text-sky-300">⑧ 二見港（港湾案内所の職員）</strong>：「海野教授の友達6人（湊・潮見・神代・磯辺・網野・柏木）は、神社・観測所・水産センター・海洋センター・パパズドルフィン、それに東京の科学技術館にいるよ。そういえば観測所と神社の奥は関係者しか入れないから、<strong>太刀魚さんや初瀬さん</strong>が行かないと中に入れないだろうね」</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 6 && (
                <div className="space-y-3.5 text-xs leading-relaxed">
                  {/* 朝8時ブリーフィング：巨大生物の完全回復・北上再開 ＆ 富士山地下微動再開 */}
                  <div className="rounded-xl border border-rose-900/60 bg-[#19101c] p-3.5 space-y-2 shadow-md">
                    <div className="flex items-center justify-between border-b border-rose-900/40 pb-1.5">
                      <span className="font-bold text-rose-300 text-xs flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-amber-400" />
                        【Day 6 朝8時ブリーフィング：巨大生物の完全回復・北上再開 ＆ 富士山微動再開】
                      </span>
                      <span className="text-[10px] font-mono text-red-400 font-bold bg-red-950/80 px-2 py-0.5 rounded border border-red-800/80">
                        駿河湾到達まで 24時間
                      </span>
                    </div>

                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（各チームの現在地）</strong>：「Day 6（決戦前日・朝8時）を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策会議を行っています。」
                    </div>

                    <div className="rounded bg-rose-950/50 border border-rose-900/60 p-2.5 text-[11px] space-y-1">
                      <strong className="text-rose-300 block">朝のブリーフィング（朝8時・巨大生物の回復と北上再開）:</strong>
                      <p className="italic text-rose-100 leading-relaxed font-mono">
                        （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「予想通りというべきか、本日の【朝8時】の時点で巨大生物がほとんど同じ大きさまで回復。駿河トラフ境界に向けて北上を再開しています。それにあわせて【富士山地下の火山性微動が再開】しました。駿河湾までは【24時間ほどで到達する見込み】で、防衛省からは速やかに対策をまとめるようにと指示がでています。」
                      </p>
                    </div>
                  </div>

                  {/* 東京側未選択情報の完全回収ガイダンス */}
                  <div className="rounded-xl border border-indigo-700/60 bg-[#0d1028] p-3 space-y-1.5 shadow-md">
                    <span className="font-bold text-indigo-300 text-xs flex items-center gap-1.5">
                      <span>🗼 【Day 6 開始時：東京班（朝潮・貝浜）未選択アクションの100%完全回収】</span>
                    </span>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Day 5で選ばれなかった東京アクション（謎のダイバーグループによる富士山麓への荷物搬入＆小笠原・八丈島・三宅島の神社から盗まれた複数隕石の海域投棄の特定、または元神主子どもの口伝）は、東京班の夜間捜査によってDay 6朝までに<strong>自動的に100%手元に揃います</strong>。
                      GMは「東京の朝潮・貝浜から徹夜の捜査完了報告が入った」と宣言し、両方の情報を開示して手詰まりを防いでください。
                    </p>
                  </div>

                  {/* フェーズ1：舌クリック音の秘密判明 ＆ 祝詞の日本語自体は無意味 */}
                  <div className="rounded-xl border border-indigo-900/60 bg-[#101026] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-indigo-900/40 pb-1.5">
                      <span className="font-bold text-amber-300 text-xs flex items-center gap-1.5">
                        <span>👅 【フェーズ1：祝詞の「舌クリック音」判明 ＆ 日本語自体は無意味】</span>
                      </span>
                      <button
                        onClick={() => handlePlayAudioCue("tongue-click")}
                        className="flex items-center gap-1.5 rounded bg-amber-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-amber-500 transition shadow"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> 舌クリック音
                      </button>
                    </div>
                    <p className="italic text-slate-200 font-mono leading-relaxed bg-black/40 p-2.5 rounded border border-indigo-950">
                      「――初瀬（PC6）の実家に保管されていた『神社の祝詞の複製』の注釈『言の葉（ことのは）をただ声高（こわだか）に唱うるのみでは届かじ。定めの順を違（たが）えず、海の中へと音（ね）を響かせよ』と、東京班が突き止めた元神主の遺族・吉備津の証言『舌を弾いてクリック音を海中筒から放つものだ』が照合された瞬間、戦慄が走ります。古代の祝詞は人間の喉の歌声ではなかった……舌を上顎・歯茎に強く打ち鳴らす鋭い『舌クリック音（吸着破裂音）』だったのだ！」
                    </p>
                    <div className="rounded bg-amber-950/40 border border-amber-800/60 p-2 text-[11px] text-amber-200 space-y-1">
                      <strong>⚠️ GM進行ヒント（プレイヤーが「祝詞を読めばいいのか？」と誤解した時の誘導）:</strong>
                      <p className="text-slate-200 leading-relaxed">
                        「祝詞を普通に日本語として読んでも、空気と水面の境界面で99.9%が跳ね返り反射して深海には届きません。祝詞の言の葉（言葉）そのものに力があるのではなく、舌を弾いて『クリック音』を発生させることが本体です。太古の島人は、音響物理を知らない後世の人間にこのクリック音を誤りなく継承させるため、『人と勇魚の契り　小笠原へ集ひ来よ　大獲物ぞ　集ひ来よ』という祝詞の型と口伝に残したのです。」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ2：古代の海中筒作法 ＆ 4段階の開示ロジック */}
                  <div className="rounded-xl border border-cyan-900/60 bg-[#0d1829] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-cyan-900/40 pb-1.5">
                      <span className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                        <span>🎋 【フェーズ2：海中筒作法 ＆ 海野ノートへ繋がる4段階の証拠ロジック】</span>
                      </span>
                      <button
                        onClick={() => handlePlayAudioCue("sea-tube")}
                        className="flex items-center gap-1.5 rounded bg-cyan-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-cyan-500 transition shadow"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> 海中筒の音響
                      </button>
                    </div>
                    <p className="italic text-slate-200 font-mono leading-relaxed bg-black/40 p-2.5 rounded border border-cyan-950">
                      「小笠原の古文書『小笠原社記（抄）』に驚くべき歴史的記録が記されています。『太古、海底の噴火とともに黒き巨影が現れしとき、島人は海中筒より鯨の神音を響かせ、太古の契りに応ずるが如く数多の鯨（勇魚）が集まり来たりて深海へ突入し、海は平穏を取り戻せり』……！」
                    </p>
                    <div className="text-[11px] text-slate-300 bg-cyan-950/30 p-2.5 rounded border border-cyan-900/40 space-y-1.5">
                      <strong className="text-cyan-200 font-bold block">
                        🪜 【海野ノートの存在価値を最大化する4段階開示ロジック（GM演出の梯子）】
                      </strong>
                      <p className="text-slate-200 leading-relaxed">
                        以下の4つの証拠を順番に確認させることで、プレイヤー全員に「なぜ海野教授のクジラ音響ノートが必要なのか」を完璧に理解させます：
                      </p>
                      <ul className="list-disc list-inside space-y-0.5 pl-1 text-[10px] text-slate-300">
                        <li><strong>① 儀礼の存在</strong>: 噴火や巨大生物出現時、神社では海へ出て海中筒から水底へ祝詞を響かせる儀礼があった</li>
                        <li><strong>② 祝詞の複製と口伝</strong>: 初瀬の『神社の祝詞の複製』（『人と勇魚の契り　小笠原へ集ひ来よ　大獲物ぞ　集ひ来よ』・言の葉を読むのみでは水底へ届かじ）と、元神主遺族（吉備津）の証言（舌を弾くクリック音）が合致</li>
                        <li><strong>③ 巨大生物の動機と火山刺激</strong>: 巨大生物は地磁気と隕石が放つ特殊な物質を追って北上し、海底付近で特別な振動を起こして海底火山を目覚めさせている</li>
                        <li><strong>④ 太古の解決史</strong>: 『小笠原社記（抄）』に、太古に海中筒の祈りでマッコウクジラを呼び集め、深海の巨大生物（巨大なイカの塊り）を捕食させて鎮めた前例がある</li>
                      </ul>
                      <p className="text-amber-300 text-[10px] pt-1 border-t border-cyan-900/60 font-semibold">
                        ➔ 「相手は巨大なイカの塊り、先人はクジラに食べさせて解決した。ならば現代の我々もクジラに呼びかけねばならない！ しかし太古の祝詞だけでは太平洋全域のクジラを駿河湾へ導けない。そこで必要になるのが――海野教授のクジラ言語ノートだ！」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ3：海野教授ノート3段階開示 ＆ 5大コーダ実録 */}
                  <div className="rounded-xl border border-indigo-900/60 bg-[#120f26] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-indigo-900/40 pb-1.5">
                      <span className="font-bold text-indigo-300 text-xs flex items-center gap-1.5">
                        <span>🐋 【フェーズ3：故・海野教授ノート 3段階開示 ＆ 5大コーダ実録テープ】</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => {
                            setDay6GuideSlideIndex(0);
                            setIsDay6GuideSlidesOpen(true);
                          }}
                          className="flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-2 py-1 text-[10px] font-bold text-white transition shadow"
                          title="QRコード・パスワード案内後に会場モニターで説明する3枚スライドを開きます"
                        >
                          <Monitor className="h-3 w-3" /> アプリ説明スライド（3枚）
                        </button>
                        <button
                          onClick={() => handlePlayAudioCue("coda-tape")}
                          className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-200 transition"
                        >
                          <Volume2 className="h-3 w-3" /> テープ音
                        </button>
                        <button
                          onClick={() => handlePlayAudioCue("climax-call")}
                          className="flex items-center gap-1 rounded bg-indigo-600 hover:bg-indigo-500 px-2 py-1 text-[10px] font-bold text-white transition shadow"
                        >
                          <Volume2 className="h-3 w-3" /> 構文テスト再生
                        </button>
                      </div>
                    </div>
                    <p className="italic text-slate-200 font-mono leading-relaxed bg-black/40 p-2.5 rounded border border-indigo-950">
                      「スピーカーから、深海の冷たい水音とともに乾いたクリック音が鳴り響きます。海野教授の遺品テープと研究ノート。マッコウクジラは深海で独自のクリック言語体系（コーダ）を操り、仲間同士で高度な会話を交わしていたのです！」
                    </p>
                    <div className="text-[11px] text-slate-300 bg-indigo-950/30 p-2.5 rounded border border-indigo-900/40 space-y-1.5">
                      <strong className="text-amber-200 font-bold block">
                        📚 海野教授ノートの3段階構成 ＆ 5大コーダ実録:
                      </strong>
                      <div className="grid grid-cols-3 gap-2 text-[10px]">
                        <div className="rounded bg-slate-900 p-2 border border-slate-800">
                          <strong className="text-cyan-300 block mb-0.5">第1段階：基礎生態事実</strong>
                          <span>マッコウクジラだけが深海1,000〜2,000mに潜水し、ダイオウイカを主食とする。</span>
                        </div>
                        <div className="rounded bg-slate-900 p-2 border border-slate-800">
                          <strong className="text-indigo-300 block mb-0.5">第2段階：クジラ言語仮説</strong>
                          <span>クリック音列（コーダ）の周波数・打数・間隔（ICI）による文法体系モデル。</span>
                        </div>
                        <div className="rounded bg-slate-900 p-2 border border-slate-800">
                          <strong className="text-amber-300 block mb-0.5">第3段階：5大コーダ実録</strong>
                          <span>①捕食、②危機、③位置指示、④到達距離（SOFAR）、⑤YES（肯定応答）。</span>
                        </div>
                      </div>
                      <p className="text-slate-300 text-[10px] pt-1 border-t border-indigo-900/60">
                        🎯 <strong>Day 5 防衛省の問いへの完全回答</strong>: 「魚雷命中後に深海で元の大きさに復活してしまうのは、1匹の生物ではなく無数のダイオウイカの【超群体（コロニー）】だから！ そして地磁気と隕石を追って富士山を目指しているその群体は、天敵である【マッコウクジラの大群】を呼び寄せて捕食させることでしか完全無力化できない！」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ3.5：『狂気の深淵を覗く』使用時の5分猶予 ＆ 心臓発作・心停止と救命（遠隔指示＋声かけ）ルール */}
                  <div className="rounded-xl border border-rose-800/80 bg-[#220912] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-rose-800/40 pb-1.5">
                      <span className="font-bold text-rose-300 text-xs flex items-center gap-1.5">
                        <span>💔 【『狂気の深淵を覗く』使用時の5分猶予 ＆ 心臓発作・救命（遠隔指示＋声かけ）ルール】</span>
                      </span>
                      <span className="text-[10px] bg-rose-950 text-rose-200 px-2 py-0.5 rounded border border-rose-700 font-bold">
                        演技不要・口頭宣言と声かけのみ（約45秒）
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-200 space-y-2 leading-relaxed font-mono">
                      <p className="text-rose-200">
                        ・プレイヤーがアプリ内の『狂気の深淵を覗き込み、クジラの言語をより理解する』ボタンを押した場合、全24語の意味が判明し<strong>【5分間の猶予（解読時間＋5分延長）】</strong>が与えられます。<br />
                        ・5分経過後（議論の一区切りまたは祝詞完成直後）、覗いたPCが<strong>【心臓発作により心停止】</strong>した旨を宣言します（※身体接触や床に倒れる等の演技は一切させず、口頭宣言と声かけのみで進行します）。
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10.5px]">
                        <div className="rounded bg-black/50 border border-rose-900/70 p-2.5 space-y-1">
                          <strong className="text-amber-300 block">▼ A. 小笠原（父島）のPCが心停止した場合：</strong>
                          <p className="italic text-slate-200">
                            GM：「『狂気の深淵』を覗いた〇〇さんが激しい心臓発作に襲われ、心停止しました！このまま数分が経過すれば絶命してしまいます！」
                          </p>
                          <p className="text-emerald-300">
                            ➔ <strong>蘇生条件（数分以内・演技不要）</strong>：①坂凪または初瀬が口頭で「救命処置（心肺蘇生・AED）を行う」と宣言 ＋ ②初瀬の直観（「意識のない人間の耳にも声は作用する」）に基づき、名前を呼び<strong>「戻ってこい」「まだ死ぬな」と声かけ</strong>を行うことで息を吹き返す。
                          </p>
                        </div>
                        <div className="rounded bg-black/50 border border-rose-900/70 p-2.5 space-y-1">
                          <strong className="text-cyan-300 block">▼ B. 東京本部のPCが心停止した場合（遠隔指示）：</strong>
                          <p className="italic text-slate-200">
                            GM：「東京本部で『狂気の深淵』を覗いた〇〇さんが心臓発作に襲われ、心停止しました！このまま数分が経過すれば絶命してしまいます！」
                          </p>
                          <p className="text-emerald-300">
                            ➔ <strong>蘇生条件（数分以内・演技不要）</strong>：①父島の坂凪または初瀬が通信越しに「東京のメンバーへ遠隔で救命処置の指示を出す」と口頭で宣言 ＋ ②初瀬の直観に基づき、名前を呼び<strong>「戻ってこい」「まだ死ぬな」と声かけ</strong>を行うことで息を吹き返す。
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* フェーズ4：祝詞完成 ＆ 防衛省運用企画局長・岸部との直接電話交渉（潜水艦SOFAR層放流・攻撃抑制） */}
                  <div className="rounded-xl border border-cyan-800/80 bg-[#091e24] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-cyan-800/40 pb-1.5">
                      <span className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                        <Radio className="h-4 w-4 text-cyan-400" />
                        <span>📡 【フェーズ4：祝詞完成（Day 6 途中①指令書） ＆ 防衛省 運用企画局長・岸部との直接電話交渉】</span>
                      </span>
                      <button
                        onClick={() => handlePlayAudioCue("climax-call")}
                        className="flex items-center gap-1.5 rounded bg-gradient-to-r from-cyan-600 to-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:from-cyan-500 hover:to-indigo-500 transition shadow"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> 祝詞メッセージ信号を試聴
                      </button>
                    </div>

                    {/* 長津の仲介アナウンス */}
                    <div className="bg-black/50 p-2.5 rounded border border-cyan-950 text-slate-200 font-mono text-[11px] space-y-1">
                      <strong className="text-cyan-300 block font-bold">📢 【オペレーターの電話交渉前アナウンス（Day 6 途中①指令書 ／ 7名時はPC7長津の個別資料SP-07に基づく）】:</strong>
                      <p className="italic text-cyan-100 leading-relaxed">
                        （🎙️ 総合オペレーター 長津）:「――クジラを駿河湾へ呼び寄せる『新言語の祝詞音声』がついに完成しましたね！ しかし、この音声を太平洋全域のクジラに届けるには海上自衛隊の協力が不可欠です。実は、防衛省で自衛隊部隊の運用を統括する運用企画局長の岸部（きしべ）は私の親戚（叔父）にあたりまして、直通の連絡先があります。ただ、厳格なリアリストである岸部局長がこんな作戦を簡単に許可してくれるかどうか……。みなさん、私にできることは連絡して回線を繋ぐことだけです。今から直通回線を繋ぎますので、説得を頼みますね！」
                      </p>
                    </div>

                    {/* 防衛省 運用企画局長・岸部との直接電話交渉パネル */}
                    <div className="rounded bg-blue-950/40 border border-blue-800/60 p-3 text-[11px] text-blue-100 space-y-2.5 font-mono">
                      <div className="flex items-center justify-between border-b border-blue-900/40 pb-1">
                        <span className="font-bold text-amber-300 flex items-center gap-1.5 text-xs">
                          <PhoneCall className="h-3.5 w-3.5 text-amber-400" />
                          <span>📞 【ホットライン：防衛省 運用企画局長・岸部（きしべ）との直接電話交渉】</span>
                        </span>
                        <span className="text-[10px] bg-red-950 text-red-300 px-2 py-0.5 rounded border border-red-800 font-bold">
                          長津の親戚コネクション直通回線
                        </span>
                      </div>

                      <div className="space-y-1.5 text-slate-200 leading-relaxed">
                        <p className="text-slate-400 text-[10px] italic">
                          （ツーツーツー……ガチャッ。受話器の向こうから、重苦しく威圧感のある声が響く）
                        </p>
                        {day4GmDestinationDecision === "tokyo" ? (
                          <div className="rounded bg-amber-950/60 border border-amber-700/80 p-2 space-y-1">
                            <span className="text-[10px] font-bold text-amber-300">
                              🟡 【Day 4で「東京湾」と結論づけていた場合の嫌味セリフ】:
                            </span>
                            <p className="italic text-amber-100">
                              （🎙️ 防衛省 運用企画局長・岸部）:「――防衛省運用企画局長の岸部だ。……ほう、一昨日は『巨大生物は東京湾へ向かう』と報告して我が海上自衛隊の展開を遅らせ、結果として駿河湾の目と鼻の先まで押し込まれる原因を作った対策本部の諸君か。その節は実に貴重なご高説をありがとう。で、こんな深夜に今度は一体どんな名案を持ってきたというのだね？」
                            </p>
                          </div>
                        ) : (
                          <p className="italic text-blue-200">
                            （🎙️ 防衛省 運用企画局長・岸部）:「――防衛省運用企画局長の岸部だ。長津からの緊急回線とはな……合同対策本部の諸君、こんな深夜に一体何の用件だね？」
                          </p>
                        )}
                      </div>

                      {/* 岸部局長の反論による思考誘導（重要ルール） */}
                      <div className="rounded bg-purple-950/50 border border-purple-700/70 p-2.5 text-[10.5px] text-purple-100 space-y-1">
                        <strong className="text-purple-300 block font-bold">
                          💡 【GM進行方針：岸部局長は愚かではない ― 反論によってプレイヤーに解答を導き出させる】
                        </strong>
                        <p className="text-slate-200 leading-relaxed">
                          プレイヤーが「クジラの祝詞（コーダ配列）」さえ解読できていれば、もし最初の提案で<strong>「音響層（水深1,000mのSOFAR層）」</strong>や<strong>「移動時間（クジラが集まるのに6〜8時間かかるため今夜送信が必要）」</strong>が抜けていても失敗にはせず、岸部局長が下の反論セリフで鋭くツッコミを入れることで、プレイヤー自身にその場で考えさせて正解へ導いてください。
                        </p>
                      </div>

                      {/* 岸部局長の2大反論と論破ロジック */}
                      <div className="grid grid-cols-2 gap-2 text-[10px] pt-1">
                        <div className="rounded bg-slate-900/90 p-2 border border-slate-700 space-y-1">
                          <strong className="text-rose-400 block font-bold border-b border-rose-900/50 pb-0.5">
                            ⚠️ 反論誘導①：【音響層（SOFAR層）が抜けている場合の岸部の反論】
                          </strong>
                          <p className="text-slate-200 italic">
                            「待て。その祝詞とやらがクジラを呼ぶ信号だとして、一体どうやって広大な太平洋にいるクジラへその音を届けるつもりだ？！ 海面や浅い海からスピーカーで音を出したところで、水中の音は数キロ先で減衰して消えるぞ！ 何百キロも先のクジラにまで音を届ける具体的な『海の層』と『手段』を示せ！」
                          </p>
                          <div className="text-emerald-300 bg-emerald-950/40 p-1.5 rounded border border-emerald-900/60 space-y-0.5">
                            <strong>🎯 反論から導き出させる解答（どちらの伝達方法でも正解）:</strong>
                            <p>・Day 5で魚雷が命中しても深海で元の大きさに復活してしまった事実（通常兵器は無効＋火山刺激リスク）。天敵はマッコウクジラのみ。</p>
                            <p>・<strong>伝達方法A（人工音源を大出力で放流）</strong>：潜水艦で水深1,000mのSOFAR層（音が減衰せず遠くまで届く層）へ潜り、水中スピーカー（水中音響送信機）で人工音源を大出力で放流する（太刀魚SP-03・浪寄SP-06）。</p>
                            <p>・<strong>伝達方法B（クジラの共鳴リレー）</strong>：音を受け取ったクジラ側が仲間同士の共鳴リレーで広域の群れへ次々と伝播させる（海野日誌EV-27・浪寄SP-06）。</p>
                          </div>
                        </div>

                        <div className="rounded bg-slate-900/90 p-2 border border-slate-700 space-y-1">
                          <strong className="text-amber-400 block font-bold border-b border-amber-900/50 pb-0.5">
                            ⚠️ 反論誘導②：【移動時間（6〜8時間）が抜けている場合の岸部の反論】
                          </strong>
                          <p className="text-slate-200 italic">
                            「潜水艦で深海から音を流す理屈はわかった。だが、なぜ『今夜、この深夜』のうちに緊急で潜水艦を動かさねばならんのだ？！ 明日の朝、目標が駿河湾に現れてから音を流せば十分ではないのか？ それとも何か、クジラは音さえ聞けば一瞬で駿河湾へ瞬間移動してくるとでも思っているのか？！」
                          </p>
                          <div className="text-emerald-300 bg-emerald-950/40 p-1.5 rounded border border-emerald-900/60 space-y-0.5">
                            <strong>🎯 反論から導き出させる解答:</strong>
                            <p>・小笠原〜伊豆諸島沖の太平洋に散らばるクジラの群れが、音を受け取ってから全速力で泳いで駿河湾へ集結するには<strong>6〜8時間の移動時間</strong>が必要（浪寄の個別資料SP-06）。</p>
                            <p>・巨大生物は明朝には駿河湾へ到達するため、6〜8時間前である<strong>今夜（前日の深夜）のうちに音の発信を開始しなければ物理的に絶対間に合わない！</strong></p>
                          </div>
                        </div>
                      </div>

                      {/* 岸部局長の折れるシーン */}
                      <div className="rounded bg-black/60 border border-blue-900 p-2 text-slate-200 space-y-1">
                        <strong className="text-cyan-300 block font-bold">
                          🤝 【岸部局長の屈服・承認（GM読み上げ用）】:
                        </strong>
                        <p className="italic text-cyan-100 leading-relaxed text-[10.5px]">
                          （🎙️ 防衛省 運用企画局長・岸部）:「――……なるほど。通常兵器の無力化と火山刺激の破滅リスク、そして深海音響の伝達とクジラの遊泳速度（6〜8時間）の逆算か。机上の空論ではなく、極めて冷徹な計算に基づいているな。……いいだろう。防衛省運用企画局長として、私が全責任を背負おう。直ちに第1潜水隊群へ緊急出動を下令する。潜水艦を深海1,000mのSOFAR層へ急速潜航させ、水中スピーカー（水中音響送信機）より貴官らの人工音源（祝詞音源）を大出力で放流させる。また、明朝の現場部隊へは『実弾魚雷の即時発射を抑制し、クジラの捕食を見届けて待機せよ』と通達しよう。――明朝の運命、君たちに託すぞ」
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* フェーズ4.5：深夜の潜水艦SOFAR層事前放流開始 */}
                  <div className="rounded-xl border border-cyan-700/80 bg-[#081a20] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-cyan-800/40 pb-1.5">
                      <span className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-cyan-400" />
                        【フェーズ4.5：深夜の潜水艦SOFAR層での人工音源・大出力放流開始（NG-06）】
                      </span>
                      <span className="text-[10px] text-cyan-300 font-mono bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                        潜水艦SOFAR放流開始
                      </span>
                    </div>
                    <div className="rounded-lg bg-black/60 border border-cyan-900/60 p-2.5 text-[11px] text-slate-200 space-y-1.5">
                      <strong className="text-cyan-300 block font-bold">
                        📢 【深夜潜水艦放流開始アナウンス（GM読み上げ用 ／ 長津メモ NG-06）】:
                      </strong>
                      <p className="italic leading-relaxed font-mono text-cyan-100">
                        （🎙️ 総合オペレーター 長津）:「――海上自衛隊の潜水艦が水深1,000mの深海SOFAR層へ到達！ 水中スピーカー（水中音響送信機）より、人工音源（新言語祝詞）の大出力での放流を開始いたしました！ 音波はSOFAR層に乗って、太平洋全域へと急速に拡散しています！ あとは夜明けの決戦までに、マッコウクジラの大群が駿河湾へ集結してくれるのを祈りましょう！」
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {currentDay === 7 && (
                <div className="space-y-4 text-xs leading-relaxed">
                  {/* 作戦発動ヘッダーバナー */}
                  <div className="rounded-xl border border-cyan-500/80 bg-gradient-to-r from-[#07242c] via-[#093539] to-[#07242c] p-3 text-cyan-200 shadow-lg flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-cyan-300 animate-spin-slow" />
                      <span className="font-bold text-white text-xs">
                        🚀 【駿河湾 最終迎撃作戦 結果】
                      </span>
                      <span className="rounded bg-black/50 px-2 py-0.5 text-[10px] text-amber-300 font-mono border border-amber-900/60">
                        迎撃標的: 【{creatureCodename || "ワタツミ"}】
                      </span>
                    </div>
                    <span className="text-[10px] text-cyan-300 font-mono">
                      海自潜水艦SOFAR層事前放流 × マッコウクジラ深海大捕食
                    </span>
                  </div>

                  {/* フェーズ1：運命の夜明け・クジラ群の到達と生体ソナー大捕食 */}
                  <div className="rounded-xl border border-rose-900/60 bg-[#160f1c] p-3.5 space-y-2 shadow-md">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-900/40 pb-1.5">
                      <span className="font-bold text-rose-300 text-xs flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-rose-400" />
                        【フェーズ1：運命の夜明け・駿河湾付近まで接近 ＆ 夜通し泳いだクジラ群の到達・大捕食】
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsDay7SonarVideoOpen(true)}
                          className="flex items-center gap-1 rounded-md bg-teal-600 hover:bg-teal-500 px-2.5 py-1 text-[11px] font-bold text-white shadow transition"
                        >
                          <Radar className="h-3.5 w-3.5" />
                          駿河湾ソナー監視動画を再生
                        </button>
                        <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/80">
                          微動完全停止・作戦成功
                        </span>
                      </div>
                    </div>
                    <div className="rounded border border-teal-500/60 bg-teal-950/40 p-2.5 text-[11px] text-teal-100">
                      📢 <strong className="text-teal-300">GMからの開始描写（各チームの現在地）</strong>：「Day 7（最終決戦の夜明け）を迎えました。東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）を通信回線で繋ぎ、両会議室から固唾を呑んで駿河湾の状況を見守っています。」
                    </div>
                    <div className="rounded bg-black/50 border border-rose-950 p-2.5 text-[11px] text-slate-200 space-y-1.5">
                      <strong className="text-cyan-300 block font-bold">🌊 夜明けの接近報告 ＆ 深海での決着ナレーション（GM読み上げ用）:</strong>
                      <p className="italic leading-relaxed font-mono text-cyan-100">
                        （🎙️ 第2オペレーター 舟越［GM・気象庁リエゾン］）:「夜明けを迎えました。現状、【富士山地下の火山性微動は継続】しており、巨大生物は水深600〜1,000mを維持して【駿河湾付近まで接近】しています！ 周辺海域に展開する海上自衛隊の潜水艦部隊および水中聴音網（パッシブソナー網）より、順次リアルタイムの探知状況と気象庁の火山観測データが入電いたします！」
                      </p>
                      <p className="italic leading-relaxed font-mono">
                        「巨大生物が水深600〜1,000mを維持して駿河湾付近まで接近。周辺海域に陣取る海自潜水艦部隊は、昨夜の約束通り魚雷発射管を開きながらも『攻撃抑制』を死守し、固唾を呑んで待機します。直後――水中聴音網（パッシブソナー網）に無数のクリック音反響！ 昨夜から放流を続けた祝詞に応え、夜を徹して太平洋を泳いできたマッコウクジラ群が駿河湾深海へ到達！ クジラたちは自らの頭部から放つ生体ソナー（エコーロケーション）で巨大生物を探知し、本能のまま深海へ一斉潜航・大捕食を敢行！ 巨大生物の超群体は完全に呑み込まれ、富士山地下深部の火山性微動は完全停止！ 自衛隊の実弾は一発も撃たれず発射中止（スタンドダウン）となりました！」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ2：長津オペレーターの作戦成功アナウンス（NG-08） */}
                  <div className="rounded-xl border border-cyan-800/80 bg-[#091e24] p-3.5 space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between border-b border-cyan-800/40 pb-1.5">
                      <span className="font-bold text-cyan-300 text-xs flex items-center gap-1.5">
                        <Radio className="h-4 w-4 text-cyan-400 animate-pulse" />
                        <span>📢 【フェーズ2：オペレーター 作戦成功アナウンス（NG-07-1・NG-07-2）】</span>
                      </span>
                    </div>
                    <div className="space-y-2 bg-black/50 p-3 rounded border border-cyan-950 text-slate-100 font-mono text-[11px] leading-relaxed">
                      <p className="italic">
                        （🎙️ 総合オペレーター 長津）:「長津です。水中聴音網（パッシブソナー網）および海自潜水艦の深海ソナー探知から、クジラと思われる生物が100頭以上、駿河湾に集結しています。昨夜からの呼びかけに応えたものと考えられます。さらに太平洋全域から、後続の1,000頭近くが駿河湾への移動を示しています。」
                      </p>
                      <p className="italic text-cyan-200">
                        「　先ほどから、クジラが深海へと潜水を開始。水深1,000m付近の巨大生物への複数回の接触が見られます。大量のクジラが一斉に巨大生物に喰らいついていると考えられます。」
                      </p>
                      <p className="italic text-cyan-100">
                        「　深海ソナー探知の結果、巨大生物は大幅にその大きさが縮小しており、さきほどクジラとの区別がつかなくなりました。同時に、この巨大生物から発せられていた特有の振動も完全に停止しています。」
                      </p>
                      <p className="italic text-emerald-200">
                        「　――気象庁火山監視課より緊急入電！ 富士山地下深部における火山性微動、急激に減衰しており、さきほど完全に停止が確認できました！」
                      </p>
                      <p className="italic text-amber-200">
                        「　防衛省・自衛艦隊司令部より全潜水艦へ通達入電、『目標の完全消滅を確認。魚雷発射管閉鎖、全部隊攻撃中止（スタンドダウン）』の命令がありました！」
                      </p>
                      <p className="italic text-slate-200">
                        「　このあと引き続き巨大生物が復活してこないか継続監視を行うようですが、現状クジラたちが、太古からの盟約に従って巨大生物を殲滅。富士山噴火を直前で停止できたと考えられます。」
                      </p>
                      <p className="italic text-white font-bold border-t border-cyan-900/60 pt-1.5">
                        「　皆さん、やりました。我々と、クジラの勝利です」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ3：防衛省 運用企画局長・岸部からの直通電話 ＆ 舟越（気象庁）からの太刀魚宛て緊急連絡（last-mission ➔ 吉備津への連絡） */}
                  <div className="rounded-xl border border-blue-900/80 bg-[#0d162b] p-3.5 space-y-2.5 shadow-md">
                    <span className="font-bold text-blue-300 text-xs flex items-center gap-1.5 border-b border-blue-900/40 pb-1.5">
                      <Shield className="h-4 w-4 text-blue-400" />
                      【フェーズ3：防衛省 運用企画局長・岸部からの直通電話・個別資料配布 ＆ 舟越（気象庁）からの太刀魚宛て緊急連絡（last-mission ➔ 吉備津連絡）】
                    </span>
                    <div className="rounded bg-black/60 border border-blue-800/60 p-3 text-[11px] text-blue-100 space-y-2.5 font-mono">
                      <p className="text-slate-400 text-[10px] italic">
                        （長津の歓声が響く司令室。突如、防衛省直通のホットライン赤電話が鳴り響く）
                      </p>
                      <p className="italic leading-relaxed">
                        （🎙️ 防衛省 運用企画局長・岸部）:「――朝潮君、貝浜君、聞こえるかね。<br />
                        ……まずは、事態をここまで抑え込んだ君たちの尽力には感謝する。<br /><br />
                        だがね……自衛隊の出動まで閣議決定しておいて、自衛隊側は何の活動もしなかったというのは、世間にも国会にも説明ができないんでね。ここは、海上自衛隊の出動を決めた総理が国民に説明するために、少し稼働したいと言っている。<br /><br />
                        このあと、駿河湾沖合に向けて、自衛隊側から『害獣駆除の掃討攻撃（爆雷・魚雷投下）』を一斉に行わせる。そもそも、クジラの攻撃で相手が完全に消滅したという確固たる証拠があるわけでもないだろう？<br /><br />
                        世間には『海上自衛隊が役に立った』という証明にもなるし、総理も自分の決断に自信が持てる。<br /><br />
                        <strong className="text-cyan-200 font-bold">君たちの功績を出さず、国家防衛上の機密として処理したい。だが、君たちの功績として発表し、海上自衛隊は何もせずに解決できたとすることも、今ならばできる。クジラの祝詞などの詳細は伏せるがね。機転を効かせたヒーローとしてメディアにも取り上げてもらうことになる。どちらを選ぶか決めてほしい。このあとの政府の発表内容に関わるからな。少し私の方で時間を稼いでおく。また電話する</strong>」
                      </p>
                      <div className="rounded bg-blue-950/60 border border-blue-700/60 p-2 text-[10px] text-amber-300 font-bold">
                        👉 GM進行メモ①: ここでDay 7個別資料全7枚（SP-08〜SP-14）を配布し、議論の時間をとります。議論が始まってすぐ、【第2オペレーター・舟越（気象庁リエゾン／GM）から気象庁経由の緊急連絡（太刀魚指名）】を割り込ませます。
                      </div>

                      <div className="rounded bg-amber-950/50 border border-amber-700/70 p-2.5 space-y-1.5 text-amber-100">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-amber-300 block font-bold text-xs">
                            📞 【追加の電話（議論が始まってすぐ）：気象庁からの緊急連絡（太刀魚指名）／第2オペレーター 舟越（GM）】
                          </strong>
                          <button
                            type="button"
                            onClick={() => setIsDay7WhaleVoiceVideoOpen(true)}
                            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-600 hover:bg-blue-500 px-2.5 py-1 text-[11px] font-bold text-white font-sans shadow transition"
                          >
                            <Play className="h-3.5 w-3.5" />
                            クジラ受信音声・波形動画を再生（5回繰り返し）
                          </button>
                        </div>
                        <p className="italic leading-relaxed">
                          （🎙️ 第2オペレーター 舟越［気象庁リエゾン］）:「太刀魚さん、海上自衛隊からの連絡です。実は今、現場海域に展開している海上自衛隊の潜水艦部隊から、『ソナー上ではもはや撃つべき対象が確認できず、これ以上魚雷を撃つ必要性が本当にあるのか？』という確認と疑問の声が複数上がっているそうなんです。とはいえ命令ですから、彼らも逆らいにくいと思います。<br />
                          　現場のクジラたちが先ほどから【同じクリック音】を何度も繰り返し発信しているそうです。音源を送りますので、太刀魚さんと合同対策本部の皆さんなら、このクジラの発信している音の意味が何なのか調べられませんか」
                        </p>
                        <p className="text-[10px] text-amber-200 font-bold">
                          👉 GM進行メモ②: ここで全員にアプリ画面右上の『コード入力』へ【last-mission】を入力させ、受信したクジラの4音声を確認させます。
                        </p>
                      </div>

                      <div className="rounded bg-emerald-950/50 border border-emerald-700/70 p-2.5 space-y-1.5 text-emerald-100">
                        <strong className="text-emerald-300 block font-bold text-xs">
                          🐋 【コード『last-mission』の4音声確認 ➔ 吉備津（きびつ）への電話連絡】
                        </strong>
                        <p className="text-[10.5px] text-slate-200 leading-relaxed">
                          1. 全員がアプリ右上の『コード入力』に<strong>【last-mission】</strong>を入力すると、4つのクジラ音声が再生されます：<br />
                          　・Voice A（ド・ドーッカッカッ）＝<strong>【人間とクジラ】</strong><br />
                          　・Voice B（チ・トン・チ）＝<strong>【約束】</strong><br />
                          　・Voice C（ポ・ルル・トーン）＋ Voice D（タ・タン・ドーン）＝ 海野教授のサンプリングにもシミュレーションにもない<strong>【未知の2語】</strong>！<br />
                          2. Day 5の最後で東京班が入手した<strong>【吉備津の直通連絡先】</strong>に電話してこの音を尋ねると、吉備津が答えます：
                        </p>
                        <p className="italic text-emerald-200 bg-black/40 p-2 rounded border border-emerald-800/60">
                          （🎙️ 元神主の子ども・吉備津）:「――ああ、その音（『ポ・ルル・トーン』『タ・タン・ドーン』）ならわかります！ 古文書に記されていた祝詞の返礼の合図です。クジラからの合図で、人間に対して『ありがとう』『ごちそうさま』、または『（人間との約束が）完了した』という意味ですよ！」
                        </p>
                      </div>

                      <div className="rounded bg-indigo-950/50 border border-indigo-700/70 p-2.5 space-y-1.5 text-indigo-100">
                        <strong className="text-cyan-300 block font-bold text-xs">
                          ✅ 【岸部へクジラの言葉の意味を報告 ➔ 実弾攻撃の完全中止と最終公表方法（2択）の選択】
                        </strong>
                        <p className="italic leading-relaxed">
                          （🎙️ 防衛省 運用企画局長・岸部）:「――なんだと……！『人間とクジラの約束は完了した』『ありがとう、ごちそうさま』……クジラ自身が、巨大生物の完全な捕食と盟約の完了を我々に伝えてきていたというのか！<br />
                          　……これで確証が得られた。目標は完全に消滅しており、もはや魚雷を撃つ必要など微塵もない！ 総理にも私から責任を持って進言し、実弾掃討攻撃は完全に中止させる！<br />
                          　その上で、総理および国民への最終的な説明・公表方法としては、次のどちらの形でも通すことができる。<br />
                          　<strong>選択肢A：【自衛隊の作戦によって巨大生物が完全消滅した（自衛隊の功績）】</strong>として発表するか。<br />
                          　<strong>選択肢B：【合同対策本部の作戦が奏功し、完全消滅を自衛隊が確認できた（自分たちの功績）】</strong>として発表するか。<br />
                          　クジラたちの命も盟約も守られた今、この歴史的勝利をどちらの形で世に発表するか――朝潮危機管理官、最後の決断を聞かせてくれ！」
                        </p>
                      </div>

                      <p className="italic leading-relaxed pt-1">
                        （🎙️ 防衛省 運用企画局長・岸部）:「……わかった。このあと、政府からの公式発表がある。<br />
                        <strong className="text-amber-300 text-xs font-bold">いずれにしても、君たちが正しかった。感謝する</strong>」
                      </p>
                      <p className="text-slate-400 text-[10px] italic">
                        （ツーツーツー……と静かに終話音が響く）
                      </p>
                    </div>
                  </div>

                  {/* フェーズ4：テレビ臨時ニュース（政府公式発表の全国報道・2パターン分岐） */}
                  <div className="rounded-xl border border-red-900/80 bg-[#1a0f12] p-3.5 space-y-3 shadow-md">
                    <span className="font-bold text-red-300 text-xs flex items-center gap-1.5 border-b border-red-900/40 pb-1.5">
                      <Flame className="h-4 w-4 text-red-400" />
                      【フェーズ4：テレビ臨時ニュース（政府公式発表・プレイヤーの選択に応じた2パターン）】
                    </span>

                    {/* パターンA */}
                    <div className="rounded bg-black/60 border border-red-800/60 p-3 text-[11px] text-red-100 space-y-2 font-mono">
                      <div className="text-amber-300 font-bold text-xs border-b border-red-900/50 pb-1">
                        ▼ パターンA：「自衛隊の作戦によって完全消滅した（自衛隊の功績）」を選んだ場合（報道A）
                      </div>
                      <p className="text-slate-400 text-[10px] italic">
                        （画面が切り替わり、ニューススタジオの引き締まったアナウンサーの声が流れる）
                      </p>
                      <p className="italic leading-relaxed">
                        （🎙️ ニュースアナウンサー）:「――ここで、政府・非常災害対策本部からの臨時記者会見の模様をお伝えします。<br /><br />
                        伊豆諸島から駿河湾にかけて続いていた連続海底噴火と、富士山地下深部で観測されていた火山性微動について、内閣官房長官は先ほど、<strong>一連の危機事態が完全に沈静化した</strong>と発表しました。<br /><br />
                        政府の発表によりますと、西之島沖から駿河トラフにかけて北上していた『未確認の超巨大海洋生物』が、海底のマグマ網を刺激し、富士山の火山活動を誘発していた可能性が高いことが判明しました。<br /><br />
                        これに対し、政府の『有害鳥獣駆除』方針に基づき緊急出動していた海上自衛隊が、今朝未明、駿河湾口沖合の深海においてこの巨大生物を捕捉。<strong>潜水艦部隊による特命深海作戦を敢行し、この巨大生物の完全消滅を確認した</strong>とのことです。<br /><br />
                        これを受け気象庁は富士山の噴火警戒レベルを【レベル1】へ引き下げ、総理大臣は『自衛隊の果敢な決断と迅速な作戦行動が、国土と国民の生命を守り抜いた』と声明を発表しています――」
                      </p>
                    </div>

                    {/* パターンB */}
                    <div className="rounded bg-black/60 border border-emerald-800/60 p-3 text-[11px] text-emerald-100 space-y-2 font-mono">
                      <div className="text-emerald-300 font-bold text-xs border-b border-emerald-900/50 pb-1">
                        ▼ パターンB：「合同対策本部の作戦が奏功し、完全消滅は自衛隊が確認できた（自分たちの功績）」を選んだ場合（報道B）
                      </div>
                      <p className="text-slate-400 text-[10px] italic">
                        （画面が切り替わり、ニューススタジオの引き締まったアナウンサーの声が流れる）
                      </p>
                      <p className="italic leading-relaxed">
                        （🎙️ ニュースアナウンサー）:「――ここで、政府・非常災害対策本部からの臨時記者会見の模様をお伝えします。<br /><br />
                        伊豆諸島から駿河湾にかけて続いていた連続海底噴火と、富士山地下深部で観測されていた火山性微動について、内閣官房長官は先ほど、<strong>一連の危機事態が完全に沈静化した</strong>と発表しました。<br /><br />
                        政府の発表によりますと、西之島沖から駿河トラフにかけて北上していた『未確認の超巨大海洋生物』が、海底のマグマ網を刺激し、富士山の火山活動を誘発していた可能性が高いことが判明しました。<br /><br />
                        今朝未明、海上保安庁・気象庁・海洋科学大学などによる『海洋災害合同対策本部』の特別チームが機転を効かせた<strong>独自の無力化作戦を敢行して見事に奏功し、現場に展開していた海上自衛隊の潜水艦部隊がその完全消滅を確認したため、実弾による武力攻撃は不要となった</strong>とのことです。<br /><br />
                        これを受け気象庁は富士山の噴火警戒レベルを【レベル1】へ引き下げ、総理大臣は『一発の砲火も交えることなく、現場の機転と科学の力で日本を救った海洋災害合同対策本部のメンバーは、我が国の誇りでありヒーローである』と称える声明を発表しています――」
                      </p>
                    </div>
                  </div>

                  {/* フェーズ5：エピローグ */}
                  <div className="rounded-xl border border-indigo-800/70 bg-[#0f1226] p-3.5 space-y-2 shadow-md">
                    <span className="font-bold text-indigo-300 text-xs flex items-center gap-1.5 border-b border-indigo-900/40 pb-1.5">
                      <span>🕊️ 【フェーズ5：エピローグ（それぞれの日常へ）】</span>
                    </span>
                    <div className="rounded bg-indigo-950/50 border border-indigo-800/60 p-3 space-y-1.5 text-[11px] text-slate-200 font-mono">
                      <p className="italic leading-relaxed">
                        テレビから流れる臨時ニュースと、日本中を包む安堵のざわめきを背に、合同対策本部のメンバーたちは静かにデスクを片付け、それぞれの日常へと戻っていく。
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 右側：このフェーズで公開すべき証拠とプレイヤー管理 */}
        <div className="col-span-4 min-w-0 flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-5 overflow-y-auto">
          {/* 各キャラクターへの特別配布カード（このDayに開示されるカード） */}
          {(() => {
            const daySpecialCards = SPECIAL_CHARACTER_CARDS.filter(
              (sc) => sc.revealDayNumber === currentDay
            );
            if (daySpecialCards.length === 0) return null;
            return (
              <div className="mb-4 rounded-xl border border-amber-700/70 bg-amber-950/20 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    📑 Day {currentDay} 個別資料（各キャラクター専用）
                  </span>
                  <span className="rounded bg-amber-900/80 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                    {daySpecialCards.length}枚配布
                  </span>
                </div>
                <div className="space-y-2">
                  {daySpecialCards.map((sc) => (
                    <div
                      key={sc.id}
                      className="rounded-lg border border-amber-800/60 bg-slate-950 p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-amber-200">
                          [{sc.cardCode}] {sc.title}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0"
                          style={{ backgroundColor: sc.accentHex }}
                        >
                          {sc.categoryLabel}
                        </span>
                      </div>
                      {sc.rubyHtml ? (
                        <div
                          className="text-[10.5px] text-slate-300 leading-[1.9] [&_ruby]:whitespace-nowrap [&_rt]:text-[6.5px] [&_rt]:leading-none [&_rt]:text-slate-400"
                          dangerouslySetInnerHTML={{ __html: sc.rubyHtml }}
                        />
                      ) : (
                        <p className="text-[10.5px] text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {sc.description}
                        </p>
                      )}
                      {sc.fivePlayerFallbackNote && (
                        <div className="text-[9.5px] text-amber-400 font-semibold pt-0.5">
                          {sc.fivePlayerFallbackNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Day {currentDay} 配布・開示証拠チェック
            </h4>
            {[2, 3, 4, 5].includes(currentDay) && (
              <span className="text-[10px] text-indigo-400 font-semibold">
                合議選択連動中
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {(() => {
              const safeEvidences = project.evidences || [];
              const safeCharacters = project.characters || [];
              // Dayごとに表示する証拠を計算
              let displayedEvidences = safeEvidences.filter((e) => e.foundPhase === currentDay);

              if (currentDay === 4) {
                // Day 4で選択されたアクション（Day 3繰り越し含む）の証拠を追加
                const day4ChosenActionIds = [selectedDay4TokyoAction, ...selectedDay4FieldActions];
                const day4ChosenEvIds = ALL_ACTION_DEFS
                  .filter((a) => day4ChosenActionIds.includes(a.id))
                  .map((a) => a.evidenceId);
                const extraEvidences = safeEvidences.filter(
                  (e) => day4ChosenEvIds.includes(e.id) && !displayedEvidences.some((de) => de.id === e.id)
                );
                displayedEvidences = [...displayedEvidences, ...extraEvidences];
              } else if (currentDay === 5) {
                // Day 5で選択された総力調査アクションの証拠を追加
                const day5ChosenActionIds = [selectedDay5TokyoAction, ...selectedDay5FieldActions];
                const day5ChosenEvIds = ALL_ACTION_DEFS
                  .filter((a) => day5ChosenActionIds.includes(a.id))
                  .map((a) => a.evidenceId);
                const extraEvidences = safeEvidences.filter(
                  (e) => day5ChosenEvIds.includes(e.id) && !displayedEvidences.some((de) => de.id === e.id)
                );
                displayedEvidences = [...displayedEvidences, ...extraEvidences];
              }

              if (displayedEvidences.length === 0) {
                return (
                  <div className="rounded border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                    このDayに新たに配る直接資料はありません
                  </div>
                );
              }

              return displayedEvidences.map((ev) => {
                const owner = safeCharacters.find((c) => c.id === ev.ownerId);

                // アクション連動チェック
                let isActionSelected = false;
                let linkedActionName = "";

                if (currentDay === 2) {
                  const tokyoMatch = TOKYO_ACTIONS.find((a) => a.evidenceId === ev.id);
                  const fieldMatch = FIELD_ACTIONS.find((a) => a.evidenceId === ev.id);
                  if (tokyoMatch) {
                    linkedActionName = tokyoMatch.id;
                    isActionSelected = selectedTokyoAction === tokyoMatch.id;
                  } else if (fieldMatch) {
                    linkedActionName = fieldMatch.id;
                    isActionSelected = selectedFieldActions.includes(fieldMatch.id);
                  }
                } else if (currentDay === 3) {
                  const tokyoMatch = DAY3_TOKYO_ACTIONS.find((a) => a.evidenceId === ev.id);
                  const fieldMatch = DAY3_FIELD_ACTIONS.find((a) => a.evidenceId === ev.id);
                  if (tokyoMatch) {
                    linkedActionName = tokyoMatch.id;
                    isActionSelected = selectedDay3TokyoAction === tokyoMatch.id;
                  } else if (fieldMatch) {
                    linkedActionName = fieldMatch.id;
                    isActionSelected = selectedDay3FieldActions.includes(fieldMatch.id);
                  }
                } else if (currentDay === 4) {
                  const tokyoMatch = ALL_TOKYO_ACTIONS.find((a) => a.evidenceId === ev.id);
                  const fieldMatch = ALL_FIELD_ACTIONS.find((a) => a.evidenceId === ev.id);
                  if (tokyoMatch) {
                    linkedActionName = tokyoMatch.id;
                    isActionSelected = selectedDay4TokyoAction === tokyoMatch.id;
                  } else if (fieldMatch) {
                    linkedActionName = fieldMatch.id;
                    isActionSelected = selectedDay4FieldActions.includes(fieldMatch.id);
                  }
                } else if (currentDay === 5) {
                  const tokyoMatch = ALL_TOKYO_ACTIONS.find((a) => a.evidenceId === ev.id);
                  const fieldMatch = ALL_FIELD_ACTIONS.find((a) => a.evidenceId === ev.id);
                  if (tokyoMatch) {
                    linkedActionName = tokyoMatch.id;
                    isActionSelected = selectedDay5TokyoAction === tokyoMatch.id;
                  } else if (fieldMatch) {
                    linkedActionName = fieldMatch.id;
                    isActionSelected = selectedDay5FieldActions.includes(fieldMatch.id);
                  }
                }

                const isLinkedDay = [2, 3, 4, 5].includes(currentDay);
                const isLinkedAndActive = isLinkedDay && isActionSelected;

                return (
                  <div
                    key={ev.id}
                    className={`rounded-lg border p-3 text-xs transition ${
                      isLinkedAndActive
                        ? "border-emerald-600/70 bg-emerald-950/25 shadow-sm"
                        : "border-slate-800 bg-slate-950"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isLinkedDay && linkedActionName && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              isActionSelected
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {linkedActionName} {isActionSelected ? "開示中" : "未選択"}
                          </span>
                        )}
                        <span
                          className={`font-bold ${
                            isLinkedAndActive
                              ? "text-emerald-300"
                              : "text-indigo-300"
                          }`}
                        >
                          {ev.title}
                        </span>
                      </div>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 whitespace-nowrap">
                        {owner ? owner.name.split(":")[0] : "全体"}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{ev.description}</p>
                    {ev.glossaryNote && (
                      <p className="mt-1.5 rounded border border-slate-800 bg-slate-900/70 px-2 py-1 text-[10px] text-slate-400 leading-snug whitespace-pre-wrap">
                        {ev.glossaryNote}
                      </p>
                    )}
                    {ev.id === "ev-aerial-recon-report" && isActionSelected && (
                      <button
                        onClick={() => setIsPhotoModalOpen(true)}
                        className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-amber-300 hover:text-amber-200 transition"
                      >
                        <ImageIcon className="h-3 w-3" /> 空撮写真をモーダルで確認
                      </button>
                    )}
                  </div>
                );
              });
            })()}

            {(project.evidences || []).filter((e) => e.foundPhase === currentDay).length === 0 && (
              <div className="rounded border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                このDayに新たに配る直接資料はありません
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 空撮写真拡大モーダル */}
      {isPhotoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
          onClick={() => setIsPhotoModalOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">
                    海上保安庁 羽田航空基地 MA722撮影 緊急偵察写真
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    撮影日時: Day 2 08:42 | 撮影高度: 3,000ft | 撮影位置: 西之島北西約25海里
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPhotoModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 relative rounded-xl overflow-hidden border border-slate-800 bg-black flex items-center justify-center max-h-[60vh]">
              <img
                src={scenarioAssetUrl("releases/images/aerial_recon_wide.jpg")}
                alt="西之島北西海域 空撮写真"
                className="w-full h-auto max-h-[60vh] object-contain"
              />
            </div>

            <div className="mt-4 rounded-lg bg-slate-900/90 border border-slate-800 p-3 text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-amber-300">
                【画像解析所見（海上保安庁 警備救難部 航空分析班）】
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                ・背景（写真上方）に西之島海底火山の噴煙が明瞭に確認できる。<br />
                ・中央部海面に、時速約6km（約3.3ノット）で北上する水面下物体が形成した明瞭なV字型の<strong>ケルビン波（航跡波）</strong>を観測。<br />
                ・ケルビン波が海面に現れていることから、撮影当時、対象は何らかの理由により一時的に<strong>水深10〜20mの海面直下スレスレまで急浮上</strong>していたと推定される。<br />
                ・水面下に透けて見える影の推定全長は<strong>300〜400メートル</strong>。<br />
                ・なお、撮影から数分後、影は急速に水深800m以深の深海へ潜航し、光学視界から消失した。
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 火山活動監視状況図 大画面モーダル */}
      {isChartModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-6"
          onClick={() => setIsChartModalOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-rose-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {chartModalDay === 4
                      ? "海上保安庁 火山活動監視状況図（Day 4：明神礁海底噴火 ＆ 地震観測）"
                      : "海上保安庁 火山活動監視状況図（伊豆・小笠原海嶺 全域）"}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {chartModalDay === 5
                      ? "JAPAN COAST GUARD VOLCANIC MONITORING CHART (CHART NO. V-2024 / WGS84) | 富士山連動危機"
                      : chartModalDay === 4
                      ? "JAPAN COAST GUARD VOLCANIC MONITORING CHART (CHART NO. V-2024 / WGS84)"
                      : "JAPAN COAST GUARD - VOLCANIC ACTIVITY MONITORING REPORT (WGS84) | 観測記録海図"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={chartModalDay === 5 ? scenarioAssetUrl("releases/images/eruption_monitoring_chart_portrait_day5.svg") : chartModalDay === 4 ? scenarioAssetUrl("releases/images/eruption_monitoring_chart_portrait_day4.svg") : scenarioAssetUrl("releases/images/eruption_monitoring_chart_portrait_day3.svg")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-300 transition border border-slate-700"
                  title="原寸ベクターSVGを別タブで表示"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> 別タブで開く
                </a>
                <button
                  onClick={() => setIsChartModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#081325] flex items-center justify-center p-2 min-h-[420px]">
              <EruptionMonitoringChart day={chartModalDay} className="w-full h-full max-h-[68vh] object-contain select-none" />
            </div>

            <div className="mt-3 rounded-lg bg-slate-900/90 border border-slate-800 p-3 text-xs text-slate-300 space-y-1">
              {chartModalDay === 5 ? (
                <>
                  <div className="flex items-center justify-between font-semibold text-rose-300">
                    <span>【Day 5 観測要綱および富士山連動危機所見】</span>
                    <span className="font-mono text-rose-400 font-bold">駿河トラフ到達まで残り48時間</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    ・<strong>御蔵島沖の噴火（Day 4海底噴火）</strong>：明神礁沖を通過した物体が北上し、御蔵島沖海底カルデラで連動爆発。<br />
                    ・<strong>八丈島への地震波及</strong>：御蔵島沖噴火を震源とするM4.0・震度3の地震を八丈島で観測。<br />
                    ・<strong>富士山直下・深部火山性微動観測</strong>：富士山地下のマグマ網が連動刺激され、深部低周波微動が観測開始。破局噴火までのカウントダウン宣告。
                  </p>
                </>
              ) : chartModalDay === 4 ? (
                <>
                  <div className="flex items-center justify-between font-semibold text-rose-300">
                    <span>【Day 4 観測要綱および噴火連動所見】</span>
                    <span className="font-mono text-cyan-400">連動速度: 時速約6km 北上</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    ・<strong>明神礁の海底噴火（Day 3海底噴火）</strong>：鳥島沖を通過した深海物体が北上を継続し、明神礁の海底カルデラで第3の連動大爆発が発生。他島名と重ならない海図西側に明瞭に記録。<br />
                    ・<strong>青ヶ島・八丈島の火山性地震</strong>：海底噴火に伴い、両島にて有感を含む火山性群発微動（震度1〜2）が観測。島民に不穏な空気が広がる。<br />
                    ・<strong>小笠原救難隊</strong>：現地捜索組は母船とともに父島本島（二見港）へ無事帰還・集結。
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between font-semibold text-rose-300">
                    <span>【噴火日程および連動性観測所見】</span>
                    <span className="font-mono text-cyan-400">移動速度: 時速6.25km (日速約150km)</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    ・<strong>西之島（Day 2 噴火）</strong>：突発的大規模噴火発生。周辺船舶へ緊急退避命令。<br />
                    ・<strong>鳥島沖（Day 3 噴火）</strong>：鳥島海底カルデラが連動大爆発。噴煙高度数千メートル。<br />
                    ・<strong>北上ベクトル</strong>：西之島から鳥島沖までの距離は約350km。Day 1 09:00（西之島近海）からDay 3 17:00（鳥島沖）までの56時間で到達しており、時速6.25km（日速約150km）のペースで深海を北上する物体が、通過した先々の火山を順次爆発させている動かぬ証拠。<br />
                    ・<strong>未噴火警戒域</strong>：北方の青ヶ島、八丈島、三宅島、伊豆大島、富士山方面は現時点で未噴火（残り4日で富士山直下に到達）。
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Day 3 作戦海図 W-3100 GM用大画面モーダル */}
      {isTacticalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-6"
          onClick={() => setIsTacticalModalOpen(false)}
        >
          <div
            role="dialog" aria-modal="true" aria-label="海図の拡大表示"
            className="relative max-w-6xl w-full h-[94dvh] rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl overflow-y-auto flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-950 border border-rose-700 text-rose-400">
                  <ShieldAlert className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    【GM専用 大画面作戦海図 W-3100】全36セクター索敵盤 ＆ 巨大生物潜航マップ（真相）
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    縮尺 1:200,000 / WGS84 ｜ 深度400m潜航座標・三辺測量反響円表示
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/images/day3_sonar_tactical_chart.svg")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-300 transition border border-slate-700"
                  title="原寸ベクターSVGを別タブで表示"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> 画像を別タブで開く
                </a>
                <button
                  type="button"
                  onClick={() => setIsTacticalModalOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                  title="閉じる (Escキーでも閉じられます)"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-3 flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#07111e] flex items-center justify-center min-h-[300px]">
              <Day3TacticalMap defaultMode="gm" fitToContainer className="w-full h-full min-h-0" />
            </div>

            <div className="mt-3 shrink-0 rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 text-xs text-slate-300">
              <div className="flex items-center justify-between text-[11px] leading-relaxed">
                <div>
                  <span className="font-bold text-rose-300">【GM真相情報】</span>
                  怪物はセクターB-3（水深400m）。判定: B-3直上=直下捕捉 ｜ B-3隣接=約20km先反響 ｜ 熱水直上(D-2/C-5/E-5)=探知不能 ｜ 熱水隣接=直下不在確定＆周囲妨害
                </div>
                <div className="font-mono text-cyan-400">
                  1セクター: 約20km四方
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Day 1 航海用海図 大画面モーダル（GM・白地図両対応） */}
      {isDay1ModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-6"
          onClick={() => setIsDay1ModalOpen(false)}
        >
          <div
            className="relative max-w-6xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* モーダルヘッダー */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-950 border border-cyan-800 text-cyan-400">
                  <Navigation className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    小笠原南西海域 航海用海図（CHART NO. W-2704）
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300">
                      {day1ViewMode === "investigation" ? "白地図（プレイヤー提示用）" : "対策本部解析図（GM用）"}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    縮尺 1:50,000 / 緯度1分 = 1海里 (NM) | 中心: 27°04.0&apos;N, 142°06.0&apos;E (SOS地点)
                  </p>
                </div>
              </div>

              {/* モード切り替えタブ ＆ アクション */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setDay1ViewMode("investigation")}
                    className={`flex items-center gap-1 px-3 py-1 rounded font-semibold transition ${
                      day1ViewMode === "investigation"
                        ? "bg-cyan-700 text-white shadow ring-1 ring-cyan-400"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <EyeOff className="h-3 w-3" /> 白地図（プレイヤー用）
                  </button>
                  <button
                    type="button"
                    onClick={() => setDay1ViewMode("tactical")}
                    className={`flex items-center gap-1 px-3 py-1 rounded font-semibold transition ${
                      day1ViewMode === "tactical"
                        ? "bg-indigo-600 text-white shadow ring-1 ring-indigo-400"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Eye className="h-3 w-3" /> GM解析図
                  </button>
                </div>

                <a
                  href={
                    day1ViewMode === "investigation"
                      ? scenarioAssetUrl("releases/images/day1_nautical_chart_white.svg")
                      : scenarioAssetUrl("releases/images/day1_nautical_chart_gm.svg")
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-300 transition border border-slate-700"
                  title="別タブで原寸SVGを表示"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> 別タブで開く
                </a>

                <button
                  type="button"
                  onClick={() => setIsDay1ModalOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                  title="閉じる"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            {/* モーダルメイン表示部 */}
            <div className="mt-3 flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#0f172a] p-2 flex items-center justify-center min-h-[460px]">
              <div className="w-full h-full max-h-[72vh] flex items-center justify-center">
                <Day1NauticalMap
                  mode={day1ViewMode === "investigation" ? "player" : "gm"}
                  className="w-full h-full object-contain select-none"
                />
              </div>
            </div>

            {/* モーダル下部解説 */}
            <div className="mt-3 rounded-lg bg-slate-900/90 border border-slate-800 p-3 text-xs text-slate-300">
              {day1ViewMode === "investigation" ? (
                <div>
                  <strong className="text-cyan-300 block mb-1">
                    【プレイヤー提示用 白地図】漂流予測パズル作図要領:
                  </strong>
                  <p className="text-[11px] text-slate-300">
                    救難信号発信位置を中心に、北東に父島・南島、東側および南東側に危険な暗礁群が点在。各PCの専門知識（風・海流・到着所要時間40分・船の姿勢）を合成して自力で作図計算させます（解答非表示）。
                  </p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between font-semibold text-amber-300 mb-1">
                    <span>【対策本部解析図（GM用）】漂流予測の正解とベクトル合成:</span>
                    <span className="text-emerald-400 font-bold">⭐ 救助海域: 東北東へ約2.5海里</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    南西強風15m/sによる風圧流（北東へ約1.5kt）＋ 黒潮支流（真東へ2.0kt）＝【東北東へ約2.5kt】。東側・南東側の暗礁群を北側にすり抜け、発信から1時間後の遭難船を救助成功！
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 🔀 全7日間 成功・失敗分岐フローチャート モーダル（GM進行資料） */}
      {isFlowchartModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsFlowchartModalOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-950 border border-rose-700 text-rose-400">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    『{project.title}』 Day 1〜Day 7 成功・失敗分岐フローチャート（A4・1枚完結）
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Day 1の救助再挑戦＆証言資料繰越、Day 4の東京湾誤答時の攻撃遅延＆嫌味、Day 6の岸部局長による反論誘導をA4・1枚のチャート図に凝縮
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/pdfs/gm-complete-progression-guide.pdf")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  GM進行資料一括PDF（図＋全7日）
                </a>
                <a
                  href={scenarioAssetUrl("releases/pdfs/gm-branching-flowchart.pdf")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  📄 分岐チャート図のみPDF（A4・1枚）
                </a>
                <button
                  type="button"
                  onClick={() => setIsFlowchartModalOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              <GmOnePageFlowchart
                projectTitle={project.title}
                selectedDay={currentDay}
                onSelectDay={(d) => setCurrentDay(d)}
              />
            </div>
          </div>
        </div>
      )}

      {/* オープニング事前案内：小笠原諸島の地理紹介動画モーダル（ゲーム外ガイド） */}
      {isGeoIntroVideoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsGeoIntroVideoOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-950 border border-sky-700 text-sky-300">
                  <Navigation className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    オープニング地理紹介動画：小笠原諸島の位置と距離
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    本編開始前のゲーム外ガイドとして、東京湾から南へ約1,000km（船で24時間）・父島を含む群島であることを紹介する映像です。
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/videos/ogasawara_geography_intro.mp4")}
                  download="ogasawara_geography_intro.mp4"
                  className="flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  MP4保存
                </a>
                <button
                  type="button"
                  onClick={() => setIsGeoIntroVideoOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto">
              <video
                controls
                autoPlay
                preload="auto"
                aria-label="オープニング地理紹介動画：小笠原諸島の位置と距離"
                src={scenarioAssetUrl("releases/videos/ogasawara_geography_intro.mp4")}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Day 3 開始前ガイド：鳥島沖 洋上ソノブイ索敵作戦 説明動画モーダル */}
      {isDay3BriefingVideoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsDay3BriefingVideoOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-950 border border-cyan-700 text-cyan-300">
                  <Radar className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    【Day 3】鳥島沖 洋上ソノブイ索敵作戦 説明動画
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    巡視船「あきつしま」での洋上給油・アクティブソナーの反響とノイズ妨害・ソノブイ3基を1基ずつ順番に投下する手順を解説する映像です。
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/videos/day3_sonobuoy_briefing.mp4")}
                  download="day3_sonobuoy_briefing.mp4"
                  className="flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  MP4保存
                </a>
                <button
                  type="button"
                  onClick={() => setIsDay3BriefingVideoOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto">
              <video
                controls
                autoPlay
                preload="auto"
                aria-label="【Day 3】鳥島沖 洋上ソノブイ索敵作戦 説明動画"
                src={scenarioAssetUrl("releases/videos/day3_sonobuoy_briefing.mp4")}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Day 6 クジラ音響解読アプリ 使い方説明スライドモーダル（全3枚・大型画面投影用） */}
      {isDay6GuideSlidesOpen && (() => {
        const day6GuideSlides = [
          {
            num: 1,
            label: "1 / 3：音を選んでシミュレーション",
            path: "releases/images/monitor-png/day6_sonar_guide_slide_1.png",
            downloadName: "day6_sonar_guide_slide_1.png",
          },
          {
            num: 2,
            label: "2 / 3：成功・失敗と日本語あてはめ",
            path: "releases/images/monitor-png/day6_sonar_guide_slide_2.png",
            downloadName: "day6_sonar_guide_slide_2.png",
          },
          {
            num: 3,
            label: "3 / 3：狂気の深淵（時間延長）",
            path: "releases/images/monitor-png/day6_sonar_guide_slide_3.png",
            downloadName: "day6_sonar_guide_slide_3.png",
          },
        ] as const;
        const activeSlide = day6GuideSlides[day6GuideSlideIndex];

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setIsDay6GuideSlidesOpen(false)}
          >
            <div
              className="relative max-w-6xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl overflow-hidden flex flex-col max-h-[95vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-950 border border-emerald-700 text-emerald-300">
                    <Monitor className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">
                      【Day 6】クジラ音響解読アプリ 使い方スライド（全3枚・会場画面投影用）
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      QRコード・パスワード案内直後に、参加者の理解を確かめながら1枚ずつ進めて説明できます（キーボードの ← / → キーでも切替可能）。
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={scenarioAssetUrl("releases/pdfs/day6-sonar-app-guide-slides.pdf")}
                    download="day6-sonar-app-guide-slides.pdf"
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    3枚一括PDF保存
                  </a>
                  <a
                    href={scenarioAssetUrl(activeSlide.path)}
                    download={activeSlide.downloadName}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 py-1.5 text-xs font-bold text-slate-200 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    スライド{activeSlide.num} PNG保存
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsDay6GuideSlidesOpen(false)}
                    className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                  >
                    <X className="h-4 w-4" /> 閉じる
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {day6GuideSlides.map((slide, idx) => (
                    <button
                      key={slide.num}
                      type="button"
                      onClick={() => setDay6GuideSlideIndex(idx as 0 | 1 | 2)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition border ${
                        day6GuideSlideIndex === idx
                          ? "bg-emerald-600 text-white border-emerald-400 shadow"
                          : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      {slide.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={day6GuideSlideIndex === 0}
                    onClick={() => setDay6GuideSlideIndex((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev))}
                    className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-bold text-white border border-slate-700 transition"
                  >
                    <ChevronLeft className="h-4 w-4" /> 前へ
                  </button>
                  <span className="text-xs font-mono font-bold text-emerald-300 px-1">
                    {activeSlide.num} / 3
                  </span>
                  <button
                    type="button"
                    disabled={day6GuideSlideIndex === 2}
                    onClick={() => setDay6GuideSlideIndex((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev))}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-bold text-white transition"
                  >
                    次へ <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex-1 overflow-y-auto flex items-center justify-center">
                <img
                  src={scenarioAssetUrl(activeSlide.path)}
                  alt={`【Day 6】クジラ音響解読アプリ 使い方スライド ${activeSlide.label}`}
                  className="w-full max-h-[72vh] object-contain rounded-xl border border-slate-800 bg-slate-900 shadow-lg"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Day 7 クライマックス演出：駿河湾口 深海ソナー監視動画モーダル */}
      {isDay7SonarVideoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsDay7SonarVideoOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-950 border border-teal-700 text-teal-300">
                  <Radar className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    【Day 7】駿河湾口 統合ソナー監視映像（クジラ群集結・深海潜航）
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    海上自衛隊が湾内で待機するなか、駿河湾口の巨大群体へクジラ群が続々と集結・潜水し、目標反応が消失するまでの監視映像です。
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/videos/day7_suruga_sonar_convergence.mp4")}
                  download="day7_suruga_sonar_convergence.mp4"
                  className="flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  MP4保存
                </a>
                <button
                  type="button"
                  onClick={() => setIsDay7SonarVideoOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto">
              <video
                controls
                autoPlay
                preload="auto"
                aria-label="【Day 7】駿河湾口 統合ソナー監視映像（クジラ群集結・深海潜航）"
                src={scenarioAssetUrl("releases/videos/day7_suruga_sonar_convergence.mp4")}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Day 7 海上自衛隊受信音声：クジラからの未知の言語 波形動画モーダル（文字なし・5回繰り返し） */}
      {isDay7WhaleVoiceVideoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsDay7WhaleVoiceVideoOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-950 border border-blue-700 text-blue-300">
                  <Radar className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    【Day 7】海上自衛隊 受信クジラ音声 波形映像（文字なし・5回繰り返し）
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    海上自衛隊の潜水艦が現場海域で受信したクジラの繰り返しクリック音（4語連続・5回反復）を、文字情報なしのシンプルな波形モニターで再生する映像です。
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/videos/day7_whale_message_waveform.mp4")}
                  download="day7_whale_message_waveform.mp4"
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  MP4保存
                </a>
                <button
                  type="button"
                  onClick={() => setIsDay7WhaleVoiceVideoOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto">
              <video
                controls
                autoPlay
                preload="auto"
                aria-label="【Day 7】海上自衛隊 受信クジラ音声 波形映像"
                src={scenarioAssetUrl("releases/videos/day7_whale_message_waveform.mp4")}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* SNS告知・募集用ティザー動画モーダル（LARP版 ／ トーク・アトラクション版 切替・個別保存対応） */}
      {isSnsTeaserVideoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsSnsTeaserVideoOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-950 border border-indigo-700 text-indigo-300">
                  <Play className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {snsTeaserVariant === "larp"
                      ? "SNS告知用ティザー動画：『燃える海を渡る声』（体験型クトゥルフ × 海難救助LARP）"
                      : "SNS告知用ティザー動画：『燃える海を渡る声』（体験型クトゥルフ × 海難救助トーク・アトラクション）"}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    末尾クレジットの異なる2バージョンを切替プレビュー・個別にMP4保存できます（効果音・環境音付き）。
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={scenarioAssetUrl("releases/videos/burning_sea_sns_teaser.mp4")}
                  download="burning_sea_sns_teaser.mp4"
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  LARP版をMP4保存
                </a>
                <a
                  href={scenarioAssetUrl("releases/videos/burning_sea_sns_teaser_talk_attraction.mp4")}
                  download="burning_sea_sns_teaser_talk_attraction.mp4"
                  className="flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-bold text-white shadow transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  トーク・アトラクション版をMP4保存
                </a>
                <button
                  type="button"
                  onClick={() => setIsSnsTeaserVideoOpen(false)}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition border border-slate-700"
                >
                  <X className="h-4 w-4" /> 閉じる
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">プレビュー切替：</span>
              <button
                type="button"
                onClick={() => setSnsTeaserVariant("larp")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition border ${
                  snsTeaserVariant === "larp"
                    ? "bg-indigo-600 border-indigo-400 text-white shadow"
                    : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"
                }`}
              >
                ① 海難救助LARP 版
              </button>
              <button
                type="button"
                onClick={() => setSnsTeaserVariant("talk_attraction")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition border ${
                  snsTeaserVariant === "talk_attraction"
                    ? "bg-violet-600 border-violet-400 text-white shadow"
                    : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"
                }`}
              >
                ② 海難救助トーク・アトラクション 版
              </button>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto">
              <video
                key={snsTeaserVariant}
                controls
                autoPlay
                preload="auto"
                aria-label="SNS告知用ティザー動画：『燃える海を渡る声』"
                src={scenarioAssetUrl(
                  snsTeaserVariant === "larp"
                    ? "releases/videos/burning_sea_sns_teaser.mp4"
                    : "releases/videos/burning_sea_sns_teaser_talk_attraction.mp4"
                )}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
