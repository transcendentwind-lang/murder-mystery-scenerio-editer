"use client";

import { scenarioAssetUrl } from "@/scenarios/catalog";
import { sonarWords } from "./sonarWords";
import {
  DEFAULT_BEHAVIOR_RULES,
  JAPANESE_MEANING_CANDIDATES,
  LOCKED_INITIAL_MEANINGS,
} from "@/components/WhaleSonarMobileApp";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  MMProject,
  Character,
  EvidenceItem,
  IncidentStep,
  DocumentThemeId,
  DocumentAccentColor,
  DocumentPaperStyle,
  DocumentBorderStyle,
  DocumentDesignOverride,
  VisualBoardItem,
  GmProgressionNote,
  EvidenceVisibility,
  SpecialCharacterCard,
} from "@/types/schema";
import {
  initialVisualBoards,
  initialProject,
  DAILY_COMMANDER_BRIEFINGS,
  SPECIAL_CHARACTER_CARDS,
  NAGATSU_PHASE_CARDS,
  getCharactersForPlayerCount,
} from "@/utils/initialProjectData";
import { buildAllMaterialsSvgZipEntries } from "./svgExporter";
import { triggerZipDownload } from "@/utils/zipBuilder";
import { GM_DAY_FLOWCHARTS } from "@/utils/gmFlowchartData";
import { GmOnePageFlowchart } from "@/components/GmOnePageFlowchart";
import {
  printCharacterHandoutsB5,
  printWhaleSonarGuideA4,
  CHARACTER_NAME_RUBIES,
  CHARACTER_COMPACT_RUBIES,
  cleanCharacterName,
} from "@/utils/scriptGenerator";
import {
  Sparkles,
  Printer,
  Save,
  Check,
  Users,
  FileText,
  Map as MapIcon,
  Radio,
  Plus,
  Trash2,
  Eye,
  Edit3,
  Palette,
  Stamp,
  Building2,
  Anchor,
  Hash,
  Type,
  Layers,
  ShieldAlert,
  Lock,
  Unlock,
  Upload,
  Compass,
  Crosshair,
  Activity,
  Grid,
  Clock,
  CheckSquare,
  Volume2,
  BookOpen,
  RotateCcw,
  RotateCw,
  ExternalLink,
  Maximize2,
  IdCard,
  Scissors,
  Download,
} from "lucide-react";

interface DocumentDesignStudioProps {
  project: MMProject;
  onUpdateProject: (updater: MMProject | ((prev: MMProject) => MMProject)) => boolean;
  saveError?: boolean;
  onSendAiPrompt?: (prompt: string) => void;
}

type StudioCategory = "handouts" | "evidences" | "visuals" | "gm_guides" | "gm_prep";

/**
 * 首下げネームタグ用キャラクターデータ（7名分 ＋ GM用 = 計8枠）
 * 市販の吊り下げ名札ケース（名刺サイズ〜A7サイズ）に適合する中紙サイズ（約93mm × 64mm）
 * ホルダーの縁で端が隠れても文字が欠けないよう中央に配置
 */
interface NametagItem {
  id: string;
  pcCode: string;
  name: string;
  ruby: string;
  profession: string;
  location: string;
  locationBadge: string;
  accentColor: string;
  borderHex: string;
  badgeBg: string;
}

const NAMETAG_ITEMS: NametagItem[] = [
  {
    id: "tag-pc-1",
    pcCode: "PC-1",
    name: "朝　潮",
    ruby: "あ さ し お",
    profession: "海上保安庁東京本部\n危機管理官",
    location: "海上保安庁東京本部",
    locationBadge: "東京本部",
    accentColor: "#1e3a8a",
    borderHex: "#1e3a8a",
    badgeBg: "bg-blue-900 text-white",
  },
  {
    id: "tag-pc-2",
    pcCode: "PC-2",
    name: "貝　浜",
    ruby: "か い は ま",
    profession: "情報通信・音響分析官\n（防衛省リエゾン）",
    location: "海上保安庁東京本部",
    locationBadge: "東京本部",
    accentColor: "#334155",
    borderHex: "#334155",
    badgeBg: "bg-slate-800 text-white",
  },
  {
    id: "tag-pc-3",
    pcCode: "PC-3",
    name: "坂　凪",
    ruby: "さ か な ぎ",
    profession: "海上保安庁小笠原支部\n巡視船船長",
    location: "小笠原・現地救難隊",
    locationBadge: "小笠原現地",
    accentColor: "#0f766e",
    borderHex: "#0f766e",
    badgeBg: "bg-teal-800 text-white",
  },
  {
    id: "tag-pc-4",
    pcCode: "PC-4",
    name: "太刀魚",
    ruby: "た ち う お",
    profession: "気象庁 小笠原観測所\n観測員",
    location: "小笠原・現地救難隊",
    locationBadge: "小笠原現地",
    accentColor: "#0284c7",
    borderHex: "#0284c7",
    badgeBg: "bg-sky-800 text-white",
  },
  {
    id: "tag-pc-5",
    pcCode: "PC-5",
    name: "浪　寄",
    ruby: "な み よ り",
    profession: "海洋科学大学 小笠原研究所\n准教授",
    location: "小笠原・現地救難隊",
    locationBadge: "小笠原現地",
    accentColor: "#4338ca",
    borderHex: "#4338ca",
    badgeBg: "bg-indigo-800 text-white",
  },
  {
    id: "tag-pc-6",
    pcCode: "PC-6",
    name: "初　瀬",
    ruby: "は つ せ",
    profession: "小笠原役場\n救護担当",
    location: "小笠原・現地救難隊",
    locationBadge: "小笠原現地",
    accentColor: "#b45309",
    borderHex: "#b45309",
    badgeBg: "bg-amber-800 text-white",
  },
  {
    id: "tag-pc-7",
    pcCode: "PC-7",
    name: "長　津",
    ruby: "な が つ",
    profession: "海上保安庁東京本部\n総合オペレーター",
    location: "海上保安庁東京本部",
    locationBadge: "東京本部",
    accentColor: "#be123c",
    borderHex: "#be123c",
    badgeBg: "bg-rose-800 text-white",
  },
  {
    id: "tag-gm",
    pcCode: "GM",
    name: "舟　越",
    ruby: "ふ な こ し",
    profession: "気象庁 地震火山部\n連絡官（気象庁リエゾン）",
    location: "海上保安庁東京本部",
    locationBadge: "気象庁リエゾン",
    accentColor: "#0f172a",
    borderHex: "#0f172a",
    badgeBg: "bg-slate-950 text-white",
  },
];

/**
 * 全体掲示用・Day別目的シート（A4横置き・超特大文字・全10枚）
 * 会場のホワイトボードや中央テーブルなど全員から見える位置に掲示し、
 * そのフェーズで「誰が」「何を決定・回答すべきか」を一目で共有するためのシート
 */
interface GmGoalBoardItem {
  id: string;
  sheetNumber: number;
  phaseBadge: string;
  sidebarTitle: string;
  timingNote: string;
  line1: string;
  line2?: string;
}

const GM_GOAL_BOARDS: GmGoalBoardItem[] = [
  {
    id: "goal-day1",
    sheetNumber: 1,
    phaseBadge: "DAY 1",
    sidebarTitle: "Day 1：遭難船の位置を特定（坂凪）",
    timingNote: "Day 1 開始時（自己紹介後・漂流海図展開時）に掲示",
    line1: "遭難船の位置を特定（坂凪）",
  },
  {
    id: "goal-day2",
    sheetNumber: 2,
    phaseBadge: "DAY 2",
    sidebarTitle: "Day 2：［A］により［B］が起きている可能性（朝潮）",
    timingNote: "Day 2 開始時（西之島沖噴火・優先調査開始時）に掲示",
    line1: "［A］により［B］が\n起きている可能性（朝潮）",
  },
  {
    id: "goal-day3",
    sheetNumber: 3,
    phaseBadge: "DAY 3",
    sidebarTitle: "Day 3：巨大生物の位置を特定（坂凪）",
    timingNote: "Day 3 開始時（鳥島沖ソノブイ3基投下作戦時）に掲示",
    line1: "巨大生物の位置を特定（坂凪）",
  },
  {
    id: "goal-day3-1",
    sheetNumber: 4,
    phaseBadge: "DAY 3 - 1",
    sidebarTitle: "Day 3-1：生物の正体は？（浪寄）／ 防衛／海上警備（貝浜）",
    timingNote: "Day 3 途中①（ソノブイ捕捉・航空写真撮影直後）に掲示",
    line1: "生物の正体は？（浪寄）",
    line2: "防衛／海上警備（貝浜）",
  },
  {
    id: "goal-day3-2",
    sheetNumber: 5,
    phaseBadge: "DAY 3 - 2",
    sidebarTitle: "Day 3-2：名称決定：ワタツミ／クスルフ ／ 防衛／海上警備（朝潮）",
    timingNote: "Day 3 途中②（呼称決定＆指揮官の最終決断時）に掲示",
    line1: "名称決定：ワタツミ／クスルフ",
    line2: "防衛／海上警備（朝潮）",
  },
  {
    id: "goal-day4",
    sheetNumber: 6,
    phaseBadge: "DAY 4",
    sidebarTitle: "Day 4：どこへ向かうか（誰でも）／ どんな危機か（朝潮）",
    timingNote: "Day 4 開始時（明神礁噴火・即応総力体制移行時）に掲示",
    line1: "どこへ向かうか（誰でも）",
    line2: "どんな危機か（朝潮）",
  },
  {
    id: "goal-day5",
    sheetNumber: 7,
    phaseBadge: "DAY 5",
    sidebarTitle: "Day 5：どうして復活する？（浪寄）／ ［A］と［B］を調査し、［C］を集める作戦が有効ではないか（誰でも）",
    timingNote: "Day 5 開始時（魚雷攻撃失敗・防衛省からの緊急照会時）に掲示",
    line1: "どうして復活する？（浪寄）",
    line2: "［A］と［B］を調査し、\n［C］を集める作戦が\n有効ではないか（誰でも）",
  },
  {
    id: "goal-day5-1",
    sheetNumber: 8,
    phaseBadge: "DAY 5 - 1",
    sidebarTitle: "Day 5-1：小笠原チーム：海野教授の研究を探す ／ 東京側チーム：吉備津本人を探す",
    timingNote: "Day 5 途中①（東京広域捜索マップ＆父島現地調査マップ展開時）に掲示",
    line1: "小笠原チーム：海野教授の研究を探す",
    line2: "東京側チーム：吉備津本人を探す",
  },
  {
    id: "goal-day6",
    sheetNumber: 9,
    phaseBadge: "DAY 6",
    sidebarTitle: "Day 6：分析 ／ ［A］を分析し、［B］に届く新しい言葉を作ろう",
    timingNote: "Day 6 開始時（音響データ全開示・アプリ解析時）に掲示",
    line1: "分析",
    line2: "［A］を分析し、\n［B］に届く新しい言葉を作ろう",
  },
  {
    id: "goal-day7",
    sheetNumber: 10,
    phaseBadge: "DAY 7",
    sidebarTitle: "Day 7：自衛隊の功績／合同対策本部の功績",
    timingNote: "Day 7 フェーズ3（防衛省 運用企画局長・岸部からの直通電話・個別資料［Day 7 配布］配布時）に掲示",
    line1: "自衛隊の功績／合同対策本部の功績",
  },
];

/**
 * 目的シートの1行テキストを装飾描画するヘルパー
 * ・［A］［B］を穴埋めボックスとして強調
 * ・（坂凪）（朝潮）（浪寄）（貝浜）（誰でも）を担当者として視認性高く強調し、途中で改行しないよう固定
 */
const renderGoalBoardFormattedLine = (line: string): React.ReactNode => {
  const parts = line.split(/(［[A-ZＡ-Ｚ]］|（[^）]+）)/g);
  return parts.map((part, idx) => {
    if (/^［[A-ZＡ-Ｚ]］$/.test(part)) {
      const letter = part.slice(1, -1);
      return (
        <span
          key={idx}
          className="inline-flex items-center justify-center rounded-xl border-[4px] border-slate-900 bg-amber-100 px-3.5 py-0.5 mx-1.5 text-slate-950 font-black shadow-sm whitespace-nowrap"
        >
          ［{letter}］
        </span>
      );
    }
    if (part.startsWith("（") && part.endsWith("）")) {
      return (
        <span
          key={idx}
          className="inline-block whitespace-nowrap ml-2 text-indigo-900 font-black"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

/**
 * 目的シートの改行（\n）対応レンダラー
 */
const renderGoalBoardLine = (line: string): React.ReactNode => {
  const sublines = line.split("\n");
  if (sublines.length === 1) {
    return renderGoalBoardFormattedLine(sublines[0]);
  }
  return (
    <span className="inline-flex flex-col items-center justify-center space-y-2">
      {sublines.map((sub, sidx) => (
        <span key={sidx} className="block leading-tight">
          {renderGoalBoardFormattedLine(sub)}
        </span>
      ))}
    </span>
  );
};

/**
 * 全目的シート共通の統一フォントサイズクラス
 */
const getGoalBoardLineFontSizeClass = (): string => {
  return "text-2xl sm:text-3xl md:text-[38px] lg:text-[42px]";
};

/**
 * 海図用コイントークン（コイン実寸 直径2.49cm ＝ 24.9mm ／ 切り抜き円 直径2.6cm ＝ 26mm・文字大きめ設計）
 * ・ソノブイ × 3
 * ・遭難船 × 1
 * ・巡視船 × 1
 * ・暗礁 × 2
 * ・火山噴火／海底噴火 × 6
 * ・火山性微動 × 6
 * （計19個 ＋ 切り損じ・紛失時用の予備トークン8個）
 */
type CoinTokenKind =
  | "sonobuoy"
  | "distressed_ship"
  | "patrol_ship"
  | "reef"
  | "eruption"
  | "tremor";

interface CoinTokenItem {
  id: string;
  kind: CoinTokenKind;
  topSubLabel: string;
  mainLine1: string;
  mainLine2?: string;
  bottomBadge?: string;
  rimHex: string;
  bgHex: string;
  textHex: string;
  subTextHex: string;
}

interface CoinTokenSection {
  id: string;
  sectionTitle: string;
  usageNote: string;
  tokens: CoinTokenItem[];
}

const GM_COIN_TOKEN_SECTIONS: CoinTokenSection[] = [
  {
    id: "sec-day3-sonobuoy",
    sectionTitle: "① Day 3：鳥島沖 洋上ソノブイ索敵作戦用トークン（計3個）",
    usageNote: "Day 3の36セクター索敵海図（A-1〜F-6）の投下ポイントに配置します",
    tokens: [
      {
        id: "tok-sono-1",
        kind: "sonobuoy",
        topSubLabel: "SONAR #1",
        mainLine1: "ソノブイ",
        bottomBadge: "1基目",
        rimHex: "#0284c7",
        bgHex: "#f0f9ff",
        textHex: "#0c4a6e",
        subTextHex: "#0369a1",
      },
      {
        id: "tok-sono-2",
        kind: "sonobuoy",
        topSubLabel: "SONAR #2",
        mainLine1: "ソノブイ",
        bottomBadge: "2基目",
        rimHex: "#0284c7",
        bgHex: "#f0f9ff",
        textHex: "#0c4a6e",
        subTextHex: "#0369a1",
      },
      {
        id: "tok-sono-3",
        kind: "sonobuoy",
        topSubLabel: "SONAR #3",
        mainLine1: "ソノブイ",
        bottomBadge: "3基目",
        rimHex: "#0284c7",
        bgHex: "#f0f9ff",
        textHex: "#0c4a6e",
        subTextHex: "#0369a1",
      },
    ],
  },
  {
    id: "sec-day1-rescue",
    sectionTitle: "② Day 1：小笠原南西沖 漂流救難作戦用トークン（計4個：遭難船1・巡視船1・暗礁2）",
    usageNote: "Day 1の航海用海図（白地図）上で、遭難船の漂流予測位置・巡視船の派遣先・暗礁位置の共有に使用します",
    tokens: [
      {
        id: "tok-distressed-1",
        kind: "distressed_ship",
        topSubLabel: "SOS VESSEL",
        mainLine1: "遭難船",
        bottomBadge: "救助対象",
        rimHex: "#ea580c",
        bgHex: "#fff7ed",
        textHex: "#7c2d12",
        subTextHex: "#c2410c",
      },
      {
        id: "tok-patrol-1",
        kind: "patrol_ship",
        topSubLabel: "JCG PATROL",
        mainLine1: "巡視船",
        bottomBadge: "海保船艇",
        rimHex: "#1d4ed8",
        bgHex: "#eff6ff",
        textHex: "#1e3a8a",
        subTextHex: "#1d4ed8",
      },
      {
        id: "tok-reef-1",
        kind: "reef",
        topSubLabel: "HAZARD #1",
        mainLine1: "暗　礁",
        bottomBadge: "座礁危険",
        rimHex: "#5b21b6",
        bgHex: "#f5f3ff",
        textHex: "#3b0764",
        subTextHex: "#6d28d9",
      },
      {
        id: "tok-reef-2",
        kind: "reef",
        topSubLabel: "HAZARD #2",
        mainLine1: "暗　礁",
        bottomBadge: "座礁危険",
        rimHex: "#5b21b6",
        bgHex: "#f5f3ff",
        textHex: "#3b0764",
        subTextHex: "#6d28d9",
      },
    ],
  },
  {
    id: "sec-eruption",
    sectionTitle: "③ Day 2〜Day 7：広域監視海図「火山噴火／海底噴火」トークン（計6個）",
    usageNote: "Day 2以降の開始時ブリーフィングで、舟越（GM）が地図を示しながら西之島沖・鳥島沖・明神礁・御蔵島沖などの噴火位置へ順次配置します",
    tokens: Array.from({ length: 6 }, (_, i) => ({
      id: `tok-eruption-${i + 1}`,
      kind: "eruption" as const,
      topSubLabel: `ERUPTION #${i + 1}`,
      mainLine1: "火山噴火",
      mainLine2: "海底噴火",
      rimHex: "#dc2626",
      bgHex: "#fef2f2",
      textHex: "#7f1d1d",
      subTextHex: "#b91c1c",
    })),
  },
  {
    id: "sec-tremor",
    sectionTitle: "④ Day 2〜Day 7：広域監視海図「火山性微動」トークン（計6個）",
    usageNote: "八丈島・青ヶ島・伊豆大島・富士山地下深部など、火山性微動が観測された位置へ配置します",
    tokens: Array.from({ length: 6 }, (_, i) => ({
      id: `tok-tremor-${i + 1}`,
      kind: "tremor" as const,
      topSubLabel: `TREMOR #${i + 1}`,
      mainLine1: "火山性",
      mainLine2: "微　動",
      rimHex: "#d97706",
      bgHex: "#fffbeb",
      textHex: "#78350f",
      subTextHex: "#b45309",
    })),
  },
  {
    id: "sec-spares",
    sectionTitle: "⑤ 予備トークン（切り損じ・紛失時用 ／ 計8個）",
    usageNote: "工作時の切り損じや紛失時のスペアとしてご使用ください",
    tokens: [
      {
        id: "tok-spare-sono",
        kind: "sonobuoy",
        topSubLabel: "SONAR SP",
        mainLine1: "ソノブイ",
        bottomBadge: "予　備",
        rimHex: "#0284c7",
        bgHex: "#f0f9ff",
        textHex: "#0c4a6e",
        subTextHex: "#0369a1",
      },
      {
        id: "tok-spare-distressed",
        kind: "distressed_ship",
        topSubLabel: "SOS VESSEL",
        mainLine1: "遭難船",
        bottomBadge: "予　備",
        rimHex: "#ea580c",
        bgHex: "#fff7ed",
        textHex: "#7c2d12",
        subTextHex: "#c2410c",
      },
      {
        id: "tok-spare-patrol",
        kind: "patrol_ship",
        topSubLabel: "JCG PATROL",
        mainLine1: "巡視船",
        bottomBadge: "予　備",
        rimHex: "#1d4ed8",
        bgHex: "#eff6ff",
        textHex: "#1e3a8a",
        subTextHex: "#1d4ed8",
      },
      {
        id: "tok-spare-reef",
        kind: "reef",
        topSubLabel: "HAZARD SP",
        mainLine1: "暗　礁",
        bottomBadge: "予　備",
        rimHex: "#5b21b6",
        bgHex: "#f5f3ff",
        textHex: "#3b0764",
        subTextHex: "#6d28d9",
      },
      {
        id: "tok-spare-erupt-1",
        kind: "eruption",
        topSubLabel: "ERUPTION SP",
        mainLine1: "火山噴火",
        mainLine2: "海底噴火",
        rimHex: "#dc2626",
        bgHex: "#fef2f2",
        textHex: "#7f1d1d",
        subTextHex: "#b91c1c",
      },
      {
        id: "tok-spare-erupt-2",
        kind: "eruption",
        topSubLabel: "ERUPTION SP",
        mainLine1: "火山噴火",
        mainLine2: "海底噴火",
        rimHex: "#dc2626",
        bgHex: "#fef2f2",
        textHex: "#7f1d1d",
        subTextHex: "#b91c1c",
      },
      {
        id: "tok-spare-tremor-1",
        kind: "tremor",
        topSubLabel: "TREMOR SP",
        mainLine1: "火山性",
        mainLine2: "微　動",
        rimHex: "#d97706",
        bgHex: "#fffbeb",
        textHex: "#78350f",
        subTextHex: "#b45309",
      },
      {
        id: "tok-spare-tremor-2",
        kind: "tremor",
        topSubLabel: "TREMOR SP",
        mainLine1: "火山性",
        mainLine2: "微　動",
        rimHex: "#d97706",
        bgHex: "#fffbeb",
        textHex: "#78350f",
        subTextHex: "#b45309",
      },
    ],
  },
];

const getCoinTokenSvgString = (kind: CoinTokenKind, colorHex: string): string => {
  switch (kind) {
    case "sonobuoy":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${colorHex}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.5" fill="${colorHex}"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg>`;
    case "distressed_ship":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${colorHex}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20a2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1 2.4 2.4 0 0 1 2-1 2.4 2.4 0 0 1 2 1 2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1 2.4 2.4 0 0 1 2-1 2.4 2.4 0 0 1 2 1 2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1"/><path d="M4 16l2-7h12l2 7"/><path d="M12 4v5"/><path d="M9 6h6"/></svg>`;
    case "patrol_ship":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${colorHex}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="${colorHex}" fill-opacity="0.2"/></svg>`;
    case "reef":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${colorHex}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18L16 8l-4 6-3-4-6 10z" fill="${colorHex}" fill-opacity="0.18"/><path d="M12 3v3"/><path d="M8 5l1.5 2"/><path d="M16 5l-1.5 2"/></svg>`;
    case "eruption":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${colorHex}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L9 10h6l5 10H4z" fill="${colorHex}" fill-opacity="0.2"/><path d="M12 3v5"/><path d="M8 5l2.5 3"/><path d="M16 5l-2.5 3"/></svg>`;
    case "tremor":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${colorHex}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 12 6 12 9 4 12 20 15 9 18 15 20 12 22 12"/></svg>`;
  }
};

/**
 * オフライン（Wi-Fi不使用時）用 クジラクリック音カード ＆ 日本語カード
 * マジック：ザ・ギャザリング（MTG／スタンダードTCG）と完全同一サイズ：63mm × 88mm
 * A4用紙1枚につき 3列 × 3行 ＝ 9枚配置
 */
interface WhaleMtgCardItem {
  id: string;
  kind: "click_sound" | "japanese_meaning" | "abyss";
  codeLabel: string;
  mainText: string;
  subText?: string;
  mainRuby?: string;
  lockedBadge?: string;
}

const WHALE_CLICK_MTG_CARDS: WhaleMtgCardItem[] = (() => {
  const lockedOrder = ["word-subsea-volcano", "word-alert"];
  const locked = lockedOrder
    .map((id) => sonarWords.find((w) => w.id === id))
    .filter((w): w is (typeof sonarWords)[number] => Boolean(w));
  const unlocked = sonarWords.filter((w) => !LOCKED_INITIAL_MEANINGS[w.id]);
  const ordered = [...locked, ...unlocked];

  return ordered.map((w, idx) => {
    const numStr = String(idx + 1).padStart(2, "0");
    const rawOnomatopoeia =
      w.soundPattern.match(/（(.+?)）/)?.[1] || w.soundPattern;
    const onomatopoeia = rawOnomatopoeia.split("/")[0].trim();
    const lockedMeaning = LOCKED_INITIAL_MEANINGS[w.id];
    return {
      id: `mtg-click-${w.id}`,
      kind: "click_sound" as const,
      codeLabel: `音 #${numStr}`,
      mainText: onomatopoeia,
      lockedBadge: lockedMeaning ? `初期確定：${lockedMeaning}` : undefined,
    };
  });
})();

const formatWhaleJapaneseCardLabel = (label: string): string => {
  switch (label) {
    case "（子ども）餌をくれ":
      return "（子ども）\n餌をくれ";
    case "（子ども）自分の場所はここだ":
      return "（子ども）\n自分の場所はここだ";
    case "（大人）自分の場所はここだ":
      return "（大人）\n自分の場所はここだ";
    case "我ら・自分（クジラ）":
      return "我ら・自分\n（クジラ）";
    case "あなたたち・あなた":
      return "あなたたち\nあなた";
    case "挨拶／こんにちは":
      return "挨拶\nこんにちは";
    case "大きい・たくさんの餌":
      return "大きい\nたくさんの餌";
    default:
      return label;
  }
};

const WHALE_JAPANESE_MTG_CARDS: WhaleMtgCardItem[] = JAPANESE_MEANING_CANDIDATES.map(
  (cand, idx) => {
    const numStr = String(idx + 1).padStart(2, "0");
    return {
      id: `mtg-jp-${numStr}`,
      kind: "japanese_meaning" as const,
      codeLabel: `日本語 #${numStr}`,
      mainText: formatWhaleJapaneseCardLabel(cand.label),
      mainRuby: cand.label === "御蔵島" ? "みくらじま" : undefined,
      lockedBadge: cand.isLockedInitial
        ? cand.label === "海の下の火山"
          ? "初期確定：音 #01"
          : "初期確定：音 #02"
        : undefined,
    };
  }
);

/**
 * Day 7専用（last-mission 受信音4枚 ＋ 日本語4枚 ＝ 計8枚・別シート1頁）
 */
const WHALE_DAY7_CLICK_MTG_CARDS: WhaleMtgCardItem[] = [
  {
    id: "mtg-day7-click-a",
    kind: "click_sound",
    codeLabel: "Day 7 音声A",
    mainText: "ド・ドーッカッカッ",
    lockedBadge: "Day 7 専用",
  },
  {
    id: "mtg-day7-click-b",
    kind: "click_sound",
    codeLabel: "Day 7 音声B",
    mainText: "チ・トン・チ",
    lockedBadge: "Day 7 専用",
  },
  {
    id: "mtg-day7-click-c",
    kind: "click_sound",
    codeLabel: "Day 7 音声C",
    mainText: "ポ・ルル・トーン",
    lockedBadge: "Day 7 専用",
  },
  {
    id: "mtg-day7-click-d",
    kind: "click_sound",
    codeLabel: "Day 7 音声D",
    mainText: "タ・タン・ドーン",
    lockedBadge: "Day 7 専用",
  },
];

const WHALE_DAY7_JAPANESE_MTG_CARDS: WhaleMtgCardItem[] = [
  {
    id: "mtg-day7-jp-1",
    kind: "japanese_meaning",
    codeLabel: "Day 7 日本語①",
    mainText: "人間とクジラ",
    lockedBadge: "Day 7 専用",
  },
  {
    id: "mtg-day7-jp-2",
    kind: "japanese_meaning",
    codeLabel: "Day 7 日本語②",
    mainText: "約束",
    lockedBadge: "Day 7 専用",
  },
  {
    id: "mtg-day7-jp-3",
    kind: "japanese_meaning",
    codeLabel: "Day 7 日本語③",
    mainText: "ありがとう",
    lockedBadge: "Day 7 専用",
  },
  {
    id: "mtg-day7-jp-4",
    kind: "japanese_meaning",
    codeLabel: "Day 7 日本語④",
    mainText: "ごちそうさま\n完了した",
    lockedBadge: "Day 7 専用",
  },
];

const WHALE_DAY7_ALL_MTG_CARDS: WhaleMtgCardItem[] = [
  ...WHALE_DAY7_CLICK_MTG_CARDS,
  ...WHALE_DAY7_JAPANESE_MTG_CARDS,
];

/**
 * Day 6 アナログ実施用「狂気の深淵を覗く」専用カード（MTG横長サイズ 88mm×63mm・赤×黒デザイン）
 */
const WHALE_ABYSS_MTG_CARD: WhaleMtgCardItem = {
  id: "mtg-abyss-card",
  kind: "abyss",
  codeLabel: "ABYSS // 禁忌",
  mainText: "狂気の深淵を覗く",
  subText: "狂気の深淵を覗き込み、\nクジラの言語をより理解する",
  lockedBadge: "使用する際はGMへ宣言",
};

/**
 * GM用 クジラ言語アナログ判定早見表データ（アプリの DEFAULT_BEHAVIOR_RULES・sonarWords と自動同期）
 */
interface WhaleWordLookupItem {
  id: string;
  code: string;
  onomatopoeia: string;
  meaning: string;
  isLockedInitial: boolean;
}

const WHALE_WORD_ORDERED_LIST: WhaleWordLookupItem[] = (() => {
  const lockedOrder = ["word-subsea-volcano", "word-alert"];
  const locked = lockedOrder
    .map((id) => sonarWords.find((w) => w.id === id))
    .filter((w): w is (typeof sonarWords)[number] => Boolean(w));
  const unlocked = sonarWords.filter((w) => !LOCKED_INITIAL_MEANINGS[w.id]);
  const ordered = [...locked, ...unlocked];

  return ordered.map((w, idx) => {
    const rawOnomatopoeia =
      w.soundPattern.match(/（(.+?)）/)?.[1] || w.soundPattern;
    const onomatopoeia = rawOnomatopoeia.split("/")[0].trim();
    return {
      id: w.id,
      code: `#${String(idx + 1).padStart(2, "0")}`,
      onomatopoeia,
      meaning: w.meaning,
      isLockedInitial: Boolean(LOCKED_INITIAL_MEANINGS[w.id]),
    };
  });
})();

const WHALE_WORD_LOOKUP_MAP: Record<string, WhaleWordLookupItem> = Object.fromEntries(
  WHALE_WORD_ORDERED_LIST.map((item) => [item.id, item])
);

interface WhaleJudgeCategoryGroup {
  id: string;
  title: string;
  accentHex: string;
  bgHex: string;
  rows: {
    w1Code: string;
    w1Sound: string;
    w2Code: string;
    w2Sound: string;
    meaningPair: string;
    outcome: string;
    isSpecialEcho?: boolean;
  }[];
}

const WHALE_JUDGE_CATEGORY_GROUPS: WhaleJudgeCategoryGroup[] = (() => {
  const placeIds = new Set([
    "word-place-ogasawara",
    "word-place-hachijojima",
    "word-place-mikurajima",
  ]);
  const dirIds = new Set([
    "word-go-east",
    "word-go-west",
    "word-go-north",
    "word-go-northeast",
    "word-go-northwest",
  ]);
  const familyIds = new Set([
    "word-whale",
    "word-child-here",
    "word-calf",
  ]);

  const groups: WhaleJudgeCategoryGroup[] = [
    {
      id: "ritual",
      title: "① 挨拶・盟約（特別なコーダが返る：2組）",
      accentHex: "#6d28d9",
      bgHex: "#f5f3ff",
      rows: [],
    },
    {
      id: "action",
      title: "② 火山・敵・餌への行動（9組）",
      accentHex: "#b91c1c",
      bgHex: "#fef2f2",
      rows: [],
    },
    {
      id: "family",
      title: "③ 親クジラ・子クジラの行動（5組）",
      accentHex: "#0f766e",
      bgHex: "#f0fdfa",
      rows: [],
    },
    {
      id: "direction",
      title: "④ 方角への移動・索敵（10組）",
      accentHex: "#0369a1",
      bgHex: "#f0f9ff",
      rows: [],
    },
    {
      id: "place",
      title: "⑤ 特定の海域（島名）への移動・索敵・警戒（9組）",
      accentHex: "#b45309",
      bgHex: "#fffbeb",
      rows: [],
    },
  ];

  DEFAULT_BEHAVIOR_RULES.forEach((rule) => {
    const w1 = WHALE_WORD_LOOKUP_MAP[rule.sequence[0]];
    const w2 = WHALE_WORD_LOOKUP_MAP[rule.sequence[1]];
    if (!w1 || !w2) return;
    const row = {
      w1Code: w1.code,
      w1Sound: w1.onomatopoeia,
      w2Code: w2.code,
      w2Sound: w2.onomatopoeia,
      meaningPair: rule.name,
      outcome: rule.behaviorTitle,
      isSpecialEcho: rule.responseSoundType !== "yes_ack",
    };

    if (rule.category === "ritual") {
      groups[0].rows.push(row);
    } else if (placeIds.has(rule.sequence[0])) {
      groups[4].rows.push(row);
    } else if (dirIds.has(rule.sequence[0])) {
      groups[3].rows.push(row);
    } else if (familyIds.has(rule.sequence[0])) {
      groups[2].rows.push(row);
    } else {
      groups[1].rows.push(row);
    }
  });

  return groups;
})();

const ABYSS_EYE_WATERMARK_SVG = `<svg viewBox="0 0 220 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="abyssIrisGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ff1e3c" stop-opacity="0.95" />
      <stop offset="55%" stop-color="#991b1b" stop-opacity="0.7" />
      <stop offset="100%" stop-color="#1a0305" stop-opacity="0.1" />
    </radialGradient>
  </defs>
  <path d="M12 60 C55 12, 165 12, 208 60 C165 108, 55 108, 12 60 Z" stroke="#dc2626" stroke-width="2.2" stroke-opacity="0.55" fill="#1b0306" fill-opacity="0.45" />
  <path d="M28 60 C66 22, 154 22, 192 60 C154 98, 66 98, 28 60 Z" stroke="#ef4444" stroke-width="1.2" stroke-opacity="0.4" stroke-dasharray="4 3" />
  <circle cx="110" cy="60" r="34" fill="url(#abyssIrisGrad)" stroke="#ef4444" stroke-width="1.5" stroke-opacity="0.65" />
  <circle cx="110" cy="60" r="24" stroke="#fca5a5" stroke-width="0.9" stroke-opacity="0.35" stroke-dasharray="2 3" />
  <ellipse cx="110" cy="60" rx="6.5" ry="26" fill="#050102" stroke="#ff2a46" stroke-width="1.2" stroke-opacity="0.8" />
  <path d="M4 34 Q42 46 22 60 Q42 74 4 86" stroke="#991b1b" stroke-width="1.4" stroke-opacity="0.5" fill="none" />
  <path d="M216 34 Q178 46 198 60 Q178 74 216 86" stroke="#991b1b" stroke-width="1.4" stroke-opacity="0.5" fill="none" />
</svg>`;

/**
 * 日本語の段落文章整形ヘルパー
 * カギカッコ（「や『）以外で始まる段落の先頭に全角スペース（　）を付与して字下げする
 */
const formatJapaneseParagraphs = (text: string): string => {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      // カギカッコや特殊記号で始まる段落は字下げしない
      if (
        trimmed.startsWith("「") ||
        trimmed.startsWith("『") ||
        trimmed.startsWith("（") ||
        trimmed.startsWith("【") ||
        trimmed.startsWith("・") ||
        trimmed.startsWith("-") ||
        trimmed.startsWith("―")
      ) {
        return trimmed;
      }
      // すでに全角スペースで始まっている場合はそのまま
      if (line.startsWith("　")) {
        return line;
      }
      return `　${trimmed}`;
    })
    .join("\n");
};

/**
 * 日本語の段落文章HTML整形ヘルパー（ルビ対応・改行br変換）
 */
const formatJapaneseParagraphsHtml = (text: string): string => {
  return formatJapaneseParagraphs(text).replace(/\n/g, "<br/>");
};

/**
 * 証拠カード表面タイトルの改行整形ヘルパー
 * ・明示的な frontTitleHtml があればそれを優先
 * ・「および」が含まれる場合は「および<br>」で改行
 */
const formatEvidenceFrontTitleHtml = (title: string, explicitHtml?: string): string => {
  if (explicitHtml) return explicitHtml;
  if (!title) return "";
  if (title.includes("および")) {
    return title.replace(/および/g, "および<br>");
  }
  return title;
};

/**
 * 証拠カードの所持PC・開示Dayに応じたカラーテーマを返すヘルパー
 * ・小笠原現地組4名（坂凪 pc-3、太刀魚 pc-4、浪寄 pc-5、初瀬 pc-6）：青（ブルー系）で統一
 * ・東京本部組3名（朝潮 pc-1、貝浜 pc-2、長津 pc-7）：緑（グリーン／エメラルド系）で統一
 */
const getEvidenceCardColorTheme = (ownerId: string, foundPhase: number) => {
  const tokyoGreenTheme = {
    badgeBg: "#047857",
    borderHex: "#065f46",
    headerHex: "#047857",
    dividerHex: "#34d399",
    frontBgHex: "#f0fdf4",
    dayBg: "#ecfdf5",
    dayBorder: "#6ee7b7",
    dayText: "#065f46",
  };

  const ogasawaraBlueTheme = {
    badgeBg: "#1d4ed8",
    borderHex: "#1e40af",
    headerHex: "#1d4ed8",
    dividerHex: "#60a5fa",
    frontBgHex: "#eff6ff",
    dayBg: "#eff6ff",
    dayBorder: "#93c5fd",
    dayText: "#1e40af",
  };

  const isTokyo =
    ownerId === "pc-1" ||
    ownerId === "pc-2" ||
    ownerId === "pc-7" ||
    ownerId === "char-asashio" ||
    ownerId === "char-kaihama" ||
    ownerId === "char-nagatsu";

  return isTokyo ? tokyoGreenTheme : ogasawaraBlueTheme;
};

/**
 * カード裏面（詳細内容）のカラーハイライト描画ヘルパー
 * ・【重要内容】をクリムゾンレッド太字＋淡いローズ背景で強調
 * ・『発言・証言引用』をディープインディゴ色（内部の【】も維持）で強調
 */
const renderRubyAwareText = (segment: string, keyPrefix: string): React.ReactNode => {
  if (!segment.includes("<ruby>")) return segment;
  const parts = segment.split(/(<ruby>.*?<\/ruby>)/g);
  return parts.map((part, idx) => {
    const m = part.match(/^<ruby>(.*?)<rt>(.*?)<\/rt><\/ruby>$/);
    if (m) {
      return (
        <ruby key={`${keyPrefix}-r-${idx}`} className="whitespace-nowrap">
          {m[1]}
          <rt className="text-[7.5px] leading-none tracking-tight text-slate-600 font-semibold">
            {m[2]}
          </rt>
        </ruby>
      );
    }
    return <React.Fragment key={`${keyPrefix}-rt-${idx}`}>{part}</React.Fragment>;
  });
};

const renderBracketHighlights = (segment: string, keyPrefix: string): React.ReactNode => {
  const parts = segment.split(/(【[^】]+】)/g);
  return parts.map((part, i) => {
    if (part.startsWith("【") && part.endsWith("】")) {
      return (
        <span
          key={`${keyPrefix}-b-${i}`}
          className="font-extrabold rounded-[2px] px-0.5"
          style={{ color: "#b91c1c", backgroundColor: "#fff1f2" }}
        >
          {renderRubyAwareText(part, `${keyPrefix}-b-${i}`)}
        </span>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${i}`}>{renderRubyAwareText(part, `${keyPrefix}-t-${i}`)}</React.Fragment>;
  });
};

const renderColoredCardBody = (text: string): React.ReactNode => {
  if (!text) return null;
  const quoteParts = text.split(/(『[^』]+』)/g);
  return quoteParts.map((part, idx) => {
    if (part.startsWith("『") && part.endsWith("』")) {
      return (
        <span
          key={`q-${idx}`}
          className="font-semibold"
          style={{ color: "#1e3a8a" }}
        >
          {renderBracketHighlights(part, `q-${idx}`)}
        </span>
      );
    }
    return renderBracketHighlights(part, `p-${idx}`);
  });
};

/**
 * カード下部余白の初心者向け用語解説（「※〇〇とは：…」）をカラー整形して描画するヘルパー
 */
const renderColoredGlossaryNote = (note: string): React.ReactNode => {
  if (!note) return null;
  const lines = note.split("\n");
  return lines.map((line, idx) => {
    const colonIdx = line.indexOf("：");
    if (colonIdx !== -1) {
      const head = line.slice(0, colonIdx + 1);
      const body = line.slice(colonIdx + 1);
      return (
        <div key={idx} className={idx > 0 ? "mt-0.5" : ""}>
          <span className="font-extrabold" style={{ color: "#0369a1" }}>
            {head}
          </span>
          <span style={{ color: "#1e293b" }}>{body}</span>
        </div>
      );
    }
    return (
      <div key={idx} className={idx > 0 ? "mt-0.5" : ""} style={{ color: "#1e293b" }}>
        {line}
      </div>
    );
  });
};

// テーマ定義マスター
const THEME_PRESETS: Record<
  DocumentThemeId,
  {
    name: string;
    badge: string;
    description: string;
    defaultAccent: DocumentAccentColor;
    defaultPaper: DocumentPaperStyle;
    defaultBorder: DocumentBorderStyle;
    defaultFont: "serif" | "sans" | "mono";
    defaultStamp: string;
    defaultHeader: string;
  }
> = {
  classified_dossier: {
    name: "極秘人物ファイル・指令書",
    badge: "個人HO推奨",
    description: "濃紺ヘッダー帯・IDバッジを備えた個人配布用ブリーフィングシート",
    defaultAccent: "indigo",
    defaultPaper: "dossier_cream",
    defaultBorder: "double_official",
    defaultFont: "sans",
    defaultStamp: "極秘指令 / EYES ONLY",
    defaultHeader: "総合危機管理対策本部・人事記録局",
  },
  official_report: {
    name: "公文書・機密調査報告書",
    badge: "公的証拠推奨",
    description: "官公庁・調査機関の公式報告書スタイル。3連承認印枠・文書番号・斜め赤スタンプ付き",
    defaultAccent: "crimson",
    defaultPaper: "clean_white",
    defaultBorder: "double_official",
    defaultFont: "serif",
    defaultStamp: "取扱注意 / CONFIDENTIAL",
    defaultHeader: "特命調査委員会・公式記録文書",
  },
  ancient_scroll: {
    name: "古文書・伝承記録・手記",
    badge: "伝承・日誌推奨",
    description: "和紙・羊皮紙調の温かみある背景と古典飾り枠、朱印風落款を備えた歴史資料・手記スタイル",
    defaultAccent: "amber",
    defaultPaper: "warm_parchment",
    defaultBorder: "classic_ornament",
    defaultFont: "serif",
    defaultStamp: "門外不出・古記録",
    defaultHeader: "伝承文献編纂室・史料保管庫",
  },
  digital_telemetry: {
    name: "通信傍受ログ・科学観測データ",
    badge: "通信・解析推奨",
    description: "計測方眼グリッド・テクニカルコーナー枠・波形インジケーターを備えた科学・通信レポート",
    defaultAccent: "cyan",
    defaultPaper: "blueprint_grid",
    defaultBorder: "tech_corner",
    defaultFont: "mono",
    defaultStamp: "TELEMETRY VERIFIED",
    defaultHeader: "広域観測ネットワーク・信号解析班",
  },
  medical_forensic: {
    name: "鑑識・生体分析・救護カルテ",
    badge: "鑑定・医療推奨",
    description: "検体識別バー・クロスヘア標識・分析所見ボックスを備えた科学鑑定・医療記録シート",
    defaultAccent: "emerald",
    defaultPaper: "clean_white",
    defaultBorder: "minimal_line",
    defaultFont: "sans",
    defaultStamp: "検体分析済 / BIO-LAB",
    defaultHeader: "先端生体科学研究所・救護医療班",
  },
  field_expedition: {
    name: "現地調査隊・緊急フィールドノート",
    badge: "現場記録推奨",
    description: "ハザードストライプ帯と現場メモ枠を備えた、緊迫感ある現地調査・目撃記録スタイル",
    defaultAccent: "amber",
    defaultPaper: "dossier_cream",
    defaultBorder: "hazard_stripe",
    defaultFont: "sans",
    defaultStamp: "現場緊急報告 / FIELD LOG",
    defaultHeader: "現地前線指揮所・緊急救難隊",
  },
  modern_sleek: {
    name: "モダン・ミステリーシート",
    badge: "汎用・高視認性",
    description: "余白とタイポグラフィを活かした、どんな世界観でも読みやすい洗練された配布シート",
    defaultAccent: "slate",
    defaultPaper: "clean_white",
    defaultBorder: "minimal_line",
    defaultFont: "sans",
    defaultStamp: "INVESTIGATION FILE",
    defaultHeader: "SCENARIO ARCHIVE SYSTEM",
  },
  gm_tactical_binder: {
    name: "GM進行マスターバインダー",
    badge: "GM進行推奨",
    description: "時間配分・読み上げト書きボックス・2拠点対比・開示チェックリストを整理したGM専用進行表",
    defaultAccent: "indigo",
    defaultPaper: "clean_white",
    defaultBorder: "tech_corner",
    defaultFont: "sans",
    defaultStamp: "GM MASTER ONLY",
    defaultHeader: "GM用進行シート",
  },
  gm_script_book: {
    name: "GM朗読・演出台本スタイル",
    badge: "GM演出推奨",
    description: "情景描写の読み上げとBGM/演出キュー、PC個別誘導を見やすく配置した舞台台本風シート",
    defaultAccent: "crimson",
    defaultPaper: "dossier_cream",
    defaultBorder: "double_official",
    defaultFont: "serif",
    defaultStamp: "DIRECTOR SCRIPT",
    defaultHeader: "NARRATIVE DIRECTION & CUE SHEET",
  },
};

// アクセントカラー別のスタイルパレット（画面表示用・印刷両対応）
const ACCENT_STYLES: Record<
  DocumentAccentColor,
  {
    headerBg: string;
    headerText: string;
    borderMain: string;
    borderSub: string;
    badgeBg: string;
    badgeText: string;
    stampBorder: string;
    stampText: string;
    sectionTitleText: string;
    sectionTitleBg: string;
    highlightBoxBg: string;
    highlightBoxBorder: string;
    hexPrimary: string;
    hexLight: string;
  }
> = {
  indigo: {
    headerBg: "bg-indigo-950",
    headerText: "text-indigo-50",
    borderMain: "border-indigo-900",
    borderSub: "border-indigo-300",
    badgeBg: "bg-indigo-100",
    badgeText: "text-indigo-900",
    stampBorder: "border-red-700/80",
    stampText: "text-red-700/85",
    sectionTitleText: "text-indigo-950",
    sectionTitleBg: "bg-indigo-100/80",
    highlightBoxBg: "bg-indigo-50/70",
    highlightBoxBorder: "border-indigo-300",
    hexPrimary: "#1e1b4b",
    hexLight: "#eef2ff",
  },
  crimson: {
    headerBg: "bg-rose-950",
    headerText: "text-rose-50",
    borderMain: "border-rose-900",
    borderSub: "border-rose-300",
    badgeBg: "bg-rose-100",
    badgeText: "text-rose-900",
    stampBorder: "border-red-700",
    stampText: "text-red-700",
    sectionTitleText: "text-rose-950",
    sectionTitleBg: "bg-rose-100/80",
    highlightBoxBg: "bg-rose-50/70",
    highlightBoxBorder: "border-rose-300",
    hexPrimary: "#4c0519",
    hexLight: "#fff1f2",
  },
  emerald: {
    headerBg: "bg-emerald-950",
    headerText: "text-emerald-50",
    borderMain: "border-emerald-900",
    borderSub: "border-emerald-300",
    badgeBg: "bg-emerald-100",
    badgeText: "text-emerald-900",
    stampBorder: "border-emerald-800",
    stampText: "text-emerald-800",
    sectionTitleText: "text-emerald-950",
    sectionTitleBg: "bg-emerald-100/80",
    highlightBoxBg: "bg-emerald-50/70",
    highlightBoxBorder: "border-emerald-300",
    hexPrimary: "#022c22",
    hexLight: "#ecfdf5",
  },
  amber: {
    headerBg: "bg-amber-950",
    headerText: "text-amber-50",
    borderMain: "border-amber-900",
    borderSub: "border-amber-400/80",
    badgeBg: "bg-amber-100",
    badgeText: "text-amber-950",
    stampBorder: "border-red-800/85",
    stampText: "text-red-800/85",
    sectionTitleText: "text-amber-950",
    sectionTitleBg: "bg-amber-200/60",
    highlightBoxBg: "bg-amber-100/40",
    highlightBoxBorder: "border-amber-400/80",
    hexPrimary: "#451a03",
    hexLight: "#fffbeb",
  },
  cyan: {
    headerBg: "bg-cyan-950",
    headerText: "text-cyan-50",
    borderMain: "border-cyan-900",
    borderSub: "border-cyan-300",
    badgeBg: "bg-cyan-100",
    badgeText: "text-cyan-950",
    stampBorder: "border-cyan-800",
    stampText: "text-cyan-800",
    sectionTitleText: "text-cyan-950",
    sectionTitleBg: "bg-cyan-100/80",
    highlightBoxBg: "bg-cyan-50/70",
    highlightBoxBorder: "border-cyan-300",
    hexPrimary: "#083344",
    hexLight: "#ecfeff",
  },
  slate: {
    headerBg: "bg-slate-900",
    headerText: "text-slate-50",
    borderMain: "border-slate-800",
    borderSub: "border-slate-300",
    badgeBg: "bg-slate-200",
    badgeText: "text-slate-900",
    stampBorder: "border-red-700/80",
    stampText: "text-red-700/80",
    sectionTitleText: "text-slate-900",
    sectionTitleBg: "bg-slate-200/80",
    highlightBoxBg: "bg-slate-100/80",
    highlightBoxBorder: "border-slate-300",
    hexPrimary: "#0f172a",
    hexLight: "#f8fafc",
  },
};

// 用紙背景スタイル
const PAPER_STYLES: Record<DocumentPaperStyle, { name: string; className: string; bgCss: string }> = {
  clean_white: {
    name: "クリアホワイト（標準A4紙）",
    className: "bg-white text-slate-900",
    bgCss: "#ffffff",
  },
  dossier_cream: {
    name: "機密ファイル・クリーム紙",
    className: "bg-[#faf8f2] text-slate-900",
    bgCss: "#faf8f2",
  },
  warm_parchment: {
    name: "古文書・和紙羊皮紙トーン",
    className: "bg-[#f5eedc] text-stone-900",
    bgCss: "#f5eedc",
  },
  blueprint_grid: {
    name: "科学解析・方眼レポート紙",
    className:
      "bg-[#f4f9fc] text-slate-900 bg-[linear-gradient(to_right,#e2eef5_1px,transparent_1px),linear-gradient(to_bottom,#e2eef5_1px,transparent_1px)] bg-[size:20px_20px]",
    bgCss: "#f4f9fc",
  },
};

// GM進行資料：各Dayのフェーズ別構造化データ（開始タイミング・条件 ／ GM開始描写 ／ 長津アナウンス囲み枠 ／ GMアナウンス・進行ガイド）
interface GmStructuredPhase {
  phaseNumber: string;
  phaseTitle: string;
  startTrigger: string;
  handoutBadges?: string[];
  gmOpeningDescription?: string;
  gmOpeningBranches?: {
    branchBadge: string;
    tone?: "emerald" | "amber";
    speakerLabel: string;
    text: string;
  }[];
  nagatsuAnnouncements?: {
    speakerType?: "funakoshi" | "nagatsu";
    sourceLabel: string;
    text: string;
  }[];
  gmAnnouncements?: {
    branchBadge?: string;
    tone?: "emerald" | "amber" | "rose" | "slate";
    speakerLabel: string;
    text: string;
    handoutBadges?: string[];
    subAnnouncements?: {
      subBadge?: string;
      speakerLabel: string;
      text: string;
      handoutBadges?: string[];
    }[];
    cardActionNote?: string;
  }[];
  gmGuides?: string[];
}

export const PRE_GAME_GM_ANNOUNCEMENT_PART1 = `本日は、「燃える海を渡る声」にご参加いただきありがとうございます。私はGMを務める⚪︎⚪︎⚪︎といいます。よろしくお願いします。

この作品は、ライブアクションロールプレイングという種類で、TRPGに近いのですが、サイコロでの判定などはなく、五感を使ったアクションをしていただく内容となっています。今回は特に「音」を使った行動が多くなり、場合によってはご自身の耳で音を確認していただくため、皆様のスマートフォンをご利用いただくことがあります。スマートフォンはすぐに取り出せるよう、お手元にご準備をお願いいたします。

またこの作品の特徴として、体験型クトゥルフとなっています。クトゥルフ神話とは、この世界のどこか、あるいは宇宙の彼方の異世界の神が、この地球を侵略しようとしているといった物語です。現在の常識とは異なる未知の世界、魔術の世界や宇宙的恐怖の世界を体験していく部分があります。クトゥルフのことを全く知らなくても楽しめますが、もしご存じであればさらに納得感が広がるものと思います。さらに、ゲーム中にキャラクターが死んでしまうことがありえますのでご注意ください。

それではまずはこの作品の概要をお知らせしていきましょう。
（オープニングの地理紹介動画を見せる）
小笠原諸島は、東京都に所属している離島で、最も人口の多い父島をはじめとした複数の島で構成されています。独自に進化した生態系が評価され、2011年には世界遺産にも登録されました。東京都であるものの東京湾からの距離は約1000km離れています。近年では、島の西側での火山噴火により島が形成され「西之島」と名付けられています。

今回の作品は、この小笠原沖で、突如電源喪失した船からの救難信号を受け、太平洋上で遭難した船の捜索にあたります。3名は東京・霞が関にある海上保安庁本部の会議室に集まった「東京本部チーム」、4名は小笠原諸島・父島にある海上保安庁支部の会議室に集まった「小笠原現地チーム」として救助にあたっていただきます。なお、東京・霞が関の本部会議室と父島支部の会議室の通信は常に繋がっている状態としますので、ゲーム中はいつでも自由に会話や情報共有を行っていただけます。

早速ですが、まずはプレイヤーの皆様の自己紹介を簡単にしていただきたいと思います。
（※プレイヤー自己紹介）`;

export const PRE_GAME_GM_ANNOUNCEMENT_PART2 = `ありがとうございます。それでは、皆様に選んでいただくキャラクターの紹介をしていきましょう。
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
それでは、Let’s get down to the story!`;

export const PRE_GAME_GM_ANNOUNCEMENT_TEXT = `${PRE_GAME_GM_ANNOUNCEMENT_PART1}\n\n${PRE_GAME_GM_ANNOUNCEMENT_PART2}`;

const PRE_GAME_TIMELINE_STEP: IncidentStep = {
  dayNumber: 0,
  locationName: "東京・霞が関 本部会議室 ＆ 小笠原・父島 支部会議室",
  distanceKm: 0,
  situationTitle: "GMからの開始前案内・作品概要・拠点説明・キャラクター選択・ハンドアウト読み込み",
  incidentOverview:
    "本編（Day 1）開始前にGMから参加者へ行う導入ガイダンス。作品のルール、小笠原諸島と拠点（東京・霞が関の本部会議室3名／小笠原・父島の支部会議室4名・常時通信接続）の前提説明、プレイヤー自己紹介、キャラクター紹介・選択、およびハンドアウト読み込みを行います。",
  hqResponse: "東京・霞が関にある海上保安庁本部の会議室（朝潮・貝浜・長津の3名）",
  fieldResponse: "小笠原諸島・父島にある海上保安庁支部の会議室（坂凪・太刀魚・浪寄・初瀬の4名）",
  revealedEvidenceIds: [],
};

const GM_DAY_STRUCTURED_PHASES: Record<number, GmStructuredPhase[]> = {
  0: [
    {
      phaseNumber: "ゲーム開始前 フェーズ 1",
      phaseTitle: "ご挨拶・作品概要・拠点説明 ＆ プレイヤー自己紹介",
      startTrigger: "ゲーム開始前（プレイヤー全員が着席した時点）",
      gmAnnouncements: [
        {
          tone: "slate",
          speakerLabel: "🎙️ GMからのゲーム開始前アナウンス（前半：作品概要・拠点説明・プレイヤー自己紹介）",
          text: PRE_GAME_GM_ANNOUNCEMENT_PART1,
        },
      ],
      gmGuides: [
        "まずは作品のルール・舞台設定・拠点（東京・霞が関の本部会議室3名／小笠原・父島の支部会議室4名・常時通信接続）を案内し、プレイヤー全員の簡単な自己紹介を行ってもらいます。",
      ],
    },
    {
      phaseNumber: "ゲーム開始前 フェーズ 2",
      phaseTitle: "キャラクター紹介・担当選択 ＆ ハンドアウト読み込み",
      startTrigger: "プレイヤー全員の自己紹介が完了した時点",
      handoutBadges: [
        "キャラクター決定後に配布：各PCの個人ハンドアウト（B5本紙）",
      ],
      gmAnnouncements: [
        {
          tone: "slate",
          speakerLabel: "🎙️ GMからのゲーム開始前アナウンス（後半：キャラクター紹介・担当選択・ハンドアウト読み込み）",
          text: PRE_GAME_GM_ANNOUNCEMENT_PART2,
        },
      ],
      gmGuides: [
        "キャラクター7名（6名時は長津不在）の紹介・担当決定 ➔ 個人ハンドアウト（B5本紙）の配布・読み込みの順に進め、全員が読み終えたら『Day 1』シートへ進みます。",
      ],
    },
  ],

  1: [
    {
      phaseNumber: "DAY 1 フェーズ 1",
      phaseTitle: "緊急対策回線の開設 ＆ 各員の点呼・自己紹介",
      startTrigger: "ゲーム開始時（全員がキャラクターハンドアウトを読み終えた時点）",
      handoutBadges: [
        "SP-01：黒い小さな隕石のかけら（朝潮へ配布）",
        "長津メモ NG-01（Day 1 開始時：7名時は長津へ配布）",
        "DAY 1 指令書（朝潮へ配布 ※7名時は長津経由）",
      ],
      gmOpeningDescription:
        "「これより本編を開始します。現在、東京・霞が関にある海上保安庁本部の会議室には朝潮・貝浜・長津（6名時はGMが担当）の3名が、約1,000km離れた小笠原諸島・父島にある海上保安庁支部の会議室には坂凪・太刀魚・浪寄・初瀬の4名が集まっており、両会議室が通信回線で結ばれています。」",
      nagatsuAnnouncements: [
        {
          sourceLabel: "『DAY 1 指令書』および『長津メモ NG-01』と同文",
          text: "「東京本部および小笠原現地チームへ緊急入信。小笠原南西沖にて民間チャーター船『パパズドルフィン』が突如全電源を喪失、自動船舶識別装置も停波し、救難信号を発信した直後に通信が途絶いたしました。出港記録によると、同船は小笠原でスキューバダイビングの案内を行っており、船長1名と乗客のダイバー2名、計3名が乗船している模様です。救難信号の発信から現在20分が経過しております。それでは朝潮危機管理官、よろしくお願いします」",
        },
      ],
      gmGuides: [
        "朝潮（PC1）へ『DAY 1 指令書』を手渡し（7名プレイ時は長津へ『長津メモ NG-01』を渡して読み上げてもらい、朝潮へ指令書を手渡し）、ミッション①に従ってメンバー全員の点呼・自己紹介（氏名・所属・専門分野）を行わせ、最後に朝潮から「それではこれより合同海難救助チームを設立する」とまとめさせます。",
      ],
    },
    {
      phaseNumber: "DAY 1 フェーズ 2",
      phaseTitle: "漂流海図の展開 ＆ 初期証拠資料の開示・捜索海域の決定",
      startTrigger: "全員の自己紹介が完了した直後",
      handoutBadges: [
        "全体提示：漂流海図（白地図）",
        "初期証拠資料6枚（PC1〜PC6のDay 1初期保有資料を開示可能にする）",
      ],
      gmGuides: [
        "朝潮（PC1）の指揮（ミッション②・③）のもと、各自の初期証拠資料を公開・共有させます。",
        "海流（真東へ2.0ノット）・南西強風による風圧流（30kt×5%＝北東へ1.5ノット）・経過時間（救難信号から現在20分＋現場到着まで40分＝合計1時間後）を合成させ、巡視船を急行させる捜索海域（正解：【東北東の漂流予測海域】）をチームで決定してGMへ宣言させます。",
      ],
    },
    {
      phaseNumber: "DAY 1 フェーズ 3",
      phaseTitle: "救助判定 ＆ 成否分岐ごとのGMアナウンス・証言資料配布",
      startTrigger: "プレイヤーが巡視船を急行させる「捜索海域」をGMへ宣言した時点",
      gmAnnouncements: [
        {
          branchBadge: "🟢 分岐1：1回目の指定で【東北東の漂流予測海域】を正解した場合（失敗0回 ➔ 証言資料2枚とも配布）",
          tone: "emerald",
          speakerLabel: "📢 GMからのアナウンス",
          text: "「巡視船が指定された東北東の海域へ急行し、暗礁群の手前で漂流していた遭難船『パパズドルフィン』を発見・接舷しました！ しかし、船の上にはダイビングスーツを着た男性が倒れており、同乗していた船長ともう一人のダイバーが交代で懸命に心臓マッサージ（胸骨圧迫）を継続しています！ 船長は皆さんに「心臓が止まっていて意識がない！ 心臓マッサージと人工呼吸は継続している！」と叫んでいます。\n　（初瀬または現場メンバーがAEDなどの機材を使う、もしくは救急救命活動をすると宣言したら）\nただちに救護担当の初瀬が交代して救急救命活動を引き継いだことで、心停止していたダイバーも自発呼吸を再開し一命を取り留め、荒波のなか全員の救出・救命に成功しました！ 彼らは巡視船に乗り込み、港へと戻りました。救助された船長とダイバーグループから、それぞれ証言と荷物の情報が得られましたのでご確認ください」",
          handoutBadges: [
            "EV-07：大型冷凍ボックス",
            "EV-08：船長の証言",
          ],
        },
        {
          branchBadge: "🟡 分岐2-A：1回目の指定が外れた場合（もう一度だけ再指定［リトライ］を促す）",
          tone: "amber",
          speakerLabel: "📢 GMからのアナウンス",
          text: "「指定された海域へ巡視船が急行しましたが、波浪と視界不良のなか船影を発見できません！ もう一度だけ、海流（真東2.0kt）と風圧流（北東1.5kt）、そして救難信号からの経過時間（現在20分＋航行40分＝合計1時間）を再計算し、急行すべき海域を再指定してください！」",
          subAnnouncements: [
            {
              subBadge: "🟡 分岐2-B：2回目の再指定で【東北東の漂流予測海域】を正解した場合（失敗1回 ➔ 証言資料1枚のみ配布）",
              speakerLabel: "📢 GMからのアナウンス",
              text: "「再指定された東北東の海域にて、暗礁群スレスレを漂流する遭難船『パパズドルフィン』を発見・接舷しました！ しかし、船の上にはダイビングスーツを着た男性が倒れており、同乗していた船長ともう一人のダイバーが交代で懸命に心臓マッサージ（胸骨圧迫）を継続しています！ 船長は皆さんに「心臓が止まっていて意識がない！ 心臓マッサージと人工呼吸は継続している！」と叫んでいます。\n　（初瀬または現場メンバーがAEDなどの機材を使う、もしくは救急救命活動をすると宣言したら）\nただちに救護担当の初瀬が交代して救急救命活動を引き継いだことで、心停止していたダイバーも自発呼吸を再開し無事に一命を取り留め、荒波のなか全員の救出・救命に成功しました！ 彼らは巡視船に乗り込み、港へと戻りました。ただし捜索に時間を要したため、本日（Day 1）中に確認できるのは『船長の証言（EV-08）』または『大型冷凍ボックス（EV-07）』のどちらか1枚のみとなります」",
              handoutBadges: [
                "EV-07：大型冷凍ボックス または EV-08：船長の証言",
              ],
            },
          ],
        },
        {
          branchBadge: "🔴 分岐3：2回目の再指定も外れた場合（失敗2回 ➔ 自動救助成功・Day 1での証言資料配布は0枚）",
          tone: "rose",
          speakerLabel: "📢 GMからのアナウンス",
          text: "「指定海域からは外れていましたが、東北東の暗礁群手前を漂流していた遭難船『パパズドルフィン』を現場隊が目視で辛うじて発見し、緊急接舷しました！ しかし、船の上にはダイビングスーツを着た男性が倒れており、同乗していた船長ともう一人のダイバーが交代で懸命に心臓マッサージ（胸骨圧迫）を継続しています！ 船長は皆さんに「心臓が止まっていて意識がない！ 心臓マッサージと人工呼吸は継続している！」と叫んでいます。\n　（初瀬または現場メンバーがAEDなどの機材を使う、もしくは救急救命活動をすると宣言したら）\nただちに救護担当の初瀬が交代して救急救命活動を引き継いだことで、心停止していたダイバーも自発呼吸を再開し辛うじて一命を取り留め、荒波のなか全員の救出・救命に成功しました！ 彼らは巡視船に乗り込み、港へと戻りました。しかし救命処置と荒天対応に全力を割いたため、本日の現場聴取は打ち切りとなります。『船長の証言（EV-08）』と『大型冷凍ボックス（EV-07）』の2枚は、明日Day 2以降の調査枠として選択可能になります」",
        },
      ],
    },
  ],

  2: [
    {
      phaseNumber: "DAY 2 フェーズ 1",
      phaseTitle: "西之島沖の突発海底噴火 ＆ 即応体制維持の通達（第2オペレーター・舟越 合流）",
      startTrigger: "Day 1の救助・証言資料確認が終わり、Day 2へ移行した時点",
      handoutBadges: [
        "SP-02：海野教授の最期（坂凪へ配布）",
        "DAY 2 指令書（朝潮へ配布）",
        "全体提示：Day 2 西之島沖噴火・微動監視海図",
      ],
      gmOpeningDescription:
        "「Day 2を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策にあたっています。また、本日より『海洋災害合同対策本部』への格上げに伴い、気象庁と海上保安庁をつなぐ第2オペレーター（気象庁リエゾン）として【舟越（ふなこし）】（GM担当）が合流します。」",
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 2 指令書』と同文（舟越［GM］が地図を示しながら読み上げ）",
          text: "「本日より気象庁と海上保安庁をつなぐ第2オペレーターとして合流します、気象庁の舟越（ふなこし）です。気象庁および上層部より緊急アラートが発出されました。西之島沖にて海底火山の突発噴火が発生。周辺船舶の避難誘導および火山活動の厳重監視を行う必要があるため、当チームを『海洋災害合同対策本部』へ格上げし、当面の間【即応体制を維持】せよとの通達です。西之島周辺海域を中心として『火山性の地殻振動』が観測されており、同時に海中を移動する巨大な生物の目撃情報が相次いで寄せられています。すべての調査に一度に手を回す余裕はありませんので、優先度を決めて調査をお願いします。」",
        },
      ],
      gmGuides: [
        "Day 2以降、毎日の開始時ブリーフィング（および海底火山噴火のアナウンス）は、GMが第2オペレーター・舟越（気象庁リエゾン）として地図を示しながら口頭で担当します（太刀魚へ噴火位置の書き込み作業はさせず、全員が議論に集中できるようにします）。また、専門用語が出た際の解説フォローも舟越として適宜行います。",
        "坂凪（PC3）へ『SP-02』を配布し、舟越（GM）の報告のうえで朝潮（PC1）へ『DAY 2 指令書』を手渡します。",
      ],
    },
    {
      phaseNumber: "DAY 2 フェーズ 2",
      phaseTitle: "優先調査項目の選択（東京2枠・小笠原2枠） ＆ 調査結果の共有",
      startTrigger: "舟越（GM）のブリーフィング終了後、朝潮（PC1）が調査項目の選定（ミッション①）を開始した時点",
      handoutBadges: [
        "東京本部の調査資料（3択から2枚配布）",
        "小笠原現地の調査資料（4択［＋Day 1未取得証言資料］から2枚配布）",
      ],
      gmAnnouncements: [
        {
          tone: "slate",
          speakerLabel: "📢 GMからのアナウンス（調査枠の案内）",
          text: "「今回の調査では、東京本部側では3つの調査項目から2つ、小笠原現地では4つの調査項目（※Day 1で未取得の証言資料がある場合はそれも加えた項目）から2つを選ぶことができます。ここで選択されなかった情報は、明日（Day 3）以降の調査枠で調べることができます」",
          cardActionNote:
            "👉 GMの資料配布処理：プレイヤーが合議して選んだ調査項目の証拠資料を配布し、全員で共有・議論させます。",
        },
      ],
    },
  ],

  3: [
    {
      phaseNumber: "DAY 3 フェーズ 1",
      phaseTitle: "鳥島沖の海底噴火 ＆ 洋上ソノブイ索敵作戦の開始",
      startTrigger: "Day 2の調査共有が完了し、Day 3へ移行した時点",
      handoutBadges: [
        "SP-04：文民統制の仕組み（貝浜へ配布）",
        "DAY 3 指令書（朝潮へ配布）",
        "全体提示：鳥島沖ソノブイ作戦海図（W-3100）",
      ],
      gmOpeningDescription:
        "「Day 3を迎えました。本日（Day 3）のみ、小笠原現地チームの4人全員（坂凪・太刀魚・浪寄・初瀬）は父島の会議室を出て大型捜索ヘリコプターに乗り込み、途中の海域に展開する大型巡視船『あきつしま』で洋上給油を受けながら鳥島沖の現場上空へと向かいます。東京本部チームの3名（朝潮・貝浜・長津）は東京・霞が関の会議室におり、ヘリコプター内の4名と無線通信で常時繋がっています。」",
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 3 指令書』と同文（舟越［GM］が地図を示しながら読み上げ）",
          text: `「気象庁より緊急アラートです。昨日の西之島での噴火に続き、本日はさらに北方に位置する【鳥島沖】にて海底火山の噴火が発生しました。周辺海域では昨日と同様の『火山性の地殻振動』とともに、再び巨大生物の目撃情報が寄せられており、上層部より『巨大生物の現在位置を特定し、可能であれば写真でその姿を捉えてほしい』との緊急要請が出ています。
　これより小笠原基地から小笠原現地メンバーを乗せた大型捜索ヘリコプターが現場へ向かいますが、ヘリコプターでは鳥島沖まで航続距離に問題があるため、途中の海域に展開している大型巡視船『あきつしま』で洋上給油を受けて鳥島沖に展開してください。
　現場海域ではアクティブソナー付きのソノブイ（計3基）を投下して巨大生物の現在位置を特定し、浮上してくることがあれば写真撮影を試みてください。また、午後にはヘリコプターは帰投できますので、索敵と並行して本日の優先調査も進めてください」`,
        },
      ],
      gmGuides: [
        "朝潮（PC1）の指揮（ミッション①）で作戦海図（W-3100）上にソノブイ3基の投下ポイントを決定させ、巨大生物の現在位置を特定させます。",
        "🎯【GM用正解位置 ＆ 熱水域（音響障害域）早見表】：正解位置＝【B-3】 ／ 熱水域＝【D-2（西鳥島海山）・C-5（須美寿東）】（および噴火カルデラ【E-5】）",
        "📡【ソノブイ1基ごとのGM返答ルール】：①【B-3（直上）】に投下➔「直下に巨大生物の強い音響反射を捕捉！（B-3確定）」 ／ ②【B-3の周囲1マス（A-2〜A-4, B-2, B-4, C-2〜C-4）】に投下➔「直下には不在だが、周囲1マス圏内（約20km先）から巨大生物の反響あり！」 ／ ③【熱水域（D-2・C-5）または噴火口（E-5）の直上】に投下➔「激しい熱水・噴火ノイズにより音波が散乱し、探知不能！」 ／ ④【熱水域・噴火口の周囲1マス】に投下➔「直下には不在！ ただし隣接する熱水・噴火ノイズが干渉し、周囲1マス圏内の反響は探知不能！」 ／ ⑤【上記以外】➔「直下にも周囲1マス圏内にも反応なし」",
        "あわせてDay 3の優先調査枠（東京2枠・小笠原現地2枠 ※前日未選択分を含む）も選択させ、該当する証拠資料を配布します（ミッション②）。※もしソノブイ索敵でB-3の特定に失敗した場合は、不鮮明な遠方写真を解析するため、小笠原現地の調査枠（2枠）のうち1枠を自動的に『F-3D：撮影した画像の分析（EV-22）』へ充当します（残り1枠を他から選択）。",
      ],
    },
    {
      phaseNumber: "DAY 3 フェーズ 2",
      phaseTitle: "目標捕捉・北上速度報告 ＆ 航空写真の受信・専門家2名（浪寄・貝浜）への緊急諮問",
      startTrigger: "ソノブイ索敵によって鳥島沖の巨大生物の現在位置（セクターB-3）を特定（または失敗時に広域残響から位置を捕捉）した直後",
      handoutBadges: [
        "長津メモ NG-02・NG-03",
        "DAY 3 途中① 指令書（朝潮へ配布）",
        "全体提示（索敵成功時）：洋上ソナー索敵撮影写真（近接浮上・索敵成功時）",
        "全体提示（索敵失敗時）：洋上ソナー索敵撮影写真（遠距離・索敵失敗時）＋ 浪寄へ『EV-22：撮影した画像の分析』を自動公開（現地調査1枠を消費）",
      ],
      nagatsuAnnouncements: [
        {
          sourceLabel: "『DAY 3 途中① 指令書』および『長津メモ NG-02・NG-03』と同文",
          text: "「――洋上捜索ヘリより入電！ アクティブソナーにより鳥島沖の深海で巨大生物の現在位置を捕捉いたしました！ これまでの移動経路と時刻から算出すると、巨大生物は【時速約6km・日速約150km】のペースで北上を続けており、このまま進めば明日にはさらに北方の【明神礁周辺】へ到達する見込みです！\n　続けて洋上捜索ヘリより緊急入電！ 撮影した航空写真データをメインスクリーンへ展開します……海面下に潜む漆黒の巨大生物、そして20本以上の無数の触手群を確認！\n２つの確認事項があります。\nまず浪寄准教授、通常のダイオウイカは10本の足です。それとは明らかに異なる無数の触手と数百mの巨大生物について、生物学的な所見をお願いします。\n次に、貝浜リエゾン、海上保安庁法20条に基づく警察比例の原則ではこの規模の目標に対処不可能です。法的に自衛隊の防衛出動、あるいは海上警備行動を要請すべきか、防衛省としての判断を求めます」",
        },
      ],
      gmGuides: [
        "オペレーターのアナウンスにより、巨大生物が【時速約6km・日速約150km】で北上しており、明日（Day 4）には【明神礁周辺】へ到達する見込みであることを全体へ共有します。",
        "【ソノブイ索敵成功時】成功時の撮影写真（近接浮上）のみを提示します（『EV-22：撮影した画像の分析』は小笠原現地調査でF-3Dを選択した場合にのみ開示されます）。",
        "【ソノブイ索敵失敗時】成功時の写真は提示せず、失敗時の撮影写真（遠距離・航跡波）のみを提示します。あわせて小笠原現地の調査枠（2枠）のうち1枠を自動充当して『EV-22：撮影した画像の分析』を公開（浪寄へ配布）し、失敗時の画像を分析した結果（超高感度強調処理）として20本以上の触手と超群体（コロニー）構造が判明した形で進行します。",
        "浪寄（PC5）から、撮影写真および分析結果に基づく生物学的所見を共有させます。",
        "貝浜（PC2）から『SP-04：文民統制の仕組み』に基づき、海上警備行動（警察比例の原則）と防衛出動（武力攻撃事態）の法的な違いと課題を共有させます。",
      ],
    },
    {
      phaseNumber: "DAY 3 フェーズ 3",
      phaseTitle: "公式呼称（コードネーム）決定 ＆ 指揮官の最終決断",
      startTrigger: "専門家2名の所見共有およびDay 3の優先調査資料の共有が完了した時点（Day 3終盤）",
      handoutBadges: [
        "長津メモ NG-04",
        "DAY 3 途中② 指令書（朝潮へ配布）",
      ],
      nagatsuAnnouncements: [
        {
          sourceLabel: "『DAY 3 途中② 指令書』および『長津メモ NG-04（Day 3 達成時）』と同文",
          text: "「――防衛省および内閣官房より至急諮問が入電！『今後の公式対処記録および部隊動員計画にあたり、この未確認巨大生物のコードネームを当合同対策本部で決定してほしい』とのことです。現在、上層部からは日本神話の古き海神に由来する【ワタツミ】、もしくは海洋古伝承の異形神に由来する【クスルフ】の2案が有力候補として提示されています。もし、合同対策本部からの提案があればそれを優先するそうです。呼称を決定のうえ、朝潮危機管理官、指揮官として自衛隊への防衛出動を要請するか、または海上警備行動を発令するか最終意思決定をお願いいたします！」",
        },
      ],
      gmGuides: [
        "チームで巨大生物の公式呼称（コードネーム）を決定させ、朝潮（PC1）に「自衛隊への防衛出動を要請する」か「海上警備行動を発令する（防衛出動は見送る）」かを最終決断させてDay 3を終了します（※どちらを選んでもDay 4終盤で同じ展開へ合流します）。",
      ],
    },
  ],

  4: [
    {
      phaseNumber: "DAY 4 フェーズ 1",
      phaseTitle: "明神礁の海底噴火 ＆ 即応総力体制（未選択資料＋Day 4調査資料の自由閲覧解禁）",
      startTrigger: "Day 3の最終決断が完了し、Day 4へ移行した時点",
      handoutBadges: [
        "SP-03：SOFAR層の特異性（太刀魚へ配布）",
        "SP-05：神社の祝詞の複製（初瀬へ配布）",
        "DAY 4 指令書（朝潮へ配布）",
        "全体提示：Day 4 明神礁噴火・八丈島微動監視海図",
        "自由閲覧解禁：テーブル上のこれまで選択していなかった証拠資料＋Day 4調査資料",
      ],
      gmOpeningBranches: [
        {
          branchBadge: "🟢 前日の決断が【海上警備行動】の場合",
          tone: "emerald",
          speakerLabel: "📢 GMからの開始案内（海上警備行動の承認）",
          text: "「Day 4を迎えました。前日の朝潮危機管理官の決断について、官邸および内閣法制局より『未知の生物の危険に対応しやすい海上警備行動』の提案に承認があり、合同対策本部の迅速な判断を評価するとのことです。海上自衛隊の部隊が巨大生物の周辺へ向けて行動開始します」",
        },
        {
          branchBadge: "🟡 前日の決断が【防衛出動】の場合",
          tone: "amber",
          speakerLabel: "📢 GMからの開始案内（防衛出動の見送り）",
          text: "「Day 4を迎えました。前日の朝潮危機管理官の決断について、官邸および内閣法制局より『未知の生物は外国からの武力攻撃に該当せず、噴火との因果関係も未立証のため、現時点での防衛出動は見送る』との回答が入っています。しかし、何らかの特別措置法案を作成する動きではあるようです」",
        },
      ],
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 4 指令書』と同文（舟越［GM］が地図を示しながら読み上げ）",
          text: "「未明、鳥島沖の北方に位置する【明神礁】周辺にて新たな海底噴火が発生。さらに八丈島および青ヶ島の地震計が火山性微動を断続的に探知しています。防衛省の水中聴音網（パッシブソナー網）による巨大生物の位置と火山性微動の発生源は完全に一致しており、巨大生物は【日速約150km】で正確に北上を続けています。政府および防衛省より『この巨大生物は一体どこへ向かい、何を引き起こす見立てなのか、合同対策本部の専門的予測を至急提出してほしい』との緊急照会が入っています。なお事態の緊迫化を受け、本日より当合同対策本部は調査枠制限を撤廃する【即応総力体制】へ移行します！」",
        },
      ],
      gmAnnouncements: [
        {
          tone: "slate",
          speakerLabel: "📢 GMからの補足案内（テーブル上の資料自由閲覧の案内）",
          text: "「即応総力体制への移行に伴い、テーブルの上に出ているこれまで選択していなかった調査資料およびDay 4の調査資料は、すべて自由に閲覧可能となります！」",
          cardActionNote:
            "👉 GMの資料進行処理：太刀魚（PC4）へ『SP-03：SOFAR層の特異性』、初瀬（PC6）へ『SP-05：神社の祝詞の複製』を渡し、テーブルの上に出しているこれまで選択していなかった証拠資料（Day 1〜Day 3の未選択分）とDay 4の調査資料をすべて自由に閲覧してよいと案内します。",
        },
      ],
    },
    {
      phaseNumber: "DAY 4 フェーズ 2",
      phaseTitle: "北上原因の分析 ＆ 最終到達予測地点（「富士山」vs「東京湾」）の結論報告",
      startTrigger: "一括開示された全証拠資料の精査が進み、朝潮（PC1）が上層部への進路予測報告（ミッション②）をまとめた時点",
      gmGuides: [
        "巨大生物が北上する理由（①地磁気 ＋ ②小笠原・八丈島・三宅島の神社から盗まれ海へ順番に落とされた隕石の特殊物質、および約30kgの冷凍ボックスの配送先が『静岡県・富士山麓』であること）を整理させます。",
        "合同対策本部として、巨大生物の最終到達予測地点が【富士山（駿河湾）】か【東京湾】かを結論づけさせます。",
      ],
      gmAnnouncements: [
        {
          branchBadge: "🟢 結論分岐A：【富士山（駿河湾）】と結論づけた場合（正解ルート）",
          tone: "emerald",
          speakerLabel: "📋 GM進行記録（富士山ルート）",
          text: "Day 6の岸部運用企画局長との電話交渉が通常の第一声で進行します。",
        },
        {
          branchBadge: "🟡 結論分岐B：【東京湾】と結論づけた場合（Day 6岸部局長の嫌味分岐）",
          tone: "amber",
          speakerLabel: "📋 GM進行記録（東京湾ルート）",
          text: "Day 4・Day 5の進行も共通ですが、【Day 6の岸部運用企画局長との電話交渉で嫌味を言われる】ことになります（GMは東京湾と答えたことを控えておいてください）。",
        },
      ],
    },
    {
      phaseNumber: "DAY 4 フェーズ 3",
      phaseTitle: "防衛省「害獣駆除」方針による海上自衛隊の動員通達",
      startTrigger: "対策本部が最終到達予測地点（富士山または東京湾）を報告した直後（Day 4終盤）",
      handoutBadges: ["長津メモ NG-05"],
      nagatsuAnnouncements: [
        {
          sourceLabel: "『長津メモ NG-05（Day 4 達成時）』と同文",
          text: "「――防衛省より至急通達が入電！ 内閣法制局の見解により武力侵略に対する『防衛出動』は見送られましたが、国民への重大危機を看過できない防衛省は内閣の合意を取り付け、【害獣駆除】という方針に基づき、海上自衛隊の動員を正式決定いたしました！ 八丈島〜御蔵島沖にて魚雷などの通常兵器による一斉駆除作戦を敢行します！」",
        },
      ],
    },
  ],

  5: [
    {
      phaseNumber: "DAY 5 フェーズ 1",
      phaseTitle: "御蔵島沖の海底噴火・残り48時間 ＆ 海上自衛隊の魚雷攻撃失敗（深海での復活）・防衛省からの緊急照会",
      startTrigger: "Day 4が終了し、Day 5へ移行した時点",
      handoutBadges: [
        "DAY 5 指令書（朝潮へ配布 ※前半：舟越 ／ 後半：長津）",
        "長津メモ NG-06（Day 5 開始時：長津へ配布）",
        "全体提示：Day 5 御蔵島沖噴火・富士山微動監視海図",
      ],
      gmOpeningDescription:
        "「Day 5を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策会議を行っています。」",
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 5 指令書』上段前半と同文（舟越［GM］が地図を示しながら読み上げ）",
          text: "「伊豆諸島を北上する連続海底噴火を受け、気象庁は【富士山地下深部において微弱な火山性微動が観測された】と発表しました。駿河湾奥までの残距離は【約240km】、現在の巡航速度は【時速5km】であり、危機到達まで【残り48時間】と思われます。」",
        },
        {
          speakerType: "nagatsu",
          sourceLabel: "『DAY 5 指令書』上段後半および『長津メモ NG-06』と同文（長津が読み上げ）",
          text: "「――暗号ホットラインに着信！ 貝浜リエゾンへ、防衛省作戦本部より直通無線が接続されました！『魚雷群が命中したと思われるが、目標の活動が停止しているかどうかは不明だ。しかし、目標が発している特有の振動が起きておらず、それにあわせて火山性の周期的な微動が収まっていることを確認できている。アクティブソナーでの確認では、【ゆっくりと深海に沈みこみながら、元の大きさに戻っている傾向】が確認できる。上層部ではさらに魚雷を投下する飽和攻撃で殲滅できると主張しているが、疑問が残る。浪寄准教授の意見を確認しておいてくれ！ あいつらはどうして魚雷の命中後に復活してしまうのか？ 魚雷投下以外の方法があるか検討してほしい』とのことです！」",
        },
      ],
      gmGuides: [
        "まずは舟越（GM）が地図を示しながら前半（富士山地下の火山性微動・残り48時間）を報告し、続けて長津（PC7）に『長津メモ NG-06』を読み上げてもらったうえで朝潮へ『DAY 5 指令書』を手渡します。",
        "全体目的シート（DAY 5）を掲示し、防衛省作戦本部からの緊急照会に対し「①単一の生物ではなく多数のダイオウイカの超群体（コロニー）であるため、魚雷で一部を砕いても深海で再結合して元の大きさに戻ってしまうこと（浪寄）」を回答させます。",
        "続いて「②［A］神社の盟約の祝詞と［B］海野教授の研究を調査し、天敵である［C］マッコウクジラを集める作戦が有効ではないか（誰でも）」という共通認識・合意をプレイヤー同士の議論から引き出し、固まり次第フェーズ2（東京×小笠原の分断・同時進行マップ捜索ミッション）へ進みます。",
      ],
    },
    {
      phaseNumber: "DAY 5 フェーズ 2",
      phaseTitle: "東京本部 × 小笠原現地 分断・同時進行マップ捜索ミッション（各人2〜3アクション・計21アクション目安）",
      startTrigger: "魚雷攻撃の限界とマッコウクジラ召喚の必要性を確認した直後",
      handoutBadges: [
        "DAY 5 途中① 指令書（朝潮へ配布）",
        "全体提示（東京本部）：東京都内 広域捜索マップ（全8拠点）",
        "全体提示（小笠原現地）：小笠原諸島・父島 現地調査マップ（A2判・全8拠点）",
        "東京班クリア報酬：EV-26（祝詞のクリック音構成）＋ 吉備津の直通連絡先（Day 7で使用）",
        "小笠原班クリア報酬：① EV-27（構文規則の草稿）＋ ② 解析システムパスワード書類（whale-study）＋ ③ 実録音響4つ（EV-28〜31）",
      ],
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 5 途中① 指令書』と同文（舟越［GM］が地図を広げながら読み上げ）",
          text: "「――通常兵器である魚雷では巨大群体の再結合を止められない以上、小笠原に伝わるクジラの『盟約の祝詞』と『海野教授のクジラ言語研究』の解析が事態を打開する鍵になります！\n　朝潮危機管理官、海野教授の研究は小笠原父島の海洋科学研究所に残っていると考えられます。しかし、既に教授が亡くなっていることから研究がそのまま残っているとは思えません。一方で、小笠原神社の元神主の子どもである吉備津を探し出す必要があります。この人物については吉備津という名前以外に、東京都江東区の本人住所が判明しています。\n　ここはチームを二つに分けて調査するのはいかがでしょうか？\n　東京本部チームは吉備津の捜索を行い、小笠原現地チームは海野教授の研究を調査、回収するのです」",
        },
      ],
      gmAnnouncements: [
        {
          branchBadge: "🗼 【東京本部チーム用】東京都内 広域捜索マップ（全8拠点＋隠し拠点）GM読み上げテキスト一覧",
          tone: "emerald",
          speakerLabel: "📋 プレイヤーが指定した東京拠点の情報をGMが読み上げます（目標：各拠点の地域特徴と足取りから吉備津の現住所【月島・勝どき】を特定）",
          text: `【① 元住所（江東区・深川／木場）】（大家：60代女性）（※初期手がかり）
「吉備津くんは2年前に引っ越したわよ。30代くらいの細身で黒縁の丸眼鏡、紺のショルダーバッグに『クジラの尾びれの木彫り』をつけた真面目な子で、千代田区の『海洋研究開発機構』勤務だったわ。
　ここ木場みたいな庶民的な下町が好きで、『晴海・豊洲・お台場・有明みたいな新しいタワマン街は合わないから、木場より西側の、昔ながらの下町が残る湾岸へ移るんです』って笑ってたわよ。」
（※ピース：容貌＋②JAMSTEC ／ 木場＝庶民的な下町 ／ 晴海・豊洲・お台場・有明＝新しいタワマン街［×］ ／ 木場より西側の湾岸［古い下町］）

【② 海洋研究開発機構（千代田区・内幸町）】（受付 ➔ 同僚：30代男性）
【受付】「令状なしでは住所や携帯番号はお伝えできません。同僚を呼びます。」
【同僚】「吉備津は今朝、噴火のニュースを気にして急遽有休を取りました。昨日『実家の古い祝詞を確かめに外神田の神社へ行く』と言ってましたよ。
　住所は知りませんが、『竹芝桟橋から徒歩20〜30分の湾岸で、路地裏の古いアパートを借りた』と。都心はオフィス街、新木場・海の森・城南島・品川大井埠頭は倉庫や公園ばかりで住めませんからね。……プライベートなら彼がよく通う『東京の、小笠原出身者が集まる酒場』なら知ってるかも？」
（※ピース：③神社 ／ 都心＝オフィス街［×］ ／ 新木場・海の森・城南島・品川大井埠頭＝倉庫・公園［×］ ／ 竹芝から徒歩20〜30分の湾岸 ／ ボニンブルーへのヒント）

【③ 吉備津神社（千代田区・外神田）】（神職：年配男性）
「今朝、丸眼鏡にクジラの木彫りの吉備津くんが『小笠原の祝詞の控えを見せてほしい』と駆け込んできたよ。古文書は永田町の国立国会図書館へ預けてあると伝えたら、すぐ飛び出していった。
　住まいは『前の木場より西側の湾岸の下町に移りました。高いビルの合間にも昔ながらの古い長屋が残っていて落ち着くんです』と言っていたよ。」
（※ピース：④国会図書館 ／ 木場より西側の湾岸の下町［高層ビルの合間に古い長屋］）

【④ 国立国会図書館（千代田区・永田町）】（館内売店の店員：女性）
「丸眼鏡でバッグにクジラの木彫りの方ね！ お昼前に古い資料のコピーを抱えて、『品川の海洋科学大学へ直接行こう』と急いで出て行かれました。
　そのとき落ちたレシートが湾岸の下町にある有名な精肉店ので、『あの商店街のコロッケ美味しいわよね』と話したら、『僕の古いアパート、あの商店街からすぐなんです』と笑ってらしたわ。」
（※ピース：⑦海洋科学大学 ／ 湾岸の下町商店街［コロッケの精肉店］そばの古いアパート）

【⑤ 科学技術館（千代田区・北の丸公園）】（展示解説員・柏木［かしわぎ］）［★小笠原パズルの鍵］
「その方なら先日、『耳の聞こえない両親を通訳する子ども＝コーダ（CODA）』や『AIが手話を音声に変えてスマホで交流できる技術』の展示を熱心に見ておられました。
　帰り際『ここから地下鉄ですぐ、湾岸の古い下町と高層ビルが並ぶあたりに住んでいる』とおっしゃっていましたよ。」
・［小笠原班の依頼などで海野教授について尋ねた場合（解説員・柏木［元小笠原のダイビング仲間］の証言）］：
「小笠原の海野教授ですか！ よく一緒に潜っていましたよ。教授のダイブコンピュータは、パパズドルフィンの倉庫にまだあるはずです。私が黒い機材ケースに入れて奥の棚へしまいましたから。あと、水中マイクは水産センターの低温庫、防水カメラは小笠原神社の古文書整理棚に置いたままだったと思いますよ」
（※ピース：人間のCODA・AI音声変換 ／ 湾岸の古い下町と高層ビルが並ぶあたり ／ 小笠原パズルの3機材の保管場所）

【⑥ 国立科学博物館（台東区・上野）】（鯨類担当学芸員）
「JAMSTECの吉備津さんですね。先日も『小笠原のマッコウクジラ展示』で、クリック音の言語『コーダ』の話に食い入っておられました。
　『今の古い木造アパートの窓から、すぐ南に晴海のタワマン群が見える』と笑っておられましたよ。晴海は一軒家もない新しいタワマン街ですから、そのすぐ北の古い下町なんでしょうね。」
（※ピース：クジラの「コーダ」言語 ／ 晴海＝新しいタワマン街［×］ ／ 晴海のすぐ北の古い下町）

【⑦ 海洋科学大学（港区港南・品川）】（研究棟スタッフ）
「さっき黒縁の丸眼鏡にクジラの木彫りの男性が『海野教授に会いたい』と来られました。数年前に小笠原で亡くなられたと伝えると肩を落とされ、『一度、竹芝桟橋で故郷の海を見てから家へ帰ります』と言い残して出ていかれました。」
（※ピース：海野教授の死去を知った経緯 ／ ⑧竹芝桟橋経由で帰宅）

【⑧ 竹芝桟橋ターミナル（港区海岸・浜松町）】（小笠原物産売店の店員）
「吉備津さんですね！ 1時間ほど前までデッキで南の海を見ておられましたが、『もう帰ります』とついさっき帰られました。
　以前『家はここから北東の湾岸で、新しいタワマンばかりの晴海より手前の、昔ながらの下町側だからすぐ来られるんです』と話しておられましたよ。」
（※ピース：さっき帰宅済み ／ 竹芝から北東の湾岸、晴海より手前の古い下町側）

【★隠し拠点・地図非掲載：小笠原酒場ボニンブルー（有楽町駅と新橋駅の間の海側）】（マスター：50代・小笠原出身）
「おや、坂凪船長（や太刀魚くん）の知り合いかい！ 丸眼鏡にクジラの木彫りの吉備津くんなら一昨日も来てたよ。彼はいつも『この店から南東へ歩いて15〜20分』って帰っていくよ。」
（※ピース：有楽町と新橋の間の海側から南東へ徒歩15〜20分＝【月島・勝どき】の決定打）

【✅ クリア判定：現住所エリア『月島・勝どき』を特定して訪問した場合】
「月島・勝どきの商店街そばの路地裏アパート付近で、黒縁の丸眼鏡をかけ紺のショルダーバッグに『クジラの尾びれの木彫り』をつけた【吉備津】本人をついに発見しました！
　事情を説明すると、吉備津は国立国会図書館で確認した『小笠原の祝詞のクリック音構成』の記録をあなたたちに託してくれます。さらに、今後もすぐに連絡が取れるよう【吉備津の直通連絡先（電話番号）】を教えてくれました！」
（※✅ 東京本部ミッション達成！『EV-26：祝詞のクリック音構成』および『吉備津の直通連絡先』を獲得！）`,
        },
        {
          branchBadge: "🏝️ 【小笠原現地チーム用】父島 現地調査マップ（A2判・全8拠点）GM読み上げテキスト一覧",
          tone: "amber",
          speakerLabel: "📋 プレイヤーが指定した父島拠点の情報をGMが読み上げます（目標：友達6人の証言パズルと3施設の立ち入り制限を解いて3資料を回収）",
          text: `※【パズル・回収ルール】：①小笠原研究所で研究資料は処分されたがバックアップが残っているはずだと知り、海野教授に協力していた6人の友達（父島5拠点の湊・潮見・神代・磯辺・網野＋東京⑤科学技術館の柏木）の証言を組み合わせて3つの機材（ダイブコンピュータ・水中マイク・防水カメラ）の所在を解き明かします。最終回収には立ち入り制限があり、④小笠原神社は【初瀬のみ】、⑤気象庁観測所は【太刀魚のみ】、⑥水産センターは【誰でも可】となります。

【① 海洋科学大学 小笠原研究所】（研究所の事務員）
「海野教授の研究資料は処分されてしまいましたが、よく協力していた6人の友達（湊・潮見・神代・磯辺・網野・柏木）に聞けばバックアップや実データが見つかるはずです。5人は島内の施設（神社・観測所・水産センター・海洋センター・パパズドルフィン）にいて、柏木さんは東京の科学技術館に勤めていますよ」

【② パパズドルフィン（観光漁船兼宿泊所・二見港付近）】（網野：船長・ダイバー仲間）
「海野教授はよくここから潜っていて、自分が作ったシステムにはパスワードをかけていたんだ。たしかパスワードの手がかりは教授のダイブコンピュータに紐づけていたはずだよ。でも、ダイブコンピュータが今どこにあるかは覚えていなくてね」
（※東京⑤科学技術館の柏木から『ダイブコンピュータはパパズドルフィンの倉庫の黒いケースにある』と判明した後、網野へ確認すると倉庫からダイブコンピュータを取り出せる［再確認はアクション消費なし］）

【③ ウェザーステーション展望台】（展望台のガイド）
「海野教授は夕方によくここでクジラを眺めながら、研究のメモを書いていたよ。よく一緒に潜っていた友達の柏木さんは、数年前に東京の科学技術館へ就職して行ったな。柏木さんなら教授の機材のしまい場所を覚えているかもしれないよ」

【④ 小笠原神社】（神代：社務所の神職）［★初瀬のみ入室可］
「海野教授は小笠原神社によく顔を出して古い文献の整理を手伝っていました。奥の蔵に教授の資料が残っているはずだけど、膨大すぎてどれか分からないんです。それに蔵の奥は申し訳ないですが神社か旧家の関係者しか入ってもらうことができません」
・［磯辺・柏木から『防水カメラの古文書整理棚』と判明したうえで、初瀬が蔵の中を探した場合］：
（✅ ① クジラ構文規則の草稿［EV-27］を回収！）

【⑤ 気象庁 小笠原観測所】（潮見：観測所の先輩職員）［★太刀魚のみ入室可］
「海野教授はダイビングして得たデータを気象庁の観測所に持ち込んでいたよ。奥のデータ室に教授のシステム関係が残っているはずだけど、ロックがかかっていてね。それにデータ室は今、職員以外は立ち入り禁止になっているんです」
・［東京の柏木経由でパパズドルフィン倉庫のダイブコンピュータを確認したうえで、太刀魚がデータ室を探した場合］：
（✅ ② マッコウクジラ音響言語解析システムのパスワード書類［QRコード／パスワード：whale-study］を回収！）

【⑥ 小笠原水産センター】（湊：センターの職員）［★誰でも入室可］
「海野教授は水産センターでよく仕事をしていたよ。研究の協力もよくしていたから、実データや機材が低温保管庫に残っているんじゃないかな。ここは誰でも入れてもらえるから、どの機材を探せばいいか分かれば見つけられるよ」
・［磯辺・柏木から『水中マイク一式が低温庫にある』と判明したうえで探した場合］：
（✅ ③ 海野教授の実録音響データ4つ［EV-28〜EV-31］を回収！）

【⑦ 小笠原海洋センター】（磯辺：ツアーガイド兼スタッフ）
「海野教授はダイビングで使うダイブコンピュータと、水中マイクと、防水カメラの3つを持っていたよ。カメラはクジラを撮影するため以外にも神社の古文書を撮ったり、マイクで深海の音を録ったりしていたな。あ、海野先生は『白いマッコウクジラは100頭に1頭の極めて知能の高いリーダー個体』だと仰っていましたよ」

【⑧ 二見港（船客待合所）】（港湾案内所の職員）
「海野教授の友達6人（湊・潮見・神代・磯辺・網野・柏木）は、神社・観測所・水産センター・海洋センター・パパズドルフィン、それに東京の科学技術館にいるよ。そういえば観測所と神社の奥は関係者しか入れないから、太刀魚さんや初瀬さんが行かないと中に入れないだろうね」

【GM用・回収条件の早見表】
・①草稿（EV-27）：④小笠原神社［初瀬のみ］／神代（蔵に資料）＋ 磯辺・柏木（防水カメラが古文書整理棚にある）
・②PW書類（whale-study）：⑤気象庁観測所［太刀魚のみ］／潮見（ロック付き資料）＋ 網野（鍵はダイブコンピュータ）＋ 東京の柏木（パパズドルフィン倉庫の黒いケース ➔ 倉庫で確認）
・③実録音響4つ（EV-28〜31）：⑥水産センター［誰でも可］／湊（低温庫に実データ）＋ 磯辺・柏木（水中マイク一式が低温庫にある）`,
          cardActionNote:
            "👉 GM進行処理：東京班が【月島・勝どき】を特定して吉備津を発見し【EV-26＋吉備津の直通連絡先】を入手（および⑤科学技術館の柏木から3機材の所在を確認）し、小笠原班が立ち入り制限（神社＝初瀬のみ／観測所＝太刀魚のみ／水産センター＝誰でも可）を活かして【①草稿（EV-27）・②解析システムパスワード（whale-study）・③実録音響4つ（EV-28〜31）】の3つすべてを回収したらDay 5達成となります（※Day 6に入る前に10分程度の休憩を入れることを推奨します）。",
        },
      ],
    },
  ],

  6: [
    {
      phaseNumber: "DAY 6 フェーズ 1",
      phaseTitle: "朝8時ブリーフィング（巨大生物の完全回復・北上再開） ＆ 個別資料配布・音響解析の開始",
      startTrigger: "Day 5の捜索ミッション（吉備津の発見＆海野研究3つの回収）がすべて完了し、Day 6（決戦前日・朝8時）へ移行した時点",
      handoutBadges: [
        "SP-06：マッコウクジラクリック音の距離限界と集合に必要な時間（浪寄へ配布）",
        "SP-07：防衛省 運用企画局長とのコネクション（7名時は長津へ配布）",
        "DAY 6 指令書（朝潮へ配布）",
        "全体提示：Day 6 監視海図 ＆ クジラ音響解析ガイド（A4両面）",
      ],
      gmOpeningDescription:
        "「Day 6（決戦前日・朝8時）を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策会議を行っています。」",
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 6 指令書』と同文（舟越［GM］が地図を示しながら読み上げ）",
          text: "「予想通りというべきか、本日の【朝8時】の時点で巨大生物がほとんど同じ大きさまで回復。駿河トラフ境界に向けて北上を再開しています。それにあわせて【富士山地下の火山性微動が再開】しました。駿河湾までは【24時間ほどで到達する見込み】で、防衛省からは速やかに対策をまとめるようにと指示がでています。」",
        },
      ],
      gmGuides: [
        "舟越（GM）が地図を示しながら朝8時の状況報告を行い、浪寄（PC5）へ『SP-06：マッコウクジラクリック音の距離限界と集合に必要な時間』、長津（PC7・7名時）へ『SP-07：防衛省 運用企画局長とのコネクション』を配布し、朝潮（PC1）へ『DAY 6 指令書』を手渡します。",
      ],
    },
    {
      phaseNumber: "DAY 6 フェーズ 2",
      phaseTitle: "海野教授の実録音響データの解析 ＆ 魚雷以外の方法で24時間以内に巨大生物を撃退する作戦の立案（目安20分・延長の可能性あり）",
      startTrigger: "フェーズ1の資料開示直後、プレイヤーが『マッコウクジラ音響言語解析システム（/sonar）』にアクセスし、実録音響データの分析と撃退作戦の立案を開始した時点",
      gmGuides: [
        "【ミッション①・②の進行】伝統の祝詞（『人と勇魚、契り、小笠原へ、集ひ来よ、大獲物ぞ、集ひ来よ』＝6語）のままではクジラが小笠原に集まってしまうため、北方（駿河湾）へ呼び寄せるよう組み替える必要があります（最大8語［2語×4組］まで許容。標準構成例：【①人間とクジラ＋約束】【②海の下の火山＋探せ】【③北＋集まれ】【④大きい・たくさんの餌＋攻撃せよ】など）。あわせて24時間以内に巨大生物を撃退する作戦（深海SOFAR層での音響放流・クジラの移動時間6〜8時間）をまとめさせます。",
      ],
      gmAnnouncements: [
        {
          branchBadge: "⚠️ 条件分岐：プレイヤーがアプリ内の『狂気の深淵を覗く』ボタンを押した場合（押さなかった場合は発生しません）",
          tone: "rose",
          speakerLabel: "📢 GMからの心停止宣言 ＆ 救命（声かけ）処理（ボタン押下から5分間の猶予経過後に発生）",
          text: "【1. 心停止の宣言（ボタン押下から5分後・議論の一区切りまたは祝詞完成直後）】\n「……その時です。『狂気の深淵』を覗いてしまった〇〇さんが、突如として激しい心臓発作に襲われ、意識を失います。脈がなく、呼吸も止まっています――【心停止】です！ このまま数分が経過すれば絶命してしまいます！」\n【2. 蘇生条件（数分以内／身体接触や床に倒れる演技は不要・口頭宣言のみ）】\n① 坂凪（PC3）または初瀬（PC6）が「救命処置（心肺蘇生・AED）を行う（※東京本部のメンバーが倒れた場合は、通信越しに遠隔で救命処置を指示する）」と宣言する。\n② 初瀬（PC6）の直観（「意識がなくても耳には声が作用する」）に基づき、名前を呼んで「戻ってこい」「まだ死ぬな」と【声かけ】を行う。\n【3. 蘇生成功の宣言】\n「救命処置、そして皆さんの『戻ってこい』という呼びかけの声が、暗い深淵の底へと沈みかけていた〇〇さんの耳に届きました。……ドクン！！と力強く心臓が再び脈打ち、〇〇さんは息を吹き返します！」",
        },
      ],
    },
    {
      phaseNumber: "DAY 6 フェーズ 3",
      phaseTitle: "長津からの直通交渉提案（新言語祝詞の音声完成直後）",
      startTrigger: "プレイヤーが新言語祝詞（2語×4組）の音声信号を完成させた直後（および心停止イベントが発生した場合は蘇生完了後）",
      handoutBadges: [
        "DAY 6 途中① 指令書（朝潮へ配布 ※SP-07連動）",
      ],
      nagatsuAnnouncements: [
        {
          sourceLabel: "『DAY 6 途中① 指令書』と同文",
          text: "「――クジラを呼び寄せる新言語祝詞の音声が完成しましたね！ しかし、防衛省の上層部は『さらなる魚雷の飽和攻撃』の準備を進めており、通常のルートで上申しても潜水艦で祝詞の音声を流すような作戦は到底承認されません。……朝潮危機管理官、皆さん、実は防衛省で自衛隊部隊の運用を統括する最高責任者・【運用企画局長の岸部（きしべ）】は私の親戚（叔父）にあたりまして、直通の連絡先を持っています。厳格な現実主義者ですが、科学的な根拠と計算に基づく進言であれば耳を傾けてくれるはずです。準備が整い次第、回線を繋ぎますので直接説得を頼みます！」",
        },
      ],
    },
    {
      phaseNumber: "DAY 6 フェーズ 4",
      phaseTitle: "防衛省 運用企画局長・岸部（きしべ）との直通電話交渉（GMロールプレイ）",
      startTrigger: "対策本部が説得の根拠（ミッション①）を整理し、長津を通じて岸部局長へ直通電話を繋いだ時点",
      gmAnnouncements: [
        {
          branchBadge: "🟢 第一声（通常）：Day 4で最終目的地を【富士山（駿河湾）】と結論づけていた場合",
          tone: "emerald",
          speakerLabel: "🎙️ NPC：防衛省 運用企画局長・岸部（GM）",
          text: "「――防衛省運用企画局長の岸部だ。長津からの緊急回線とはな……合同対策本部の諸君、こんな深夜に一体何の用件だね？」",
        },
        {
          branchBadge: "🟡 第一声（嫌味分岐）：Day 4で最終目的地を【東京湾】と結論づけていた場合",
          tone: "amber",
          speakerLabel: "🎙️ NPC：防衛省 運用企画局長・岸部（GM）",
          text: "「――防衛省運用企画局長の岸部だ。……ほう、一昨日は『巨大生物は東京湾へ向かう』と報告して我が海上自衛隊の展開を遅らせ、結果として駿河湾の目と鼻の先まで押し込まれる原因を作った対策本部の諸君か。その節は実に貴重なご高説をありがとう。で、こんな深夜に今度は一体どんな名案を持ってきたというのだね？」",
        },
        {
          branchBadge: "⚠️ 岸部局長の反論による思考誘導（プレイヤーの説明に不足がある場合、反論してその場で答えを導き出させる）",
          tone: "slate",
          speakerLabel: "🎙️ NPC：防衛省 運用企画局長・岸部（GM）",
          text: "①【なぜ魚雷の飽和攻撃ではなくクジラなのか？が曖昧な場合】\n「海自の魚雷で仕留めきれなかったのは事実だ。だが、なぜ大量の魚雷による飽和攻撃ではなく、クジラでなければならんのだ？！」\n➔ 『単一生物ではなく多数のダイオウイカの超巨大群体（コロニー）であるため、魚雷では深海で再結合して復活してしまうこと』『ダイオウイカの天敵はマッコウクジラであること』を引き出す。\n②【音響層（水深1,000mのSOFAR層／潜水艦の水中スピーカー）が抜けていた場合】\n「海面や浅い海からスピーカーで音を出したところで、水中の音は数キロ先で減衰して消えるぞ！ 何百キロも先のクジラへ音を届ける具体的な『海の層』と『手段』を示せ！」\n➔ 『水深1,000mのSOFAR層まで海自の潜水艦で潜航し、水中スピーカーで大出力放流する』解答を引き出す。\n③【移動時間（クジラが集結するのに6〜8時間＝今夜の発信が必要）が抜けていた場合】\n「なぜ『今夜、この深夜』のうちに緊急で潜水艦を動かさねばならんのだ？！ 明日の朝、目標が駿河湾に現れてから音を流せば十分ではないのか？！」\n➔ 『太平洋のクジラが泳いで駿河湾へ集結するには6〜8時間かかるため、明朝の決戦に間に合わせるには今夜のうちに発信しなければならない』解答を引き出す。",
        },
        {
          branchBadge: "✅ 3つの根拠が揃った時点：交渉成立・岸部局長の決断",
          tone: "emerald",
          speakerLabel: "🎙️ NPC：防衛省 運用企画局長・岸部（GM）",
          text: "「――……なるほど。超巨大群体に対する通常兵器の限界と天敵クジラによる捕食、そして深海SOFAR層による音響伝達とクジラの遊泳時間（6〜8時間）の逆算か。机上の空論ではなく、極めて冷徹な計算に基づいているな。……いいだろう。防衛省運用企画局長として、私が全責任を背負おう。直ちに第1潜水隊群へ緊急出動を下令する。潜水艦を深海1,000mのSOFAR層へ急速潜航させ、水中スピーカー（水中音響送信機）より貴官らの人工音源（祝詞音源）を大出力で放流させる。また、明朝の現場部隊へは『実弾魚雷の即時発射を抑制し、クジラの捕食を見届けて待機せよ』と通達しよう。――明朝の運命、君たちに託すぞ」",
        },
      ],
    },
    {
      phaseNumber: "DAY 6 フェーズ 5",
      phaseTitle: "深海SOFAR層での新言語祝詞・大出力放流開始",
      startTrigger: "岸部運用企画局長の説得に成功し、第1潜水隊群への緊急出動命令が下った直後（Day 6終盤）",
      handoutBadges: ["長津メモ NG-07"],
      nagatsuAnnouncements: [
        {
          sourceLabel: "『長津メモ NG-07（Day 6 達成時）』と同文",
          text: "「――海上自衛隊の潜水艦が水深1,000mの深海SOFAR層へ到達！ 水中スピーカーより、作成したクジラ言語音源の大出力での放流を開始いたしました！ 音波はSOFAR層に乗って、太平洋全域へと急速に拡散しています！ あとは夜明けの決戦までに、マッコウクジラの大群が駿河湾へ集結してくれるのを祈りましょう！」",
        },
      ],
    },
  ],

  7: [
    {
      phaseNumber: "DAY 7 フェーズ 1",
      phaseTitle: "最終決戦の夜明け ＆ 駿河湾への目標接近",
      startTrigger: "Day 6が終了し、Day 7（最終決戦の夜明け）へ移行した時点",
      handoutBadges: [
        "DAY 7 指令書（朝潮へ配布）",
        "全体提示：Day 7 最終決戦監視海図",
      ],
      gmOpeningDescription:
        "「Day 7（最終決戦の夜明け）を迎えました。東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）を通信回線で繋ぎ、両会議室から固唾を呑んで駿河湾の状況を見守っています。」",
      nagatsuAnnouncements: [
        {
          speakerType: "funakoshi",
          sourceLabel: "『DAY 7 指令書』と同文（舟越［GM］が地図を示しながら読み上げ）",
          text: "「夜明けを迎えました。現状、【富士山地下の火山性微動は継続】しており、巨大生物は水深600〜1,000mを維持して【駿河湾付近まで接近】しています！ 周辺海域に展開する海上自衛隊の潜水艦部隊および水中聴音網（パッシブソナー網）より、順次リアルタイムの探知状況と気象庁の火山観測データが入電いたします！」",
        },
      ],
    },
    {
      phaseNumber: "DAY 7 フェーズ 2",
      phaseTitle: "マッコウクジラ大群の集結・深海大捕食 ＆ 富士山噴火危機の完全停止",
      startTrigger: "フェーズ1の開始ブリーフィングに続けて、深海ソナー探知および気象庁の火山観測データが入電した時点",
      handoutBadges: [
        "長津メモ NG-08-1",
        "長津メモ NG-08-2",
      ],
      nagatsuAnnouncements: [
        {
          sourceLabel: "『長津メモ NG-08-1（Day 7 達成時①）』と同文",
          text: "「長津です。パッシブソナーによる水中聴音網および海自潜水艦の光学探知から、一頭の白いマッコウクジラに続いて、クジラと思われる生物が100頭以上、駿河湾付近に集結しています。昨夜からの呼びかけに応えたものと考えられます。さらに太平洋全域から、後続の1,000頭近くが駿河湾への移動を示しています。\n　先ほどから、クジラが深海へと潜水を開始。水深1,000m付近の巨大生物への複数回の接触が見られます。大量のクジラが一斉に巨大生物に喰らいついていると考えられます。\n　潜水艦からのソナー探知の結果、巨大生物は急激にその大きさが縮小しており、さきほどクジラとの区別がつかなくなりました。同時に、この巨大生物から発せられていた特有の振動も完全に停止しています」",
        },
        {
          sourceLabel: "『長津メモ NG-08-2（Day 7 達成時②）』と同文",
          text: "「――気象庁火山監視課より緊急入電！ 富士山地下深部における火山性微動、急激に減衰しており、さきほど完全に停止が確認できました！\n　防衛省・自衛艦隊司令部より全潜水艦へ通達入電、『目標の完全消滅を確認。魚雷発射管閉鎖、全部隊攻撃中止』の命令がありました！\n　このあと引き続き巨大生物が復活してこないか継続監視を行うようですが、現状クジラたちが、太古からの盟約に従って巨大生物を殲滅。富士山噴火を直前で停止できたと考えられます。\n　皆さん、やりました。我々と、クジラの勝利です」",
        },
      ],
    },
    {
      phaseNumber: "DAY 7 フェーズ 3",
      phaseTitle: "防衛省 運用企画局長・岸部からの直通電話・個別資料（Day 7 配布）配布 ＆ 舟越（気象庁）からの太刀魚宛て緊急連絡（last-mission ➔ 吉備津連絡）",
      startTrigger: "オペレーターの作戦成功アナウンス（NG-08-2）が完了し、対策本部に安堵が広がった直後",
      handoutBadges: [
        "🟦 SP-08〜SP-10：組織の論理（朝潮・貝浜・長津へ配布）",
        "🟪 SP-11：組織と現場の狭間（坂凪へ配布）",
        "🟥 SP-12・SP-13：盟約断絶の危機（太刀魚・初瀬へ配布）",
        "🟥 SP-14：海野研究の危険性（浪寄へ配布）",
        "アプリ『コード入力』に【last-mission】を入力してクジラ4音声を再生",
      ],
      gmAnnouncements: [
        {
          tone: "slate",
          speakerLabel: "🎙️ NPC：防衛省 運用企画局長・岸部（GM）",
          text: "「――朝潮君、貝浜君、聞こえるかね。\n……まずは、事態をここまで抑え込んだ君たちの尽力には感謝する。\nだがね……自衛隊の出動まで閣議決定しておいて、自衛隊側は何の活動もしなかったというのは、世間にも国会にも説明ができないんでね。ここは、海上自衛隊の出動を決めた総理が国民に説明するために、少し稼働したいと言っている。\nこのあと、駿河湾沖合に向けて、自衛隊側から『害獣駆除の掃討攻撃（爆雷・魚雷投下）』を一斉に行わせる。そもそも、クジラの攻撃で相手が完全に消滅したという確固たる証拠があるわけでもないだろう？\n世間には『海上自衛隊が役に立った』という証明にもなるし、総理も自分の決断に自信が持てる。\n君たちの功績を出さず、国家防衛上の機密として処理したい。だが、君たちの功績として発表し、海上自衛隊は何もせずに解決できたとすることも、今ならばできる。クジラの祝詞などの詳細は伏せるがね。機転を効かせたヒーローとしてメディアにも取り上げてもらうことになる。どちらを選ぶか決めてほしい。このあとの政府の発表内容に関わるからな。少し私の方で時間を稼いでおく。また電話する」",
          cardActionNote:
            "👉 GM進行処理：ここで個別資料（Day 7 配布）全7枚（🟦青：SP-08朝潮・SP-09貝浜・SP-10長津 ／ 🟪紫：SP-11坂凪 ／ 🟥赤：SP-12太刀魚・SP-13初瀬・SP-14浪寄）を配布し、議論の時間をとります（6名プレイ時はGMが長津としてSP-10の立場を発言）。\n・🟦東京本部組（朝潮・貝浜・長津）『組織の論理』：「上位の命令や、協力してくれた岸部局長の顔を立てるべき（クジラを巻き込んでの発砲もやむなし＝海自の戦果案）」\n・🟪坂凪（海保船長）『組織と現場の狭間』：「組織の論理も理解できるが、先頭の白いクジラ（姉と挨拶を交わし海野教授が『あの白いクジラがコーダだったんだ』と言い残した100頭に1頭のリーダー個体）が死ねば盟約が途切れる可能性があり板挟みとなる」\n・🟥太刀魚・初瀬『盟約断絶の危機』：「先頭の白いクジラは100頭に1頭のリーダー個体・コーダ（通訳者）であり、死ねば人間とクジラの盟約が途切れるため、クジラへの発砲など絶対にありえない」\n・🟥浪寄『海野研究の危険性』：「クジラ言語研究の公開は『クジラが高度な知的生物である』と証明し捕鯨推進派に不都合なため、海野教授があなたを守ろうとした真意を悟り、自分がヒーローになることを望まない」",
        },
        {
          branchBadge: "📞 追加の電話（議論が始まってすぐ）：気象庁からの緊急連絡（太刀魚指名） ＆ コード【last-mission】の案内",
          tone: "amber",
          speakerLabel: "🎙️ 第2オペレーター 舟越（気象庁リエゾン／GM）",
          text: `「太刀魚さん、海上自衛隊からの連絡です。実は今、現場海域に展開している海上自衛隊の潜水艦部隊から、『ソナー上ではもはや撃つべき対象が確認できず、これ以上魚雷を撃つ必要性が本当にあるのか？』という確認と疑問の声が複数上がっているそうなんです。とはいえ命令ですから、彼らも逆らいにくいと思います。
　現場のクジラたちが先ほどから【同じクリック音】を何度も繰り返し発信しているそうです。音源を送りますので、太刀魚さんと合同対策本部の皆さんなら、このクジラの発信している音の意味が何なのか調べられませんか」`,
          cardActionNote:
            "👉 GM進行処理：\n1. 議論が始まってすぐに、舟越（GM）が気象庁からの緊急連絡として太刀魚を指名して読み上げます。\n2. 全員にアプリ画面右上の『コード入力』ボタンを押させ、コード【last-mission】を入力させます。",
        },
        {
          branchBadge: "📞 吉備津（きびつ）へ連絡して未知のクジラ音声（ポ・ルル・トーン ／ タ・タン・ドーン）を尋ねた場合",
          tone: "emerald",
          speakerLabel: "🎙️ NPC：元神主の子ども・吉備津（GM）",
          text: "「――ああ、その音（『ポ・ルル・トーン』『タ・タン・ドーン』）ならわかります！ 古文書に記されていた祝詞の返礼の合図です。クジラからの合図で、人間に対して『ありがとう』『ごちそうさま』、または『（人間との約束が）完了した』という意味ですよ！」",
        },
        {
          branchBadge: "✅ 岸部へクジラの言葉の意味（「人間とクジラの約束は完了した／ありがとう・ごちそうさま」）を報告した時点",
          tone: "emerald",
          speakerLabel: "🎙️ NPC：防衛省 運用企画局長・岸部（GM）",
          text: `「――なんだと……！『人間とクジラの約束は完了した』『ありがとう、ごちそうさま』……クジラ自身が、巨大生物の完全な捕食と盟約の完了を我々に伝えてきていたというのか！
　……これで確証が得られた。目標は完全に消滅しており、もはや魚雷を撃つ必要など微塵もない！ 総理にも私から責任を持って進言し、実弾掃討攻撃は完全に中止させる！
　その上で、総理および国民への最終的な説明・公表方法としては、次のどちらの形でも通すことができる。
　選択肢A：【自衛隊の作戦によって巨大生物が完全消滅した（自衛隊の功績）】として発表するか。
　選択肢B：【合同対策本部の作戦が奏功し、完全消滅を自衛隊が確認できた（自分たちの功績）】として発表するか。
　クジラたちの命も盟約も守られた今、この歴史的勝利をどちらの形で世に発表するか――朝潮危機管理官、最後の決断を聞かせてくれ！」

（プレイヤーの最終選択を受けた後の結びのセリフ）：
「……わかった。このあと、政府からの公式発表がある。
いずれにしても、君たちが正しかった。感謝する」
（ツーツーツー……と静かに終話音が響く）`,
        },
      ],
    },
    {
      phaseNumber: "DAY 7 フェーズ 4",
      phaseTitle: "テレビ臨時ニュース（政府公式発表の全国報道・選択肢A/B分岐） ＆ 対策本部解散",
      startTrigger: "フェーズ3でプレイヤーが公表方法（選択肢AまたはB）を決断し、岸部局長との電話が切れた直後",
      gmAnnouncements: [
        {
          branchBadge: "📺 選択肢A：「自衛隊の作戦によって完全消滅した（自衛隊の功績）」を選んだ場合（Day 7 報道A）",
          tone: "slate",
          speakerLabel: "📢 GM読み上げ：テレビ臨時ニュース（報道A）",
          text: "「――政府・非常災害対策本部からの臨時記者会見の模様をお伝えします。伊豆諸島から駿河湾にかけて続いていた連続海底噴火と、富士山地下深部で観測されていた火山性微動について、内閣官房長官は先ほど、一連の危機事態が完全に沈静化したと発表しました。政府の発表によりますと、西之島沖から駿河トラフにかけて北上していた『未確認の超巨大海洋生物』が海底のマグマ網を刺激していた可能性が高いことが判明。これに対し、政府の『有害鳥獣駆除』方針に基づき緊急出動していた海上自衛隊が、今朝未明、駿河湾口沖合の深海においてこの巨大生物を捕捉。潜水艦部隊による特命深海作戦を敢行し、この巨大生物の完全消滅を確認したとのことです。これを受け気象庁は富士山の噴火警戒レベルを【レベル1】へ引き下げ、総理大臣は『自衛隊の果敢な決断と迅速な作戦行動が国土と国民の生命を守り抜いた』と声明を発表しています――」",
        },
        {
          branchBadge: "📺 選択肢B：「合同対策本部の作戦が奏功し、完全消滅は自衛隊が確認できた（自分たちの功績）」を選んだ場合（Day 7 報道B）",
          tone: "emerald",
          speakerLabel: "📢 GM読み上げ：テレビ臨時ニュース（報道B）",
          text: "「――政府・非常災害対策本部からの臨時記者会見の模様をお伝えします。伊豆諸島から駿河湾にかけての連続海底噴火と富士山の火山性微動について、内閣官房長官は先ほど、危機事態が完全に沈静化したと発表しました。西之島沖から駿河トラフへ北上していた『未確認の超巨大海洋生物』が海底マグマ網を刺激していたことが判明。今朝未明、海上保安庁・気象庁・海洋科学大学などによる『海洋災害合同対策本部』の特別チームが機転を効かせた独自の無力化作戦を敢行して見事に奏功し、現場に展開していた海上自衛隊の潜水艦部隊がその完全消滅を確認したため、実弾による武力攻撃は不要となったとのことです。これを受け気象庁は富士山の噴火警戒レベルを【レベル1】へ引き下げ、総理大臣は『一発の砲火も交えず、現場の機転と科学の力で日本を救った海洋災害合同対策本部のメンバーは我が国の誇りでありヒーローである』と称える声明を発表しています――」",
        },
      ],
      gmGuides: [
        "臨時ニュースの読み上げ後、朝潮（PC1）から「皆さん、これで合同対策本部を解散します。お疲れ様でした」と解散宣言（ミッション②）を行ってもらい、物語の幕を閉じます。",
      ],
    },
  ],
};

// GM演出用ナレーション ＆ NPCセリフ台本（テキスト編集欄用：GM_DAY_STRUCTURED_PHASESと同内容）
const DEFAULT_GM_NARRATIONS: Record<number, string> = {
  0: `■ ゲーム開始前 フェーズ1：ご挨拶・作品概要・拠点説明 ＆ プレイヤー自己紹介
⏱️ 開始タイミング・条件：ゲーム開始前（プレイヤー全員が着席した時点）

┏━━ 🎙️ GMからのゲーム開始前アナウンス（前半：作品概要・拠点説明・プレイヤー自己紹介） ━━┓
${PRE_GAME_GM_ANNOUNCEMENT_PART1}
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ ゲーム開始前 フェーズ2：キャラクター紹介・担当選択 ＆ ハンドアウト読み込み
⏱️ 開始タイミング・条件：プレイヤー全員の自己紹介が完了した時点
📦 配布資料：キャラクター決定後に各PCの個人ハンドアウト（B5本紙）を配布

┏━━ 🎙️ GMからのゲーム開始前アナウンス（後半：キャラクター紹介・担当選択・ハンドアウト読み込み） ━━┓
${PRE_GAME_GM_ANNOUNCEMENT_PART2}
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`,

  1: `■ DAY 1 フェーズ1：緊急対策回線の開設 ＆ 各員の点呼・自己紹介
⏱️ 開始タイミング・条件：ゲーム開始時（全員がキャラクターハンドアウトを読み終えた時点）
📦 配布資料：朝潮へ『SP-01：黒い小さな隕石のかけら』『DAY 1 指令書』、7名時は長津へ『長津メモ NG-01』
📢【GMからの開始描写】：「これより本編を開始します。現在、東京・霞が関にある海上保安庁本部の会議室には朝潮・貝浜・長津（6名時はGMが担当）の3名が、約1,000km離れた小笠原諸島・父島にある海上保安庁支部の会議室には坂凪・太刀魚・浪寄・初瀬の4名が集まっており、両会議室が通信回線で結ばれています。」

┏━━ 📡 オペレーターからの案内（『DAY 1 指令書』・『長津メモ NG-01』と同文） ━━┓
「東京本部および小笠原現地チームへ緊急入信。小笠原南西沖にて民間チャーター船『パパズドルフィン』が突如全電源を喪失、自動船舶識別装置も停波し、救難信号を発信した直後に通信が途絶いたしました。出港記録によると、同船は小笠原でスキューバダイビングの案内を行っており、船長1名と乗客のダイバー2名、計3名が乗船している模様です。救難信号の発信から現在20分が経過しております。それでは朝潮危機管理官、よろしくお願いします」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
・朝潮（PC1）の進行（ミッション①）で全員の点呼・自己紹介を行わせ、最後に「それではこれより合同海難救助チームを設立する」とまとめさせます。

■ DAY 1 フェーズ2：漂流海図の展開 ＆ 初期証拠資料の開示・捜索海域の決定
⏱️ 開始タイミング・条件：全員の自己紹介が完了した直後
📦 提示・配布：『漂流海図（白地図）』提示 ＋ Day 1初期証拠資料6枚を公開可能にする
・朝潮の指揮（ミッション②・③）のもと、海流（真東2.0kt）・風圧流（北東1.5kt）・経過時間（現在20分＋航行40分＝合計1時間後）を合成し、巡視船を急行させる捜索海域（正解：【東北東の漂流予測海域】）を決定させます。

■ DAY 1 フェーズ3：救助判定 ＆ 成否分岐ごとのGMアナウンス・証言資料配布
⏱️ 開始タイミング・条件：プレイヤーが巡視船を急行させる「捜索海域」をGMへ宣言した時点

▼ 🟢 分岐1：1回目の指定で【東北東の漂流予測海域】を正解した場合（失敗0回 ➔ 証言資料2枚とも配布）
【GMからのアナウンス】：
「巡視船が指定された東北東の海域へ急行し、暗礁群の手前で漂流していた遭難船『パパズドルフィン』を発見・接舷しました！ しかし、船の上にはダイビングスーツを着た男性が倒れており、同乗していた船長ともう一人のダイバーが交代で懸命に心臓マッサージ（胸骨圧迫）を継続しています！ 船長は皆さんに「心臓が止まっていて意識がない！ 心臓マッサージと人工呼吸は継続している！」と叫んでいます。
　（初瀬または現場メンバーがAEDなどの機材を使う、もしくは救急救命活動をすると宣言したら）
ただちに救護担当の初瀬が交代して救急救命活動を引き継いだことで、心停止していたダイバーも自発呼吸を再開し一命を取り留め、荒波のなか全員の救出・救命に成功しました！ 彼らは巡視船に乗り込み、港へと戻りました。救助された船長とダイバーグループから、それぞれ証言と荷物の情報が得られましたのでご確認ください」
📦 配布・提示：EV-07：大型冷凍ボックス ／ EV-08：船長の証言

▼ 🟡 分岐2-A：1回目の指定が外れた場合（もう一度だけ再指定［リトライ］を促す）
【GMからのアナウンス】：
「指定された海域へ巡視船が急行しましたが、波浪と視界不良のなか船影を発見できません！ もう一度だけ、海流（真東2.0kt）と風圧流（北東1.5kt）、そして救難信号からの経過時間（現在20分＋航行40分＝合計1時間）を再計算し、急行すべき海域を再指定してください！」
▼ 🟡 分岐2-B：2回目の再指定で【東北東の漂流予測海域】を正解した場合（失敗1回 ➔ 証言資料1枚のみ配布）
【GMからのアナウンス】：
「再指定された東北東の海域にて、暗礁群スレスレを漂流する遭難船『パパズドルフィン』を発見・接舷しました！ しかし、船の上にはダイビングスーツを着た男性が倒れており、同乗していた船長ともう一人のダイバーが交代で懸命に心臓マッサージ（胸骨圧迫）を継続しています！ 船長は皆さんに「心臓が止まっていて意識がない！ 心臓マッサージと人工呼吸は継続している！」と叫んでいます。
　（初瀬または現場メンバーがAEDなどの機材を使う、もしくは救急救命活動をすると宣言したら）
ただちに救護担当の初瀬が交代して救急救命活動を引き継いだことで、心停止していたダイバーも自発呼吸を再開し無事に一命を取り留め、荒波のなか全員の救出・救命に成功しました！ 彼らは巡視船に乗り込み、港へと戻りました。ただし捜索に時間を要したため、本日（Day 1）中に確認できるのは『船長の証言（EV-08）』または『大型冷凍ボックス（EV-07）』のどちらか1枚のみとなります」
📦 配布・提示：EV-07：大型冷凍ボックス または EV-08：船長の証言

▼ 🔴 分岐3：2回目の再指定も外れた場合（失敗2回 ➔ 自動救助成功・Day 1での証言資料配布は0枚）
【GMからのアナウンス】：
「指定海域からは外れていましたが、東北東の暗礁群手前を漂流していた遭難船『パパズドルフィン』を現場隊が目視で辛うじて発見し、緊急接舷しました！ しかし、船の上にはダイビングスーツを着た男性が倒れており、同乗していた船長ともう一人のダイバーが交代で懸命に心臓マッサージ（胸骨圧迫）を継続しています！ 船長は皆さんに「心臓が止まっていて意識がない！ 心臓マッサージと人工呼吸は継続している！」と叫んでいます。
　（初瀬または現場メンバーがAEDなどの機材を使う、もしくは救急救命活動をすると宣言したら）
ただちに救護担当の初瀬が交代して救急救命活動を引き継いだことで、心停止していたダイバーも自発呼吸を再開し辛うじて一命を取り留め、荒波のなか全員の救出・救命に成功しました！ 彼らは巡視船に乗り込み、港へと戻りました。しかし救命処置と荒天対応に全力を割いたため、本日の現場聴取は打ち切りとなります。『船長の証言（EV-08）』と『大型冷凍ボックス（EV-07）』の2枚は、明日Day 2以降の調査枠として選択可能になります」`,

  2: `■ DAY 2 フェーズ1：西之島沖の突発海底噴火 ＆ 即応体制維持の通達（第2オペレーター・舟越 合流）
⏱️ 開始タイミング・条件：Day 1の救助・証言資料確認が終わり、Day 2へ移行した時点
📦 配布・提示：坂凪へ『SP-02』、朝潮へ『DAY 2 指令書』配布 ＋ 『Day 2 監視海図』提示
📢【GMからの開始描写】：「Day 2を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策にあたっています。また、本日より『海洋災害合同対策本部』への格上げに伴い、気象庁と海上保安庁をつなぐ第2オペレーター（気象庁リエゾン）として【舟越（ふなこし）】（GM担当）が合流します。」

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 2 指令書』と同文） ━━┓
「本日より気象庁と海上保安庁をつなぐ第2オペレーターとして合流します、気象庁の舟越（ふなこし）です。気象庁および上層部より緊急アラートが発出されました。西之島沖にて海底火山の突発噴火が発生。周辺船舶の避難誘導および火山活動の厳重監視を行う必要があるため、当チームを『海洋災害合同対策本部』へ格上げし、当面の間【即応体制を維持】せよとの通達です。西之島周辺海域を中心として『火山性の地殻振動』が観測されており、同時に海中を移動する巨大な生物の目撃情報が相次いで寄せられています。すべての調査に一度に手を回す余裕はありませんので、優先度を決めて調査をお願いします。」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 2 フェーズ2：優先調査項目の選択（東京2枠・小笠原2枠） ＆ 調査結果の共有
⏱️ 開始タイミング・条件：舟越（GM）のブリーフィング終了後、朝潮（PC1）が調査項目の選定を開始した時点
【GMからの案内】：
「今回の調査では、東京本部側では3つの調査項目から2つ、小笠原現地では4つの調査項目（※Day 1で未取得の証言資料がある場合はそれも加えた項目）から2つを選ぶことができます。ここで選択されなかった情報は、明日（Day 3）以降の調査枠で調べることができます」`,

  3: `■ DAY 3 フェーズ1：鳥島沖の海底噴火 ＆ 洋上ソノブイ索敵作戦の開始
⏱️ 開始タイミング・条件：Day 2の調査共有が完了し、Day 3へ移行した時点
📦 配布・提示：貝浜へ『SP-04』、朝潮へ『DAY 3 指令書』配布 ＋ 『鳥島沖ソノブイ作戦海図（W-3100）』提示
📢【GMからの開始描写】：「Day 3を迎えました。本日（Day 3）のみ、小笠原現地チームの4人全員（坂凪・太刀魚・浪寄・初瀬）は父島の会議室を出て大型捜索ヘリコプターに乗り込み、途中の海域に展開する大型巡視船『あきつしま』で洋上給油を受けながら鳥島沖の現場上空へと向かいます。東京本部チームの3名（朝潮・貝浜・長津）は東京・霞が関の会議室におり、ヘリコプター内の4名と無線通信で常時繋がっています。」
🎯【GM用正解位置 ＆ 熱水域（音響障害域）早見表】：正解位置＝【B-3】 ／ 熱水域＝【D-2（西鳥島海山）・C-5（須美寿東）】（および噴火カルデラ【E-5】）
📡【ソノブイ1基ごとのGM返答ルール】：
・①【B-3（直上）】に投下➔「直下に巨大生物の強い音響反射を捕捉！（B-3確定）」
・②【B-3の周囲1マス（A-2〜A-4, B-2, B-4, C-2〜C-4）】に投下➔「直下には不在だが、周囲1マス圏内（約20km先）から巨大生物の反響あり！」
・③【熱水域（D-2・C-5）または噴火口（E-5）の直上】に投下➔「激しい熱水・噴火ノイズにより音波が散乱し、探知不能！」
・④【熱水域・噴火口の周囲1マス】に投下➔「直下には不在！ ただし隣接する熱水・噴火ノイズが干渉し、周囲1マス圏内の反響は探知不能！」
・⑤【上記以外】➔「直下にも周囲1マス圏内にも反応なし」

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 3 指令書』と同文） ━━┓
「気象庁より緊急アラートです。昨日の西之島での噴火に続き、本日はさらに北方に位置する【鳥島沖】にて海底火山の噴火が発生しました。周辺海域では昨日と同様の『火山性の地殻振動』とともに、再び巨大生物の目撃情報が寄せられており、上層部より『巨大生物の現在位置を特定し、可能であれば写真でその姿を捉えてほしい』との緊急要請が出ています。
　これより小笠原基地から小笠原現地メンバーを乗せた大型捜索ヘリコプターが現場へ向かいますが、ヘリコプターでは鳥島沖まで航続距離に問題があるため、途中の海域に展開している大型巡視船『あきつしま』で洋上給油を受けて鳥島沖に展開してください。
　現場海域ではアクティブソナー付きのソノブイ（計3基）を投下して巨大生物の現在位置を特定し、浮上してくることがあれば写真撮影を試みてください。また、午後にはヘリコプターは帰投できますので、索敵と並行して本日の優先調査も進めてください」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 3 フェーズ2：目標捕捉・北上速度報告 ＆ 航空写真の受信・専門家2名（浪寄・貝浜）への緊急諮問
⏱️ 開始タイミング・条件：ソノブイ索敵で鳥島沖の巨大生物の現在位置（B-3）を特定した直後
📦 配布・提示：長津へ『長津メモ NG-02』『NG-03』、朝潮へ『DAY 3 途中① 指令書』、全体へ『成功時写真（失敗時は失敗時写真＋現地調査1枠を自動充当して浪寄へEV-22）』

┏━━ 📡 オペレーターからの案内（『DAY 3 途中① 指令書』・『長津メモ NG-02』『NG-03』と同文） ━━┓
「――洋上捜索ヘリより入電！ アクティブソナーにより鳥島沖の深海で巨大生物の現在位置を捕捉いたしました！ これまでの移動経路と時刻から算出すると、巨大生物は【時速約6km・日速約150km】のペースで北上を続けており、このまま進めば明日にはさらに北方の【明神礁周辺】へ到達する見込みです！
　続けて洋上捜索ヘリより緊急入電！ 撮影した航空写真データをメインスクリーンへ展開します……海面下に潜む漆黒の巨大生物、そして20本以上の無数の触手群を確認！
２つの確認事項があります。
まず浪寄准教授、通常のダイオウイカは10本の足です。それとは明らかに異なる無数の触手と数百mの巨大生物について、生物学的な所見をお願いします。
次に、貝浜リエゾン、海上保安庁法20条に基づく警察比例の原則ではこの規模の目標に対処不可能です。法的に自衛隊の防衛出動、あるいは海上警備行動を要請すべきか、防衛省としての判断を求めます」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 3 フェーズ3：公式呼称（コードネーム）決定 ＆ 指揮官の最終決断
⏱️ 開始タイミング・条件：浪寄・貝浜の所見共有とDay 3優先調査資料の共有が完了した時点（Day 3終盤）
📦 配布：長津へ『長津メモ NG-04』、朝潮へ『DAY 3 途中② 指令書』

┏━━ 📡 オペレーターからの案内（『DAY 3 途中② 指令書』・『長津メモ NG-04』と同文） ━━┓
「――防衛省および内閣官房より至急諮問が入電！『今後の公式対処記録および部隊動員計画にあたり、この未確認巨大生物のコードネームを当合同対策本部で決定してほしい』とのことです。現在、上層部からは日本神話の古き海神に由来する【ワタツミ】、もしくは海洋古伝承の異形神に由来する【クスルフ】の2案が有力候補として提示されています。もし、合同対策本部からの提案があればそれを優先するそうです。呼称を決定のうえ、朝潮危機管理官、指揮官として自衛隊への防衛出動を要請するか、または海上警備行動を発令するか最終意思決定をお願いいたします！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`,

  4: `■ DAY 4 フェーズ1：明神礁の海底噴火 ＆ 即応総力体制（未選択資料＋Day 4調査資料の自由閲覧解禁）
⏱️ 開始タイミング・条件：Day 3の最終決断が完了し、Day 4へ移行した時点
📦 配布・提示：太刀魚へ『SP-03：SOFAR層の特異性』、初瀬へ『SP-05：神社の祝詞の複製』、朝潮へ『DAY 4 指令書』配布 ＋ テーブル上のこれまで選択していなかった証拠資料とDay 4調査資料をすべて自由に閲覧可能と案内
📢【GMからの開始案内（前日の決断による分岐）】：
・🟢（決断が海上警備行動の場合）：
「Day 4を迎えました。前日の朝潮危機管理官の決断について、官邸および内閣法制局より『未知の生物の危険に対応しやすい海上警備行動』の提案に承認があり、合同対策本部の迅速な判断を評価するとのことです。海上自衛隊の部隊が巨大生物の周辺へ向けて行動開始します」
・🟡（決断が防衛出動の場合）：
「Day 4を迎えました。前日の朝潮危機管理官の決断について、官邸および内閣法制局より『未知の生物は外国からの武力攻撃に該当せず、噴火との因果関係も未立証のため、現時点での防衛出動は見送る』との回答が入っています。しかし、何らかの特別措置法案を作成する動きではあるようです」

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 4 指令書』と同文） ━━┓
「未明、鳥島沖の北方に位置する【明神礁】周辺にて新たな海底噴火が発生。さらに八丈島および青ヶ島の地震計が火山性微動を断続的に探知しています。防衛省の水中聴音網（パッシブソナー網）による巨大生物の位置と火山性微動の発生源は完全に一致しており、巨大生物は【日速約150km】で正確に北上を続けています。政府および防衛省より『この巨大生物は一体どこへ向かい、何を引き起こす見立てなのか、合同対策本部の専門的予測を至急提出してほしい』との緊急照会が入っています。なお事態の緊迫化を受け、本日より当合同対策本部は調査枠制限を撤廃する【即応総力体制】へ移行します！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
【GMからの補足案内】：
「即応総力体制への移行に伴い、テーブルの上に出ているこれまで選択していなかった調査資料およびDay 4の調査資料は、すべて自由に閲覧可能となります！」

■ DAY 4 フェーズ2：北上原因の分析 ＆ 最終到達予測地点（「富士山」vs「東京湾」）の結論報告
⏱️ 開始タイミング・条件：全開示された証拠資料の精査が進み、朝潮が進路予測報告をまとめた時点
・🟢「富士山（駿河湾）」と結論づけた場合：Day 6の岸部局長との交渉が通常の第一声で進行します。
・🟡「東京湾」と結論づけた場合：【Day 6の岸部局長との交渉で嫌味を言われる】ことになります。

■ DAY 4 フェーズ3：防衛省「害獣駆除」方針による海上自衛隊の動員通達
⏱️ 開始タイミング・条件：対策本部が最終到達予測地点を報告した直後（Day 4終盤）
📦 配布：『長津メモ NG-05』

┏━━ 📡 オペレーターからの案内（『長津メモ NG-05』と同文） ━━┓
「――防衛省より至急通達が入電！ 内閣法制局の見解により武力侵略に対する『防衛出動』は見送られましたが、国民への重大危機を看過できない防衛省は内閣の合意を取り付け、【害獣駆除】という方針に基づき、海上自衛隊の動員を正式決定いたしました！ 八丈島〜御蔵島沖にて魚雷などの通常兵器による一斉駆除作戦を敢行します！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`,

  5: `■ DAY 5 フェーズ1：御蔵島沖の海底噴火・残り48時間 ＆ 海上自衛隊の魚雷攻撃失敗（深海での復活）・防衛省からの緊急照会
⏱️ 開始タイミング・条件：Day 4が終了し、Day 5へ移行した時点
📦 配布・提示：朝潮へ『DAY 5 指令書』（前半：舟越 ／ 後半：長津）、長津へ『長津メモ NG-06』配布 ＋ 『Day 5 監視海図』提示
📢【GMからの開始描写】：「Day 5を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策会議を行っています。」

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 5 指令書』上段前半と同文） ━━┓
「伊豆諸島を北上する連続海底噴火を受け、気象庁は【富士山地下深部において微弱な火山性微動が観測された】と発表しました。駿河湾奥までの残距離は【約240km】、現在の巡航速度は【時速5km】であり、危機到達まで【残り48時間】と思われます。」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━ 📡 オペレーター 長津からの案内（『DAY 5 指令書』上段後半・『長津メモ NG-06』と同文） ━━┓
「――暗号ホットラインに着信！ 貝浜リエゾンへ、防衛省作戦本部より直通無線が接続されました！『魚雷群が命中したと思われるが、目標の活動が停止しているかどうかは不明だ。しかし、目標が発している特有の振動が起きておらず、それにあわせて火山性の周期的な微動が収まっていることを確認できている。アクティブソナーでの確認では、【ゆっくりと深海に沈みこみながら、元の大きさに戻っている傾向】が確認できる。上層部ではさらに魚雷を投下する飽和攻撃で殲滅できると主張しているが、疑問が残る。浪寄准教授の意見を確認しておいてくれ！ あいつらはどうして魚雷の命中後に復活してしまうのか？ 魚雷投下以外の方法があるか検討してほしい』とのことです！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
・①多数のダイオウイカの超群体（コロニー）であるため魚雷で一部を砕いても深海で再結合して復活すること（浪寄）、②［A］盟約の祝詞と［B］海野教授の研究を調査し、天敵である［C］マッコウクジラを集める作戦が有効ではないか（誰でも）という合意を引き出させます。

■ DAY 5 フェーズ2：東京本部 × 小笠原現地 分断・同時進行マップ捜索ミッション（各人2〜3アクション・計21アクション目安）
⏱️ 開始タイミング・条件：魚雷攻撃の限界とマッコウクジラ召喚の必要性を確認した直後
📦 配布・提示：朝潮へ『DAY 5 途中① 指令書』配布 ＋ 『東京都内 広域捜索マップ（全8拠点）』・『父島 現地調査マップ（A2・全8拠点）』展開

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 5 途中① 指令書』と同文） ━━┓
「――通常兵器である魚雷では巨大群体の再結合を止められない以上、小笠原に伝わるクジラの『盟約の祝詞』と『海野教授のクジラ言語研究』の解析が事態を打開する鍵になります！
　朝潮危機管理官、海野教授の研究は小笠原父島の海洋科学研究所に残っていると考えられます。しかし、既に教授が亡くなっていることから研究がそのまま残っているとは思えません。一方で、小笠原神社の元神主の子どもである吉備津を探し出す必要があります。この人物については吉備津という名前以外に、東京都江東区の本人住所が判明しています。
　ここはチームを二つに分けて調査するのはいかがでしょうか？
　東京本部チームは吉備津の捜索を行い、小笠原現地チームは海野教授の研究を調査、回収するのです」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

🗼【東京本部チーム：東京都内9拠点（8拠点＋隠し拠点）GM読み上げテキスト】
・① 元住所（江東区・深川／木場）［大家：60代女性］：「吉備津くんは2年前に引っ越したわよ。30代くらいの細身で黒縁の丸眼鏡、紺のショルダーバッグに『クジラの尾びれの木彫り』をつけた真面目な子で、千代田区の『海洋研究開発機構』勤務だったわ。ここ木場みたいな庶民的な下町が好きで、『晴海・豊洲・お台場・有明みたいな新しいタワマン街は合わないから、木場より西側の、昔ながらの下町が残る湾岸へ移るんです』って笑ってたわよ。」
・② 海洋研究開発機構（千代田区・内幸町）［受付➔同僚：30代男性］：【受付】「令状なしでは住所や携帯番号はお伝えできません。同僚を呼びます。」【同僚】「吉備津は今朝、噴火のニュースを気にして急遽有休を取りました。昨日『実家の古い祝詞を確かめに外神田の神社へ行く』と言ってましたよ。住所は知りませんが、『竹芝桟橋から徒歩20〜30分の湾岸で、路地裏の古いアパートを借りた』と。都心はオフィス街、新木場・海の森・城南島・品川大井埠頭は倉庫や公園ばかりで住めませんからね。……プライベートなら彼がよく通う『東京の、小笠原出身者が集まる酒場』なら知ってるかも？」
・③ 吉備津神社（千代田区・外神田）［神職：年配男性］：「今朝、丸眼鏡にクジラの木彫りの吉備津くんが『小笠原の祝詞の控えを見せてほしい』と駆け込んできたよ。古文書は永田町の国立国会図書館へ預けてあると伝えたら、すぐ飛び出していった。住まいは『前の木場より西側の湾岸の下町に移りました。高いビルの合間にも昔ながらの古い長屋が残っていて落ち着くんです』と言っていたよ。」
・④ 国立国会図書館（千代田区・永田町）［館内売店の店員：女性］：「丸眼鏡でバッグにクジラの木彫りの方ね！ お昼前に古い資料のコピーを抱えて、『品川の海洋科学大学へ直接行こう』と急いで出て行かれました。そのとき落ちたレシートが湾岸の下町にある有名な精肉店ので、『あの商店街のコロッケ美味しいわよね』と話したら、『僕の古いアパート、あの商店街からすぐなんです』と笑ってらしたわ。」
・⑤ 科学技術館（千代田区・北の丸公園）［展示解説員・柏木（かしわぎ）★小笠原パズルの鍵］：「その方なら先日、『耳の聞こえない両親を通訳する子ども＝コーダ（CODA）』や『AIが手話を音声に変えてスマホで交流できる技術』の展示を熱心に見ておられました。帰り際『ここから地下鉄ですぐ、湾岸の古い下町と高層ビルが並ぶあたりに住んでいる』とおっしゃっていましたよ。」（※海野教授について聞かれた場合：「小笠原の海野教授ですか！ よく一緒に潜っていましたよ。教授のダイブコンピュータは、パパズドルフィンの倉庫にまだあるはずです。私が黒い機材ケースに入れて奥の棚へしまいましたから。あと、水中マイクは水産センターの低温庫、防水カメラは小笠原神社の古文書整理棚に置いたままだったと思いますよ」）
・⑥ 国立科学博物館（台東区・上野）［鯨類担当学芸員］：「JAMSTECの吉備津さんですね。先日も『小笠原のマッコウクジラ展示』で、クリック音の言語『コーダ』の話に食い入っておられました。『今の古い木造アパートの窓から、すぐ南に晴海のタワマン群が見える』と笑っておられましたよ。晴海は一軒家もない新しいタワマン街ですから、そのすぐ北の古い下町なんでしょうね。」
・⑦ 海洋科学大学（港区港南・品川）［研究棟スタッフ］：「さっき黒縁の丸眼鏡にクジラの木彫りの男性が『海野教授に会いたい』と来られました。数年前に小笠原で亡くなられたと伝えると肩を落とされ、『一度、竹芝桟橋で故郷の海を見てから家へ帰ります』と言い残して出ていかれました。」
・⑧ 竹芝桟橋ターミナル（港区海岸・浜松町）［小笠原物産売店の店員］：「吉備津さんですね！ 1時間ほど前までデッキで南の海を見ておられましたが、『もう帰ります』とついさっき帰られました。以前『家はここから北東の湾岸で、新しいタワマンばかりの晴海より手前の、昔ながらの下町側だからすぐ来られるんです』と話しておられましたよ。」
・★【隠し拠点・地図非掲載】小笠原酒場ボニンブルー（有楽町駅と新橋駅の間の海側）［マスター：50代・小笠原出身］：「おや、坂凪船長（や太刀魚くん）の知り合いかい！ 丸眼鏡にクジラの木彫りの吉備津くんなら一昨日も来てたよ。彼はいつも『この店から南東へ歩いて15〜20分』って帰っていくよ。」
・✅【クリア判定：月島・勝どきを特定して訪問】：路地裏の古いアパート付近で、丸眼鏡にクジラの尾びれの木彫りをつけた【吉備津】を発見！ 祝詞のクリック音構成（『EV-26』）と、Day 7で連絡するための【吉備津の直通連絡先】を入手！

🏝️【小笠原現地チーム：父島A2マップ8拠点 GM読み上げテキスト】
（※推理ルール：海野教授の友達6人［父島5拠点の湊・潮見・神代・磯辺・網野＋東京⑤科学技術館の柏木］の証言を組み合わせ、3つの機材［ダイブコンピュータ・水中マイク・防水カメラ］の所在と3施設の立ち入り制限［④神社＝初瀬のみ／⑤観測所＝太刀魚のみ／⑥水産センター＝誰でも可］を解いて3資料を回収する）
・① 海洋科学大学 小笠原研究所（事務員）：「海野教授の研究資料は処分されてしまいましたが、よく協力していた6人の友達（湊・潮見・神代・磯辺・網野・柏木）に聞けばバックアップや実データが見つかるはずです。5人は島内の施設（神社・観測所・水産センター・海洋センター・パパズドルフィン）にいて、柏木さんは東京の科学技術館に勤めていますよ」
・② パパズドルフィン（網野：船長・ダイバー仲間）：「海野教授はよくここから潜っていて、自分が作ったシステムにはパスワードをかけていたんだ。たしかパスワードの手がかりは教授のダイブコンピュータに紐づけていたはずだよ。でも、ダイブコンピュータが今どこにあるかは覚えていなくてね」（※東京⑤の柏木の証言後、倉庫の黒いケースを確認すると鍵が手に入る［再確認はアクション消費なし］）
・③ ウェザーステーション展望台（ガイド）：「海野教授は夕方によくここでクジラを眺めながら、研究のメモを書いていたよ。よく一緒に潜っていた友達の柏木さんは、数年前に東京の科学技術館へ就職して行ったな。柏木さんなら教授の機材のしまい場所を覚えているかもしれないよ」
・④ 小笠原神社（神代：神職）［★初瀬のみ入室可］：「海野教授は小笠原神社によく顔を出して古い文献の整理を手伝っていました。奥の蔵に教授の資料が残っているはずだけど、膨大すぎてどれか分からないんです。それに蔵の奥は申し訳ないですが神社か旧家の関係者しか入ってもらうことができません」 ➔ 磯辺・柏木から防水カメラの古文書整理棚と判明し、初瀬が探すと ✅【① クジラ構文規則の草稿（EV-27）】を回収！
・⑤ 気象庁 小笠原観測所（潮見：先輩職員）［★太刀魚のみ入室可］：「海野教授はダイビングして得たデータを気象庁の観測所に持ち込んでいたよ。奥のデータ室に教授のシステム関係が残っているはずだけど、ロックがかかっていてね。それにデータ室は今、職員以外は立ち入り禁止になっているんです」 ➔ 東京・柏木経由でパパズドルフィン倉庫のダイブコンピュータを確認し、太刀魚が探すと ✅【② マッコウクジラ音響言語解析システムへのアクセス（whale-study）】を回収！
・⑥ 小笠原水産センター（湊：職員）［★誰でも入室可］：「海野教授は水産センターでよく仕事をしていたよ。研究の協力もよくしていたから、実データや機材が低温保管庫に残っているんじゃないかな。ここは誰でも入れてもらえるから、どの機材を探せばいいか分かれば見つけられるよ」 ➔ 磯辺・柏木から水中マイク一式が低温庫と判明して探すと ✅【③ 実録音響データ4つ（EV-28〜31）】を回収！
・⑦ 小笠原海洋センター（磯辺：ツアーガイド兼スタッフ）：「海野教授はダイビングで使うダイブコンピュータと、水中マイクと、防水カメラの3つを持っていたよ。カメラはクジラを撮影するため以外にも神社の古文書を撮ったり、マイクで深海の音を録ったりしていたな。あ、海野先生は『白いマッコウクジラは100頭に1頭の極めて知能の高いリーダー個体』だと仰っていましたよ」
・⑧ 二見港（港湾案内所の職員）：「海野教授の友達6人（湊・潮見・神代・磯辺・網野・柏木）は、神社・観測所・水産センター・海洋センター・パパズドルフィン、それに東京の科学技術館にいるよ。そういえば観測所と神社の奥は関係者しか入れないから、太刀魚さんや初瀬さんが行かないと中に入れないだろうね」`,

  6: `■ DAY 6 フェーズ1：朝8時ブリーフィング（巨大生物の完全回復・北上再開） ＆ 個別資料配布・音響解析の開始
⏱️ 開始タイミング・条件：Day 5の捜索ミッションがすべて完了し、Day 6（決戦前日・朝8時）へ移行した時点
📦 配布・提示：浪寄へ『SP-06：マッコウクジラクリック音の距離限界と集合に必要な時間』、7名時は長津へ『SP-07』、朝潮へ『DAY 6 指令書』配布
📢【GMからの開始描写】：「Day 6（決戦前日・朝8時）を迎えました。本日も東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）にそれぞれメンバーが集まり、両会議室を通信回線で繋いで対策会議を行っています。」

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 6 指令書』と同文） ━━┓
「予想通りというべきか、本日の【朝8時】の時点で巨大生物がほとんど同じ大きさまで回復。駿河トラフ境界に向けて北上を再開しています。それにあわせて【富士山地下の火山性微動が再開】しました。駿河湾までは【24時間ほどで到達する見込み】で、防衛省からは速やかに対策をまとめるようにと指示がでています。」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 6 フェーズ2：海野教授の実録音響データの解析 ＆ 魚雷以外の方法で24時間以内に巨大生物を撃退する作戦の立案（目安20分・延長の可能性あり）
⏱️ 開始タイミング・条件：フェーズ1の資料開示直後、プレイヤーが『マッコウクジラ音響言語解析システム（/sonar）』にアクセスして分析・作戦立案を開始した時点
💡【クジラ言語の柔軟な判定】伝統の祝詞（『人と勇魚、契り、小笠原へ、集ひ来よ、大獲物ぞ、集ひ来よ』）のままではクジラが小笠原へ集まってしまうため、北方へ呼び寄せるよう組み替える必要があります（最大8語［2語×4組］まで許容）。8語の穴埋めを強制する必要はなく、クジラを駿河湾へ呼び寄せて巨大生物を撃退する作戦がまとまればOKです（標準構成例：【人間とクジラ＋約束】【海の下の火山＋探せ】【北＋集まれ】【大きい・たくさんの餌＋攻撃せよ】）。
⚠️【条件分岐：アプリで『狂気の深淵を覗く』ボタンを押した場合（5分間の猶予経過後に発生）】
・5分経過後、覗いたPCが【心臓発作により心停止】したことをGMが口頭宣言します（演技・接触は不要）。
・蘇生条件：数分以内に①坂凪または初瀬による救命処置の宣言（東京班の場合は遠隔指示の宣言）＋②初瀬の直観に基づく『名前を呼んで戻ってこい・まだ死ぬなと声をかける』宣言があれば息を吹き返します。

■ DAY 6 フェーズ3：直通交渉の提案（クジラへの呼びかけ音声と撃退作戦の立案直後）
⏱️ 開始タイミング・条件：プレイヤーがクジラを呼び寄せる音声信号と24時間以内の撃退作戦をまとめた直後
📦 配布：朝潮へ『DAY 6 途中① 指令書（SP-07連動）』

┏━━ 📡 オペレーターからの案内（『DAY 6 途中① 指令書』と同文） ━━┓
「――クジラを呼び寄せる新言語祝詞の音声が完成しましたね！ しかし、防衛省の上層部は『さらなる魚雷の飽和攻撃』の準備を進めており、通常のルートで上申しても潜水艦で祝詞の音声を流すような作戦は到底承認されません。……朝潮危機管理官、皆さん、実は防衛省で自衛隊部隊の運用を統括する最高責任者・【運用企画局長の岸部（きしべ）】は私の親戚（叔父）にあたりまして、直通の連絡先を持っています。厳格な現実主義者ですが、科学的な根拠と計算に基づく進言であれば耳を傾けてくれるはずです。準備が整い次第、回線を繋ぎますので直接説得を頼みます！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 6 フェーズ4：防衛省 運用企画局長・岸部（きしべ）との直通電話交渉（GMロールプレイ）
⏱️ 開始タイミング・条件：対策本部が説得の根拠を整理し、長津を通じて岸部局長へ直通電話を繋いだ時点
・🟢通常時第一声：「――防衛省運用企画局長の岸部だ。長津からの緊急回線とはな……合同対策本部の諸君、こんな深夜に一体何の用件だね？」
・🟡Day 4で『東京湾』と答えていた場合の嫌味第一声：「――防衛省運用企画局長の岸部だ。……ほう、一昨日は『巨大生物は東京湾へ向かう』と報告して我が海上自衛隊の展開を遅らせ、結果として駿河湾の目と鼻の先まで押し込まれる原因を作った対策本部の諸君か。その節は実に貴重なご高説をありがとう。で、こんな深夜に今度は一体どんな名案を持ってきたというのだね？」
・⚠️不足時の反論誘導：①なぜ魚雷の飽和攻撃ではなくクジラなのか？ ②水深1,000mのSOFAR層・潜水艦の水中スピーカー ③クジラの移動時間（6〜8時間＝今夜の発信が必要）の3点が揃うよう反論して導き出させます。
・✅交渉成立：「――……なるほど。超巨大群体に対する通常兵器の限界と天敵クジラによる捕食、そして深海SOFAR層による音響伝達とクジラの遊泳時間（6〜8時間）の逆算か。……いいだろう。防衛省運用企画局長として、私が全責任を背負おう。直ちに第1潜水隊群へ緊急出動を下令する。――明朝の運命、君たちに託すぞ」

■ DAY 6 フェーズ5：深海SOFAR層での新言語祝詞・大出力放流開始
⏱️ 開始タイミング・条件：岸部局長の説得に成功し、第1潜水隊群への緊急出動命令が下った直後（Day 6終盤）
📦 配布：長津へ『長津メモ NG-07』

┏━━ 📡 オペレーターからの案内（『長津メモ NG-07』と同文） ━━┓
「――海上自衛隊の潜水艦が水深1,000mの深海SOFAR層へ到達！ 水中スピーカーより、作成したクジラ言語音源の大出力での放流を開始いたしました！ 音波はSOFAR層に乗って、太平洋全域へと急速に拡散しています！ あとは夜明けの決戦までに、マッコウクジラの大群が駿河湾へ集結してくれるのを祈りましょう！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`,

  7: `■ DAY 7 フェーズ1：最終決戦の夜明け ＆ 駿河湾への目標接近
⏱️ 開始タイミング・条件：Day 6が終了し、Day 7（最終決戦の夜明け）へ移行した時点
📦 配布・提示：朝潮へ『DAY 7 指令書』配布 ＋ 『Day 7 最終決戦監視海図』提示
📢【GMからの開始描写】：「Day 7（最終決戦の夜明け）を迎えました。東京・霞が関にある海上保安庁本部の会議室（3名）と、小笠原・父島にある海上保安庁支部の会議室（4名）を通信回線で繋ぎ、両会議室から固唾を呑んで駿河湾の状況を見守っています。」

┏━━ 🎙️ 第2オペレーター 舟越（GM）からの案内（『DAY 7 指令書』と同文） ━━┓
「夜明けを迎えました。現状、【富士山地下の火山性微動は継続】しており、巨大生物は水深600〜1,000mを維持して【駿河湾付近まで接近】しています！ 周辺海域に展開する海上自衛隊の潜水艦部隊および水中聴音網（パッシブソナー網）より、順次リアルタイムの探知状況と気象庁の火山観測データが入電いたします！」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 7 フェーズ2：マッコウクジラ大群の集結・深海大捕食 ＆ 富士山噴火危機の完全停止
⏱️ 開始タイミング・条件：フェーズ1の開始ブリーフィングに続けて、深海ソナー探知および火山観測データが入電した時点
📦 配布：長津へ『長津メモ NG-08-1』『NG-08-2』

┏━━ 📡 オペレーターからの案内①（『長津メモ NG-08-1』と同文） ━━┓
「長津です。パッシブソナーによる水中聴音網および海自潜水艦の光学探知から、一頭の白いマッコウクジラに続いて、クジラと思われる生物が100頭以上、駿河湾付近に集結しています。昨夜からの呼びかけに応えたものと考えられます。さらに太平洋全域から、後続の1,000頭近くが駿河湾への移動を示しています。
　先ほどから、クジラが深海へと潜水を開始。水深1,000m付近の巨大生物への複数回の接触が見られます。大量のクジラが一斉に巨大生物に喰らいついていると考えられます。
　潜水艦からのソナー探知の結果、巨大生物は急激にその大きさが縮小しており、さきほどクジラとの区別がつかなくなりました。同時に、この巨大生物から発せられていた特有の振動も完全に停止しています」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━ 📡 オペレーターからの案内②（『長津メモ NG-08-2』と同文） ━━┓
「――気象庁火山監視課より緊急入電！ 富士山地下深部における火山性微動、急激に減衰しており、さきほど完全に停止が確認できました！
　防衛省・自衛艦隊司令部より全潜水艦へ通達入電、『目標の完全消滅を確認。魚雷発射管閉鎖、全部隊攻撃中止』の命令がありました！
　このあと引き続き巨大生物が復活してこないか継続監視を行うようですが、現状クジラたちが、太古からの盟約に従って巨大生物を殲滅。富士山噴火を直前で停止できたと考えられます。
　皆さん、やりました。我々と、クジラの勝利です」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

■ DAY 7 フェーズ3：防衛省 運用企画局長・岸部からの直通電話・個別資料（Day 7 配布）配布 ＆ 舟越（気象庁）からの太刀魚宛て緊急連絡（last-mission ➔ 吉備津連絡）
⏱️ 開始タイミング・条件：オペレーターの作戦成功アナウンス（NG-08-2）が完了した直後
📦 配布：個別資料（Day 7 配布）全7枚（🟦SP-08朝潮・SP-09貝浜・SP-10長津 ／ 🟪SP-11坂凪 ／ 🟥SP-12太刀魚・SP-13初瀬・SP-14浪寄）
【🎙️ NPC：防衛省 運用企画局長・岸部（GM）】：
「――朝潮君、貝浜君、聞こえるかね。……まずは、事態をここまで抑え込んだ君たちの尽力には感謝する。だがね……自衛隊の出動まで閣議決定しておいて、自衛隊側は何の活動もしなかったというのは、世間にも国会にも説明ができないんでね。ここは、海上自衛隊の出動を決めた総理が国民に説明するために、少し稼働したいと言っている。このあと、駿河湾沖合に向けて、自衛隊側から『害獣駆除の掃討攻撃（爆雷・魚雷投下）』を一斉に行わせる。……君たちの功績を出さず、国家防衛上の機密として処理したい。だが、君たちの功績として発表し、海上自衛隊は何もせずに解決できたとすることも、今ならばできる。クジラの祝詞などの詳細は伏せるがね。機転を効かせたヒーローとしてメディアにも取り上げてもらうことになる。どちらを選ぶか決めてほしい。このあとの政府の発表内容に関わるからな。少し私の方で時間を稼いでおく。また電話する」
（※個別資料を配布し、議論の時間をとる）

📞【追加の電話（議論が始まってすぐ）：気象庁からの緊急連絡（太刀魚指名）／第2オペレーター 舟越（GM）】：
「太刀魚さん、海上自衛隊からの連絡です。実は今、現場海域に展開している海上自衛隊の潜水艦部隊から、『ソナー上ではもはや撃つべき対象が確認できず、これ以上魚雷を撃つ必要性が本当にあるのか？』という確認と疑問の声が複数上がっているそうなんです。とはいえ命令ですから、彼らも逆らいにくいと思います。
　現場のクジラたちが先ほどから【同じクリック音】を何度も繰り返し発信しているそうです。音源を送りますので、太刀魚さんと合同対策本部の皆さんなら、このクジラの発信している音の意味が何なのか調べられませんか」

🐋【last-mission の音声確認】：
・全員にアプリ画面右上の『コード入力』ボタンを押させ、コード【last-mission】を入力させます。
・Day 5の最後で入手した【吉備津の連絡先】に連絡してこの未知の音を尋ねると、吉備津が答えます：
  🎙️ 吉備津：「――ああ、その音（『ポ・ルル・トーン』『タ・タン・ドーン』）ならわかります！ クジラからの合図で、人間に対して『ありがとう』『ごちそうさま』、または『（人間との約束が）完了した』という意味ですよ！」
・これを岸部に報告すると、岸部は【実弾魚雷の発射は完全に不要であると確信して攻撃を中止】させ、総理への説明・公表方法として次の2択を提示します：
  - 選択肢A：【自衛隊の作戦によって完全消滅した（自衛隊の功績）】
  - 選択肢B：【合同対策本部の作戦が奏功し、完全消滅は自衛隊が確認できた（自分たちの功績）】
（プレイヤーの最終選択を受けた後）：
「……わかった。このあと、政府からの公式発表がある。いずれにしても、君たちが正しかった。感謝する」

■ DAY 7 フェーズ4：テレビ臨時ニュース（選択肢A/B分岐・GM読み上げ） ＆ 対策本部解散
⏱️ 開始タイミング・条件：プレイヤーが公表方法（AまたはB）を決断し、岸部局長との電話が切れた直後

┏━━ 📺 GM読み上げ：テレビ臨時ニュース（選択肢A：報道A） ━━┓
「――政府・非常災害対策本部からの臨時記者会見の模様をお伝えします。伊豆諸島から駿河湾にかけて続いていた連続海底噴火と、富士山地下深部で観測されていた火山性微動について、内閣官房長官は先ほど、一連の危機事態が完全に沈静化したと発表しました。政府の発表によりますと、西之島沖から駿河トラフにかけて北上していた『未確認の超巨大海洋生物』が海底のマグマ網を刺激していた可能性が高いことが判明。これに対し、政府の『有害鳥獣駆除』方針に基づき緊急出動していた海上自衛隊が、今朝未明、駿河湾口沖合の深海においてこの巨大生物を捕捉。潜水艦部隊による特命深海作戦を敢行し、この巨大生物の完全消滅を確認したとのことです。これを受け気象庁は富士山の噴火警戒レベルを【レベル1】へ引き下げ、総理大臣は『自衛隊の果敢な決断と迅速な作戦行動が国土と国民の生命を守り抜いた』と声明を発表しています――」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━ 📺 GM読み上げ：テレビ臨時ニュース（選択肢B：報道B） ━━┓
「――政府・非常災害対策本部からの臨時記者会見の模様をお伝えします。伊豆諸島から駿河湾にかけての連続海底噴火と富士山の火山性微動について、内閣官房長官は先ほど、危機事態が完全に沈静化したと発表しました。西之島沖から駿河トラフへ北上していた『未確認の超巨大海洋生物』が海底マグマ網を刺激していたことが判明。今朝未明、海上保安庁・気象庁・海洋科学大学などによる『海洋災害合同対策本部』の特別チームが機転を効かせた独自の無力化作戦を敢行して見事に奏功し、現場に展開していた海上自衛隊の潜水艦部隊がその完全消滅を確認したため、実弾による武力攻撃は不要となったとのことです。これを受け気象庁は富士山の噴火警戒レベルを【レベル1】へ引き下げ、総理大臣は『一発の砲火も交えず、現場の機転と科学の力で日本を救った海洋災害合同対策本部のメンバーは我が国の誇りでありヒーローである』と称える声明を発表しています――」
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛`,
};

// 各Dayの目標進行時間（分）デフォルト値
const DEFAULT_DAY_TARGET_MINUTES: Record<number, number> = {
  0: 15,
  1: 15,
  2: 10,
  3: 30,
  4: 25,
  5: 15,
  6: 20,
  7: 15,
};

// GM進行チェックリストのデフォルト値（各Day最新シナリオ連動）
const DEFAULT_GM_CHECKPOINTS: Record<number, string[]> = {
  0: [
    "【作品概要・注意事項の案内】スマートフォン（音の確認・アプリ利用）の手元準備を促し、作品の特徴（ライブアクションロールプレイング・体験型クトゥルフ）を案内する",
    "【拠点と通信の前提説明】東京本部チーム3名＝『東京・霞が関にある海上保安庁本部の会議室』、小笠原現地チーム4名＝『小笠原諸島・父島にある海上保安庁支部の会議室』であり、両会議室の通信は常に繋がっていて自由に会話・情報共有できることを案内する",
    "【プレイヤー自己紹介 ＆ キャラクター選択】参加者の簡単な自己紹介のあと、7名のキャラクター（6名時は長津不在）を紹介して担当キャラクターを決定する",
    "【個人ハンドアウト（B5本紙）の配布・読み込み】各自の個人ハンドアウトを配布して読み込ませ、不明点がないか確認してからDay 1本編へ進む",
  ],
  1: [
    "【Day 1 開始時】両拠点（東京・霞が関の本部会議室と小笠原・父島の支部会議室）が通信で繋がっている描写を行い、朝潮（PC1）へ個別資料『SP-01：黒い小さな隕石のかけら（初期）』と『Day 1 対策本部・日次ブリーフィング＆指揮官ミッションシート』（7名時は長津経由）を手渡して各員の点呼・自己紹介を行わせる（目標時間: 15分）",
    "遭難海図を展開し、海流（真東2.0kt）・風圧流（北東1.5kt）・経過時間（現在20分経過＋航行40分＝1時間後）を整理させ、巡視船を急行させるべき海域を指定させる",
    "【失敗時の処理】1回目の指定で外れた場合は「もう一度だけ再指定（リトライ）」を許可し、2回目も外れた場合は自動的に救助成功として進行する",
    "【証言資料のペナルティ処理】1発成功時は『船長の証言（EV-08）』と『大型冷凍ボックス（EV-07）』の両方をDay 1で取得。1回失敗時は1枚のみ取得（残り1枚はDay 2以降の調査枠へ）。2回失敗時は0枚（2枚ともDay 2以降の調査枠へ繰り越し）",
  ],
  2: [
    "【Day 2 開始時】東京・霞が関の本部会議室（3名）と小笠原・父島の支部会議室（4名）を通信で繋いでいる開始描写を行い、海洋災害合同対策本部への格上げに伴い第2オペレーター・舟越（GM担当／気象庁リエゾン）が合流する。舟越（GM）が地図を示しながら西之島沖噴火の状況報告を行い、坂凪（PC3）へ個別資料『SP-02：海野教授の最期』、朝潮へ『Day 2 ブリーフィング＆指揮官ミッションシート』を手渡す（目標時間: 10分 ※噴火位置の地図反映や専門用語のフォローは舟越［GM］が担い、太刀魚への書き込み作業はさせない）",
    "東京側（3択中2つ）と小笠原現地（4択＋Day 1未取得証言資料の中から2つ）の調査枠を提示する（※選択されなかった情報はあとの行動で調査可能と案内する）",
    "選択された証拠を開示し、「ダイオウイカの組織なのに、なぜ数百mもの超巨大な影なのか？」というサイズ矛盾を合議させる",
  ],
  3: [
    "【Day 3 開始時】Day 3のみ小笠原現地チームの4人全員（坂凪・太刀魚・浪寄・初瀬）が大型捜索ヘリコプターに乗り込み、巡視船『あきつしま』で洋上給油を受けながら鳥島沖へ向かう描写（東京本部3名は霞が関の会議室から無線接続）を行う。舟越（GM）が地図を示しながら鳥島沖噴火と作戦内容を報告し、貝浜（PC2）へ個別資料『SP-04：文民統制の仕組み』、朝潮へ『Day 3 ブリーフィング＆指揮官ミッションシート』を手渡してソノブイ3基による索敵任務を開始させる（目標時間: 30分）",
    "作戦海図（W-3100）上でソノブイ投下地点を決定させる（🎯正解位置：【B-3】 ／ ♨熱水域：【D-2・C-5】［噴火口：E-5］。B-3直上＝確定捕捉、B-3周囲1マス＝約20km先から反響あり、熱水域・噴火口直上＝ノイズで探知不能、熱水域・噴火口の周囲1マス＝直下不在だが周囲反響はノイズで探知不能）",
    "【目標捕捉・北上速度報告と航空写真提示・失敗時処理】ソノブイ終了後、長津（オペレーター）アナウンス（NG-02：時速約6km・日速約150kmで北上、明日Day 4は明神礁周辺へ到達見込み）を行う。索敵成功時は『成功時の写真（近接浮上）』のみを提示。索敵失敗時は『失敗時の写真（遠距離・航跡波）』のみを提示し、小笠原現地の調査枠（2枠）のうち1枠を『F-3D：撮影した画像の分析（EV-22）』へ自動充当して浪寄へ公開する。その上で浪寄准教授（生物所見）と貝浜リエゾン（法的判断）へ諮問する",
    "防衛省・官邸からの緊急諮問として、未確認巨大生物の公式呼称（コードネーム: ワタツミ／クスルフ／独自命名）を合議・決定させる",
    "朝潮危機管理官（PC1）に自衛隊への防衛出動要請、または海上警備行動発令の最終意思決定を行わせる（※どちらを選んでもDay 4終盤で同じ結果へ合流）",
    "合同対策本部の調査枠（東京側2枠、小笠原現地側2枠 ※ソノブイ失敗時は現地1枠をEV-22で消費したため残り1枠）を選択させ、証拠資料を開示する",
  ],
  4: [
    "【Day 4 開始時】小笠原現地チームの4名も父島へ帰投し、Day 4以降は再び父島の海上保安庁支部の会議室（4名）と東京・霞が関の本部会議室（3名）を通信で繋いで対策会議を行っている開始描写を行う。舟越（GM）が地図を示しながら明神礁噴火・即応総力体制への移行を報告し、太刀魚（PC4）へ個別資料『SP-03：SOFAR層の特異性』、初瀬（PC6）へ個別資料『SP-05：神社の祝詞の複製』、朝潮へ『Day 4 ブリーフィング＆指揮官ミッションシート』を手渡す（目標時間: 25分）",
    "このまま北上すると伊豆諸島マグマ網を経て【富士山地下マグマ網】へ直撃・破局噴火を招く危機を共有させる",
    "合同対策本部が即応総力体制へ移行し、テーブルの上に出ているこれまで選択していなかった調査資料とDay 4の調査資料をすべて自由に閲覧可能になったと案内する",
    "対策本部として巨大生物の最終目的地（富士山か東京湾か）を結論づけさせる（※『東京湾』と結論づけた場合、Day 6の岸部局長交渉で嫌味を言われる）",
    "防衛省が「害獣駆除（災害派遣）」として海上自衛隊動員・実弾迎撃作戦を決定した通達（長津メモ NG-05）を長津が読み上げる",
  ],
  5: [
    "【Day 5 開始時】東京・霞が関の本部会議室（3名）と小笠原・父島の支部会議室（4名）を通信で繋いで対策会議を行っている開始描写を行う。前半（富士山地下の火山性微動・残り48時間）を舟越（GM）が地図を示しながら報告し、続けて後半（魚雷命中後の深海での復活報告と防衛省照会）を長津が『長津メモ NG-06』で読み上げたうえで、朝潮へ『Day 5 ブリーフィング＆指揮官ミッションシート』を手渡す（目標時間: 15分 ※Day 5終了後に10分程度の休憩を入れる）",
    "防衛省からの緊急照会に対し、「①超群体（コロニー）であるため魚雷で一部を砕いても深海で再結合して元の大きさに戻ってしまうこと（浪寄）」「②［A］盟約の祝詞と［B］海野教授の研究を調査し、天敵である［C］マッコウクジラを集める作戦が有効ではないか（誰でも）」を議論・合意させる",
    "【東京×小笠原の分断・同時進行マップ捜索ミッション（月島特定パズル×友達6人の証言パズルと3施設回収）】舟越（GM）が東京マップと父島A2マップを広げて分断調査を提案し、朝潮へ『Day 5 途中①指令書』を渡す。東京班には『①元住所（江東区・深川／木場）』で吉備津の容貌（黒縁丸眼鏡・紺ショルダーバッグにクジラの尾びれの木彫り）と転居・勤務先JAMSTECを掴ませ、各拠点と隠し拠点『小笠原酒場ボニンブルー』の地域特徴から現住所【月島・勝どき】を推理・特定して吉備津本人を発見させ、『EV-26：祝詞のクリック音構成』と【吉備津の直通連絡先】を入手させるとともに、小笠原班の依頼を受けて『⑤科学技術館』の解説員【柏木】から3つの機材（ダイブコンピュータ・水中マイク・防水カメラ）の保管場所を聞き出して共有させる。小笠原班には、①研究所から海野教授の友達6人（湊・潮見・神代・磯辺・網野・東京の柏木）の証言を集めさせ、立ち入り制限（④小笠原神社＝初瀬のみ／⑤気象庁観測所＝太刀魚のみ・パパズドルフィン倉庫のダイブコンピュータ確認後／⑥水産センター＝誰でも可）を活かして【①構文規則の草稿（EV-27）・②解析システムパスワード（whale-study）・③実録音響4つ（EV-28〜31）】の3つすべてを回収させる",
  ],
  6: [
    "【Day 6 開始時】東京・霞が関の本部会議室（3名）と小笠原・父島の支部会議室（4名）を通信で繋いで対策会議を行っている開始描写を行う。舟越（GM）が地図を示しながら朝8時の完全回復・北上再開を報告し、浪寄（PC5）へ個別資料『SP-06：マッコウクジラクリック音の距離限界と集合に必要な時間』、長津（PC7）へ個別資料『SP-07』、朝潮へ『Day 6 ブリーフィング＆指揮官ミッションシート』を手渡す（目標時間: クジラ音響言語の説明後20分 ※延長の可能性あり）",
    "【ミッション①・②】Day 5で回収した海野教授の構文規則（EV-27）・解析システムアクセス（whale-study）・4つの実録音響データ（EV-28〜31）からアプリへアクセスさせる。そのうえで、海上自衛隊の魚雷以外の方法で24時間後の駿河湾到達までにどうやって巨大生物を撃退するか、具体的な作戦をまとめさせる（※クジラ言語は4語では追跡・迎撃情報を伝えきれないため最大8語まで許容。解読・作戦立案目安：20分［延長の可能性あり］）",
    "アプリで『狂気の深淵を覗く』を使用した場合は【5分の猶予（＋5分延長）】の後、覗いたPCが心臓発作・心停止をアナウンス。GMが心停止を宣言してから数分以内に、坂凪または初瀬による救命処置の口頭宣言（東京班が倒れた場合は通信越しの遠隔救命指示の宣言）＋初瀬の導きによる『名前を呼んで戻ってこい・まだ死ぬなと声をかける』宣言があれば息を吹き返す（※身体演技や接触は不要）",
    "朝潮へ『Day 6 途中① 指令書』を渡し、長津が防衛省運用企画局長・岸部（きしべ）への直通回線を繋いで（7名時はPC7長津が宣言）、朝潮・貝浜を中心に電話交渉を行わせる（※Day 4で東京湾と結論づけていた場合は、岸部局長から嫌味を言わせる）",
    "【岸部局長の反論による思考誘導】もし『水深1,000mのSOFAR層』や『クジラの移動時間』が抜けていても、岸部局長が鋭く反論・質問することでプレイヤー自身にその場で考えさせて解答を導き出させる",
    "岸部局長の作戦承諾と第1潜水隊群への緊急出動下令、明朝の現場部隊への「魚雷攻撃抑制（スタンドダウン）」通達を読み上げ、続けて深夜の潜水艦による深海SOFAR層での水中スピーカー（水中音響送信機）を用いた人工音源の大出力放流開始（長津メモ NG-07）を長津がアナウンスする",
  ],
  7: [
    "【Day 7 開始時】東京・霞が関の本部会議室（3名）と小笠原・父島の支部会議室（4名）を通信で繋ぎ、両会議室から固唾を呑んで駿河湾の状況を見守っている開始描写を行う。舟越（GM）が地図を示しながら夜明けの接近状況を報告し、朝潮へ『Day 7 ブリーフィング＆指揮官ミッションシート』を手渡し、祝詞に応えて夜通し泳いできたマッコウクジラ群の駿河湾到達・巨大生物の大捕食・富士山微動の完全停止へ繋げる（目標時間: 15分）",
    "オペレーターが作戦成功アナウンス（NG-08-1・NG-08-2：水中聴音網および深海ソナー・光学探知による一頭の白いクジラに続くクジラ100頭以上の集結・1,000頭近くの移動、巨大生物の消滅、富士山微動停止、全部隊攻撃中止）を報告する",
    "防衛省 運用企画局長・岸部からの直通電話を演出し（「少し私の方で時間を稼いでおく。また電話する」で締める）、個別資料（Day 7 配布）全7枚（🟦青：SP-08朝潮・SP-09貝浜・SP-10長津『組織の論理』 ／ 🟪紫：SP-11坂凪『組織と現場の狭間』 ／ 🟥赤：SP-12太刀魚・SP-13初瀬『盟約断絶の危機』・SP-14浪寄『海野研究の危険性』）を配布して議論の時間をとる。議論が始まってすぐ、【第2オペレーター・舟越（GM）から気象庁経由の緊急連絡として太刀魚を指名】し、海自潜水艦部隊の疑問とクジラが繰り返す同じクリック音の解析依頼を伝え、全員にアプリのコード入力で【last-mission】を入力させる",
    "【last-mission 4音声の確認 ➔ 吉備津への連絡】アプリで4つの音声（ド・ドーッカッカッ＝人間とクジラ、チ・トン・チ＝約束、ポ・ルル・トーン＝未知、タ・タン・ドーン＝未知）を確認させ、Day 5で入手した【吉備津の連絡先】へ連絡させる。吉備津から「その音ならわかります。クジラからの合図で、人間に対して『ありがとう』『ごちそうさま』、または『（約束が）完了した』という意味だ」と伝え、岸部へ報告させることで実弾魚雷の発射を完全中止させる。その上で総理への説明・公表方法を「選択肢A：自衛隊の作戦によって完全消滅した（自衛隊）」「選択肢B：合同対策本部の作戦が奏功し、完全消滅は自衛隊が確認できた（自分たち）」の2択から最終決断させる",
    "プレイヤーの選択に応じたテレビ臨時ニュース（パターンA：自衛隊の特命深海作戦により完全消滅を確認したとする報道［報道A］ ／ パターンB：合同対策本部の作戦が奏功し自衛隊が完全消滅を確認したとするヒーロー報道［報道B］）をGMが読み上げる",
    "朝潮の指揮で対策本部を解散し、エピローグの情景を読み上げてゲームを終了・感想戦へ移行する",
  ],
};

// デフォルトの全体提示ビジュアル資料一覧を取得するヘルパー（各Day図・写真網羅、古い海図や廃止された横長版火山監視図は除外、新規追加ボードも自動マージ）
const REMOVED_VISUAL_BOARD_IDS = new Set([
  "vis-route-map",
  "vis-day0-eruption-landscape",
  "vis-day3-eruption",
  "vis-day4-eruption",
  "vis-day5-eruption",
  "vis-day6-eruption",
  "vis-day7-eruption",
]);

function getDefaultVisualBoards(project: MMProject): VisualBoardItem[] {
  if (
    project.visualBoards &&
    project.visualBoards.length > 0 &&
    project.visualBoards.some((v) => v.id === "vis-day7-eruption-portrait")
  ) {
    const existingMap: Record<string, VisualBoardItem> = {};
    project.visualBoards.forEach((v) => {
      if (!REMOVED_VISUAL_BOARD_IDS.has(v.id)) {
        existingMap[v.id] = v;
      }
    });
    const merged: VisualBoardItem[] = [];
    for (const initItem of initialVisualBoards) {
      const existing = existingMap[initItem.id];
      merged.push(
        existing
          ? {
              ...existing,
              title: initItem.title,
              subtitle: initItem.subtitle,
              imageUrl: initItem.imageUrl,
              orientation: existing.orientation || initItem.orientation,
            }
          : initItem
      );
      delete existingMap[initItem.id];
    }
    for (const customItem of Object.values(existingMap)) {
      if (!REMOVED_VISUAL_BOARD_IDS.has(customItem.id)) {
        merged.push(customItem);
      }
    }
    return merged;
  }
  return initialVisualBoards.filter((v) => !REMOVED_VISUAL_BOARD_IDS.has(v.id));
}

// デフォルトのGM進行ノートを取得するヘルパー
function getGmNoteForDay(project: MMProject, dayNumber: number): GmProgressionNote {
  const defaultNarration =
    DEFAULT_GM_NARRATIONS[dayNumber] ||
    `【Day ${dayNumber} 導入読み上げ】\n状況をプレイヤー全員に提示し、各班のアクション選択および情報共有を開始してください。`;

  const timeline = project.timeline || [];
  const step =
    dayNumber === 0
      ? PRE_GAME_TIMELINE_STEP
      : timeline.find((t) => t.dayNumber === dayNumber) || timeline[0];

  const defaultTargetMinutes = DEFAULT_DAY_TARGET_MINUTES[dayNumber] || 20;

  const defaultCheckpoints =
    DEFAULT_GM_CHECKPOINTS[dayNumber] || [
      `Day ${dayNumber} 開始時に全体状況をアナウンスし、制限時間（目安 ${defaultTargetMinutes}分）をタイマーセットする`,
      `このフェーズで開示可能な証拠（${(step?.revealedEvidenceIds || []).length}件）の取得条件を確認する`,
      `議論が停滞している場合は、各PCの「固有能力」や「専門知識」の活用を促す`,
    ];

  const defaultBgm =
    dayNumber === 0
      ? "穏やかな波音・オープニング環境音"
      : dayNumber <= 2
      ? "静かな緊迫感・環境音（深海・無線ノイズ）"
      : dayNumber <= 5
      ? "捜査・解析フェーズBGM（中テンポ・サスペンス）"
      : "クライマックス・決断BGM（高揚感のあるオーケストラ）";

  if (project.gmNotes && project.gmNotes[dayNumber]) {
    const existing = project.gmNotes[dayNumber];
    const isOldDefaultScript =
      !existing.readAloudScript ||
      existing.readAloudScript === step?.incidentOverview ||
      (dayNumber >= 1 && !existing.readAloudScript.includes("┏━━ 📡 オペレーターからの案内")) ||
      existing.readAloudScript.includes("小笠原基地より小笠原現地メンバーを乗せた大型捜索ヘリが緊急発進") ||
      existing.readAloudScript.includes("ネタバレ防止") ||
      existing.readAloudScript.includes("何時間の猶予") ||
      existing.readAloudScript.includes("全部隊の動員") ||
      existing.readAloudScript.includes("NPC（船長") ||
      existing.readAloudScript.includes("【NPC 船長") ||
      existing.readAloudScript.includes("防衛庁") ||
      existing.readAloudScript.includes("怪異") ||
      existing.readAloudScript.includes("ハイドロスピーカー") ||
      existing.readAloudScript.includes("救難艇") ||
      existing.readAloudScript.includes("巨大質量") ||
      existing.readAloudScript.includes("警備救難部") ||
      existing.readAloudScript.includes("朝倉") ||
      existing.readAloudScript.includes("深海音響チャネル") ||
      (dayNumber === 0 && (!existing.readAloudScript.includes("ゲーム開始前 フェーズ1") || existing.readAloudScript.includes("天藍蒼穹") || existing.readAloudScript.includes("最終的な決定権と責任") || existing.readAloudScript.includes("もし6人の場合、長津は不在となります"))) ||
      (dayNumber >= 1 && !existing.readAloudScript.includes("【GMからの開始描写】")) ||
      (dayNumber === 1 && (existing.readAloudScript.includes("ゲーム開始前アナウンス") || existing.readAloudScript.includes("これより合同海難救助チームを開設します") || !existing.readAloudScript.includes("出港記録によると") || !existing.readAloudScript.includes("ダイビングスーツを着た男性") || existing.readAloudScript.includes("総トン数約40t") || !existing.readAloudScript.includes("NG-01"))) ||
      (dayNumber === 2 && (existing.readAloudScript.includes("3つの調査項目から1つ") || existing.readAloudScript.includes("SP-03") || !existing.readAloudScript.includes("海洋災害合同対策本部"))) ||
      (dayNumber === 3 && (existing.readAloudScript.includes("時速6.25km") || existing.readAloudScript.includes("移動スピードを算出し") || !existing.readAloudScript.includes("D-2") || existing.readAloudScript.includes("深海写真") || existing.readAloudScript.includes("通常のダイオウイカ（10本）") || !existing.readAloudScript.includes("NG-04"))) ||
      (dayNumber === 4 && (!existing.readAloudScript.includes("自由に閲覧可能") || !existing.readAloudScript.includes("SP-03") || !existing.readAloudScript.includes("特別措置法案") || existing.readAloudScript.includes("昨日ヘリコプターで鳥島沖へ出動していた") || existing.readAloudScript.includes("有害鳥獣等駆除") || !existing.readAloudScript.includes("NG-05"))) ||
      (dayNumber === 5 && (!existing.readAloudScript.includes("ダイブコンピュータ") || existing.readAloudScript.includes("SP-06") || existing.readAloudScript.includes("なぜ北上し、富士山を目指すのか") || existing.readAloudScript.includes("3つの研究内容") || !existing.readAloudScript.includes("クジラの尾びれの木彫り") || existing.readAloudScript.includes("構文のメモを取っていたよ") || !existing.readAloudScript.includes("NG-06"))) ||
      (dayNumber === 6 && (existing.readAloudScript.includes("目安15分") || !existing.readAloudScript.includes("SP-06") || existing.readAloudScript.includes("徹夜で回収した") || existing.readAloudScript.includes("EV-26") || !existing.readAloudScript.includes("作成したクジラ言語音源") || !existing.readAloudScript.includes("NG-07"))) ||
      (dayNumber === 7 && (!existing.readAloudScript.includes("SP-14") || !existing.readAloudScript.includes("last-mission") || !existing.readAloudScript.includes("海洋災害合同対策本部") || !existing.readAloudScript.includes("太刀魚さん、海上自衛隊からの連絡です") || existing.readAloudScript.includes("スタンドダウン") || !existing.readAloudScript.includes("NG-08-2")));

    const script = isOldDefaultScript ? defaultNarration : existing.readAloudScript;

    const isOldCheckpoints =
      !Array.isArray(existing.gmCheckpoints) ||
      existing.gmCheckpoints.length < 3 ||
      existing.gmCheckpoints.some(
        (c) =>
          c.includes("ネタバレ防止") ||
          c.includes("猶予時間（48時間）を計算") ||
          c.includes("全部隊動員") ||
          c.includes("防衛庁") ||
          c.includes("怪異") ||
          c.includes("ハイドロスピーカー") ||
          c.includes("救難艇") ||
          c.includes("16:00") ||
          c.includes("08:00") ||
          c.includes("巨大質量") ||
          c.includes("計算ミスがあっても") ||
          c.includes("より駿河湾に近い位置") ||
          c.includes("機械的ペナルティ") ||
          c.includes("EV-16") ||
          c.includes("時速6.25km") ||
          c.includes("EV-25") ||
          c.includes("EV-30") ||
          c.includes("朝倉") ||
          c.includes("ミッション①・②・③") ||
          (dayNumber === 1 && c.includes("ゲーム開始前アナウンス"))
      ) ||
      !existing.gmCheckpoints.some((c) => c.includes("霞が関")) ||
      existing.gmCheckpoints[0].includes("全体状況をアナウンスし、制限時間") ||
      (dayNumber === 1 && (!existing.gmCheckpoints.some((c) => c.includes("証言資料のペナルティ処理")) || existing.gmCheckpoints[0].includes("目標時間: 30分"))) ||
      (dayNumber === 2 && (existing.gmCheckpoints[0].includes("目標時間: 25分") || existing.gmCheckpoints.some((c) => c.includes("3択中1つ")) || existing.gmCheckpoints.some((c) => c.includes("SP-03")))) ||
      (dayNumber === 3 && (!existing.gmCheckpoints.some((c) => c.includes("EV-22")) || !existing.gmCheckpoints.some((c) => c.includes("D-2")) || existing.gmCheckpoints[0].includes("目標時間: 25分") || existing.gmCheckpoints.some((c) => c.includes("東京側1枠")))) ||
      (dayNumber === 4 && (!existing.gmCheckpoints.some((c) => c.includes("自由に閲覧可能")) || !existing.gmCheckpoints.some((c) => c.includes("SP-03")))) ||
      (dayNumber === 5 && (!existing.gmCheckpoints.some((c) => c.includes("ダイブコンピュータ")) || existing.gmCheckpoints.some((c) => c.includes("SP-06")) || existing.gmCheckpoints.some((c) => c.includes("富士山麓へ運ばれた約30kgの隕石")) || existing.gmCheckpoints[0].includes("目標時間: 25分") || existing.gmCheckpoints.some((c) => c.includes("長津カード")))) ||
      (dayNumber === 6 && (!existing.gmCheckpoints.some((c) => c.includes("SP-06")) || !existing.gmCheckpoints.some((c) => c.includes("心臓発作")) || existing.gmCheckpoints.some((c) => c.includes("作戦名")) || existing.gmCheckpoints[0].includes("目標時間: 30分"))) ||
      (dayNumber === 7 && (!existing.gmCheckpoints.some((c) => c.includes("last-mission")) || !existing.gmCheckpoints.some((c) => c.includes("太刀魚を指名")) || existing.gmCheckpoints[0].includes("目標時間: 30分") || existing.gmCheckpoints.some((c) => c.includes("NG-09")))) ||
      (dayNumber >= 1 && dayNumber <= 6 && dayNumber !== 5 && !existing.gmCheckpoints.some((c) => c.includes("個別資料")));

    const checkpoints = isOldCheckpoints ? defaultCheckpoints : existing.gmCheckpoints;

    const oldDefaultTarget = dayNumber === 1 || dayNumber === 6 || dayNumber === 7 ? 30 : 25;
    const targetMinutes =
      !existing.targetMinutes || existing.targetMinutes === oldDefaultTarget
        ? defaultTargetMinutes
        : existing.targetMinutes;

    return {
      ...existing,
      dayNumber,
      readAloudScript: script,
      gmCheckpoints: checkpoints,
      bgmCue: existing.bgmCue || defaultBgm,
      targetMinutes,
    };
  }

  return {
    dayNumber,
    targetMinutes: defaultTargetMinutes,
    readAloudScript: defaultNarration,
    gmCheckpoints: defaultCheckpoints,
    bgmCue: defaultBgm,
  };
}

// ドキュメント固有のデザイン設定を取得するヘルパー
function getDesignForKey(
  project: MMProject,
  docKey: string,
  category: StudioCategory,
  evidenceCategory?: EvidenceItem["category"]
): DocumentDesignOverride {
  if (project.documentDesigns && project.documentDesigns[docKey]) {
    const existing = project.documentDesigns[docKey];
    if (category === "gm_guides" && existing.organizationHeader === "GAME MASTER TACTICAL CONTROL") {
      return {
        ...existing,
        organizationHeader: "GM用進行シート",
      };
    }
    return existing;
  }

  let defaultTheme: DocumentThemeId = "official_report";
  if (category === "handouts") {
    defaultTheme = "modern_sleek";
  } else if (category === "evidences") {
    if (evidenceCategory === "data" || evidenceCategory === "audio") {
      defaultTheme = "digital_telemetry";
    } else if (evidenceCategory === "sample") {
      defaultTheme = "medical_forensic";
    } else if (evidenceCategory === "testimony") {
      defaultTheme = "field_expedition";
    } else {
      defaultTheme = "official_report";
    }
  } else if (category === "visuals") {
    defaultTheme = "digital_telemetry";
  } else if (category === "gm_guides") {
    defaultTheme = "gm_tactical_binder";
  }

  const preset = THEME_PRESETS[defaultTheme];
  return {
    themeId: defaultTheme,
    accentColor: preset.defaultAccent,
    paperStyle: preset.defaultPaper,
    borderStyle: preset.defaultBorder,
    fontFamily: preset.defaultFont,
    stampText: preset.defaultStamp,
    organizationHeader: preset.defaultHeader,
    documentCode: `REF-${docKey.toUpperCase().slice(0, 10)}`,
    footerNote: `${project.title} ― 公式配布・進行資料`,
  };
}

// Gemini AI プロンプトからデザイン枠設定を生成するインテリジェント関数
function generateDesignFromAiPrompt(
  prompt: string,
  currentDesign: DocumentDesignOverride,
  projectTitle: string
): { nextDesign: DocumentDesignOverride; explanation: string } {
  const p = prompt.toLowerCase();
  let themeId: DocumentThemeId = currentDesign.themeId;
  let accentColor: DocumentAccentColor = currentDesign.accentColor;
  let paperStyle: DocumentPaperStyle = currentDesign.paperStyle;
  let borderStyle: DocumentBorderStyle = currentDesign.borderStyle;
  let fontFamily: "serif" | "sans" | "mono" = currentDesign.fontFamily;
  let stampText = currentDesign.stampText;
  let organizationHeader = currentDesign.organizationHeader;

  if (
    p.includes("古文書") ||
    p.includes("神社") ||
    p.includes("伝承") ||
    p.includes("和紙") ||
    p.includes("歴史") ||
    p.includes("日誌") ||
    p.includes("手記") ||
    p.includes("羊皮紙")
  ) {
    themeId = "ancient_scroll";
    accentColor = "amber";
    paperStyle = "warm_parchment";
    borderStyle = "classic_ornament";
    fontFamily = "serif";
    stampText = p.includes("神社") ? "社務秘蔵・禁帯出" : "古記録・伝承史料";
    organizationHeader = p.includes("神社")
      ? "古社社務所・伝承古記録保管庫"
      : "歴史文献・航海手記アーカイブ";
  } else if (
    p.includes("通信") ||
    p.includes("ソナー") ||
    p.includes("デジタル") ||
    p.includes("波形") ||
    p.includes("衛星") ||
    p.includes("観測") ||
    p.includes("サイバー") ||
    p.includes("電文")
  ) {
    themeId = "digital_telemetry";
    accentColor = "cyan";
    paperStyle = "blueprint_grid";
    borderStyle = "tech_corner";
    fontFamily = "mono";
    stampText = p.includes("緊急") ? "緊急傍受電文 / URGENT" : "TELEMETRY LOG / 解析済";
    organizationHeader = "広域通信傍受・海洋音響解析ネットワーク";
  } else if (
    p.includes("医療") ||
    p.includes("カルテ") ||
    p.includes("鑑定") ||
    p.includes("生体") ||
    p.includes("解剖") ||
    p.includes("科学") ||
    p.includes("分析") ||
    p.includes("研究所")
  ) {
    themeId = "medical_forensic";
    accentColor = "emerald";
    paperStyle = "clean_white";
    borderStyle = "minimal_line";
    fontFamily = "sans";
    stampText = "検体分析・医療機密 / BIO-LAB";
    organizationHeader = "先端生体科学鑑定室・緊急医療救護班";
  } else if (
    p.includes("極秘") ||
    p.includes("防衛") ||
    p.includes("公文書") ||
    p.includes("政府") ||
    p.includes("警察") ||
    p.includes("海保") ||
    p.includes("指令") ||
    p.includes("赤")
  ) {
    themeId = "official_report";
    accentColor = "crimson";
    paperStyle = "clean_white";
    borderStyle = "double_official";
    fontFamily = "serif";
    stampText = "極秘・取扱注意 / TOP SECRET";
    organizationHeader = "政府総合危機管理対策本部・特命調査室";
  } else if (
    p.includes("現場") ||
    p.includes("緊急") ||
    p.includes("警報") ||
    p.includes("フィールド") ||
    p.includes("救難")
  ) {
    themeId = "field_expedition";
    accentColor = "amber";
    paperStyle = "dossier_cream";
    borderStyle = "hazard_stripe";
    fontFamily = "sans";
    stampText = "現場至急報 / FIELD ALERT";
    organizationHeader = "現地前線対策本部・緊急捜索救難隊";
  } else if (
    p.includes("gm") ||
    p.includes("進行") ||
    p.includes("台本") ||
    p.includes("朗読")
  ) {
    themeId = p.includes("台本") || p.includes("朗読") ? "gm_script_book" : "gm_tactical_binder";
    accentColor = p.includes("台本") ? "crimson" : "indigo";
    paperStyle = "clean_white";
    borderStyle = "tech_corner";
    fontFamily = p.includes("台本") ? "serif" : "sans";
    stampText = "GM進行マスター専用";
    organizationHeader = `${projectTitle} ― GM進行・演出管理シート`;
  } else if (
    p.includes("モダン") ||
    p.includes("シンプル") ||
    p.includes("スッキリ") ||
    p.includes("現代")
  ) {
    themeId = "modern_sleek";
    accentColor = "slate";
    paperStyle = "clean_white";
    borderStyle = "minimal_line";
    fontFamily = "sans";
    stampText = "INVESTIGATION RECORD";
    organizationHeader = `${projectTitle} ― 調査資料アーカイブ`;
  } else {
    themeId = "classified_dossier";
    accentColor = "indigo";
    paperStyle = "dossier_cream";
    borderStyle = "double_official";
    fontFamily = "sans";
    stampText = "CONFIDENTIAL / 特命配布資料";
    organizationHeader = `${projectTitle} ― 特命対策チーム記録`;
  }

  return {
    nextDesign: {
      ...currentDesign,
      themeId,
      accentColor,
      paperStyle,
      borderStyle,
      fontFamily,
      stampText,
      organizationHeader,
      customPromptUsed: prompt,
    },
    explanation: `Geminiデザインエンジンにより「${THEME_PRESETS[themeId].name}」をベースに、用紙質感（${PAPER_STYLES[paperStyle].name}）・スタンプ（${stampText}）・発令ヘッダーを自動構成しました。`,
  };
}

export const BuiltinDistributionStudio: React.FC<DocumentDesignStudioProps> = ({
  project,
  onUpdateProject,
  saveError = false,
  onSendAiPrompt,
}) => {
  const [category, setCategory] = useState<StudioCategory>("handouts");
  const [handoutViewMode, setHandoutViewMode] = useState<
    "sheet" | "cards" | "daily_briefings" | "nagatsu_cards"
  >("sheet");
  const [briefingFilterMode, setBriefingFilterMode] = useState<
    "all" | "midday" | "start"
  >("all");
  const [specialCardFilterMode, setSpecialCardFilterMode] = useState<
    "all" | "day1to6" | "day7"
  >("all");
  const [selectedBriefingId, setSelectedBriefingId] = useState(DAILY_COMMANDER_BRIEFINGS[0]?.id ?? "");
  const [selectedPhaseCardId, setSelectedPhaseCardId] = useState(NAGATSU_PHASE_CARDS[0]?.id ?? "");
  const filteredBriefings = useMemo(
    () => DAILY_COMMANDER_BRIEFINGS.filter((briefing) =>
      briefingFilterMode === "all" || Boolean(briefing.isMidDayAddition) === (briefingFilterMode === "midday")
    ),
    [briefingFilterMode]
  );
  const activeBriefingId = filteredBriefings.find((briefing) => briefing.id === selectedBriefingId)?.id
    ?? filteredBriefings[0]?.id;
  const activePhaseCardId = NAGATSU_PHASE_CARDS.find((card) => card.id === selectedPhaseCardId)?.id
    ?? NAGATSU_PHASE_CARDS[0]?.id;
  const [selectedCharId, setSelectedCharId] = useState<string>((project.characters || [])[0]?.id || "pc-1");
  const [handoutSheetPage, setHandoutSheetPage] = useState<"all" | 1 | 2 | 3>("all");
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string>(
    (project.evidences || [])[0]?.id || ""
  );
  const [evidenceDayFilter, setEvidenceDayFilter] = useState<number | "all" | "glossary">("all");
  const [evidenceViewMode, setEvidenceViewMode] = useState<"cards_a4" | "single">("cards_a4");
  const [selectedVisualId, setSelectedVisualId] = useState<string>("vis-day1-white");
  const [visualOrientation, setVisualOrientation] = useState<"portrait" | "landscape_rotated">("landscape_rotated");
  const [visualMarginOverrides, setVisualMarginOverrides] = useState<Record<string, boolean>>({});
  const [selectedGmDay, setSelectedGmDay] = useState<number>(1);
  const [gmGuideViewMode, setGmGuideViewMode] = useState<"flowchart" | "daily_sheet">("flowchart");
  const [gmPrepTool, setGmPrepTool] = useState<
    "goal_boards" | "coin_tokens" | "whale_cards" | "whale_judge_sheet" | "nametags"
  >("goal_boards");
  const [selectedGoalBoardId, setSelectedGoalBoardId] = useState<string>(GM_GOAL_BOARDS[0]?.id ?? "goal-day1");
  const [whaleMtgFilter, setWhaleMtgFilter] = useState<
    "all" | "click_sound" | "japanese_meaning" | "abyss_only" | "day7_only"
  >("all");

  // 画面内テキスト直接編集モードは常にOFF（完成プレビュー固定）
  const isDirectEditMode = false;

  // Gemini デザイン生成プロンプト入力
  const [aiDesignPrompt, setAiDesignPrompt] = useState<string>("");
  const [aiDesignFeedback, setAiDesignFeedback] = useState<string>("");
  const [isDesignCustomizerOpen, setIsDesignCustomizerOpen] = useState<boolean>(false);

  // 保存フィードバック表示
  const [saveStatus, setSaveStatus] = useState<"saved" | "error" | "just_saved">("saved");
  useEffect(() => { setSaveStatus(saveError ? "error" : "saved"); }, [saveError]);
  const [lastSavedTime, setLastSavedTime] = useState<string>("自動同期中");
  const [svgZipStatus, setSvgZipStatus] = useState<"idle" | "exporting" | "done">("idle");

  // 印刷対象領域のRef
  const printableSheetRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLDivElement | null>(null);

  const scrollHandoutDocument = React.useCallback((id: string, kind: "briefing" | "phase-card") => {
    const canvas = previewCanvasRef.current;
    const target = printableSheetRef.current?.querySelector<HTMLElement>(
      `[data-handout-id="${CSS.escape(id)}"]${kind === "phase-card" ? '[data-handout-face="back"]' : ""}`
    );
    if (canvas && target) {
      canvas.scrollTo({ top: canvas.scrollTop + target.getBoundingClientRect().top - canvas.getBoundingClientRect().top - 16 });
    }
  }, []);

  useEffect(() => {
    if (category !== "handouts") return;
    if (handoutViewMode === "daily_briefings" && activeBriefingId) {
      scrollHandoutDocument(activeBriefingId, "briefing");
    } else if (handoutViewMode === "nagatsu_cards" && activePhaseCardId) {
      scrollHandoutDocument(activePhaseCardId, "phase-card");
    } else {
      previewCanvasRef.current?.scrollTo({ top: 0 });
    }
  }, [category, handoutViewMode, briefingFilterMode, activeBriefingId, activePhaseCardId, scrollHandoutDocument]);

  const selectHandoutDocument = (id: string, kind: "briefing" | "phase-card") => {
    if (kind === "briefing") setSelectedBriefingId(id);
    else setSelectedPhaseCardId(id);
    scrollHandoutDocument(id, kind);
  };

  const selectGoalBoardDocument = (id: string) => {
    setSelectedGoalBoardId(id);
    const canvas = previewCanvasRef.current;
    const target = printableSheetRef.current?.querySelector<HTMLElement>(
      `[data-goal-board-id="${CSS.escape(id)}"]`
    );
    if (canvas && target) {
      canvas.scrollTo({
        top: canvas.scrollTop + target.getBoundingClientRect().top - canvas.getBoundingClientRect().top - 16,
      });
    }
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 視覚ボード一覧（プロジェクトに未保存の場合は初期ボードを使用）
  const visualBoards = getDefaultVisualBoards(project);

  // 現在選択されているアイテムの特定
  const charactersList = project.characters || [];
  const activeChar =
    charactersList.find((c) => c.id === selectedCharId) || charactersList[0];

  // マスター証拠のマップ（最新の簡易タイトルと説明文・開示Day・並び順）
  const masterEvidenceMap = useMemo(() => {
    const map: Record<string, EvidenceItem> = {};
    (initialProject.evidences || []).forEach((e) => {
      map[e.id] = e;
    });
    return map;
  }, []);

  const masterEvidenceOrderMap = useMemo(() => {
    const orderMap: Record<string, number> = {};
    (initialProject.evidences || []).forEach((e, idx) => {
      orderMap[e.id] = idx;
    });
    return orderMap;
  }, []);

  const allEvidences = useMemo(() => {
    const existingList = project.evidences || [];
    const existingIds = new Set(existingList.map((e) => e?.id));
    const missingMasterEvidences =
      project.id === "project-deep-sea"
        ? (initialProject.evidences || []).filter((me) => !existingIds.has(me.id))
        : [];
    return [...existingList, ...missingMasterEvidences]
      .filter(
        (e) =>
          e &&
          e.id !== "ev-coda-spectrogram" &&
          e.id !== "ev-folk-song-rhythm" &&
          e.id !== "ev-volcano-chain-log" &&
          e.id !== "ev-torishima-sonar-time" &&
          e.id !== "ev-day1-rescue-time" &&
          !(e.title || "").includes("古謡") &&
          !(e.title || "").includes("スペクトログラム") &&
          !(e.title || "").includes("スペクロログラム") &&
          !(e.title || "").includes("距離観測データ") &&
          !(e.title || "").includes("ソノブイ探知記録") &&
          !(e.title || "").includes("目撃時刻調書")
      )
      .map((e) => {
        const master = masterEvidenceMap[e.id];
        return master
          ? {
              ...e,
              title: master.title,
              frontTitleHtml: master.frontTitleHtml ?? e.frontTitleHtml,
              description: master.description,
              glossaryNote: e.glossaryNote ?? master.glossaryNote,
              foundPhase: master.foundPhase,
              acquisitionCondition: master.acquisitionCondition ?? e.acquisitionCondition,
            }
          : e;
      })
      .sort((a, b) => {
        const orderA = masterEvidenceOrderMap[a.id] ?? 9999;
        const orderB = masterEvidenceOrderMap[b.id] ?? 9999;
        return orderA - orderB;
      });
  }, [project.evidences, masterEvidenceMap, masterEvidenceOrderMap]);
  const filteredEvidences =
    evidenceDayFilter === "all"
      ? allEvidences
      : evidenceDayFilter === "glossary"
      ? allEvidences.filter((e) => Boolean(e.glossaryNote))
      : allEvidences.filter((e) => e.foundPhase === evidenceDayFilter);

  const activeEvidence =
    allEvidences.find((e) => e.id === selectedEvidenceId) ||
    filteredEvidences[0] ||
    allEvidences[0];

  const activeVisual =
    visualBoards.find((v) => v.id === selectedVisualId) || visualBoards[0];

  const timelineList =
    Array.isArray(project.timeline) && project.timeline.length > 0
      ? project.timeline
      : initialProject.timeline;
  const allGmProgressionSteps = useMemo(
    () => [PRE_GAME_TIMELINE_STEP, ...timelineList],
    [timelineList]
  );
  const activeTimelineStep =
    allGmProgressionSteps.find((t) => t.dayNumber === selectedGmDay) || timelineList[0];

  const activeGmNote = getGmNoteForDay(project, selectedGmDay);

  // 現在のドキュメントキーとデザイン設定
  const currentDocKey =
    category === "handouts"
      ? `ho-${activeChar?.id || "pc-1"}`
      : category === "evidences"
      ? `ev-${activeEvidence?.id || "default"}`
      : category === "visuals"
      ? `vis-${activeVisual?.id || "default"}`
      : `gm-day-${selectedGmDay}`;

  const currentDesign = getDesignForKey(
    project,
    currentDocKey,
    category,
    activeEvidence?.category
  );

  const accent = ACCENT_STYLES[currentDesign.accentColor] || ACCENT_STYLES.indigo;
  const paper = PAPER_STYLES[currentDesign.paperStyle] || PAPER_STYLES.clean_white;
  const fontClass =
    currentDesign.fontFamily === "serif"
      ? "font-serif"
      : currentDesign.fontFamily === "mono"
      ? "font-mono"
      : "font-sans";

  const saveFeedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (saveFeedbackTimer.current) clearTimeout(saveFeedbackTimer.current);
  }, []);

  const updateProjectAndNotify = (updater: MMProject | ((prev: MMProject) => MMProject)) => {
    if (saveFeedbackTimer.current) clearTimeout(saveFeedbackTimer.current);
    const saved = onUpdateProject(updater);
    setSaveStatus(saved ? "just_saved" : "error");
    if (saved) {
      setLastSavedTime(new Date().toLocaleTimeString());
      saveFeedbackTimer.current = setTimeout(() => setSaveStatus("saved"), 2500);
    }
    return saved;
  };

  // 明示的な「保存」ボタン押下処理（キーボードショートカット Cmd/Ctrl+S 対応）
  const handleManualSave = () => {
    updateProjectAndNotify((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
    }));
  };



  // デザイン設定の更新
  const handleUpdateDesign = (partial: Partial<DocumentDesignOverride>) => {
    const nextDesign: DocumentDesignOverride = {
      ...currentDesign,
      ...partial,
    };
    updateProjectAndNotify((prev) => ({
      ...prev,
      documentDesigns: {
        ...(prev.documentDesigns || {}),
        [currentDocKey]: nextDesign,
      },
    }));
  };

  // テーマプリセットの一括適用
  const handleSelectThemePreset = (themeId: DocumentThemeId) => {
    const preset = THEME_PRESETS[themeId];
    handleUpdateDesign({
      themeId,
      accentColor: preset.defaultAccent,
      paperStyle: preset.defaultPaper,
      borderStyle: preset.defaultBorder,
      fontFamily: preset.defaultFont,
      stampText: preset.defaultStamp,
      organizationHeader: preset.defaultHeader,
    });
  };

  // Gemini AI によるデザイン枠生成・適用
  const handleApplyAiDesign = (customPrompt?: string) => {
    const targetPrompt = (customPrompt ?? aiDesignPrompt).trim();
    if (!targetPrompt) return;

    const { nextDesign, explanation } = generateDesignFromAiPrompt(
      targetPrompt,
      currentDesign,
      project.title
    );
    handleUpdateDesign(nextDesign);
    setAiDesignFeedback(explanation);
    if (!customPrompt) {
      setAiDesignPrompt("");
    }
  };

  // ① キャラクター＆ハンドアウトの直接更新ヘルパー
  const handleUpdateActiveChar = (updater: (c: Character) => Character) => {
    if (!activeChar) return;
    updateProjectAndNotify((prev) => ({
      ...prev,
      characters: (prev.characters || []).map((c) => (c.id === activeChar.id ? updater(c) : c)),
    }));
  };

  // ② 証拠資料の直接更新ヘルパー
  const handleUpdateActiveEvidence = (updater: (ev: EvidenceItem) => EvidenceItem) => {
    if (!activeEvidence) return;
    updateProjectAndNotify((prev) => ({
      ...prev,
      evidences: (prev.evidences || []).map((e) => (e.id === activeEvidence.id ? updater(e) : e)),
    }));
  };

  const handleAddNewEvidence = () => {
    const newId = `ev-${Date.now()}`;
    const newEv: EvidenceItem = {
      id: newId,
      title: "新規調査記録・証拠資料",
      description:
        "ここに証拠の詳細テキストを入力してください。デザイン画面内で直接クリックして文章を編集・保存できます。",
      ownerId: "all",
      foundPhase: typeof evidenceDayFilter === "number" ? evidenceDayFilter : 1,
      visibility: "public",
      category: "document",
      acquisitionCondition: "調査アクションまたはフェーズ進行により開示",
    };
    updateProjectAndNotify((prev) => ({
      ...prev,
      evidences: [...(prev.evidences || []), newEv],
    }));
    setSelectedEvidenceId(newId);
  };

  // ③ 全体提示ビジュアルボードの更新ヘルパー
  const handleUpdateActiveVisual = (updater: (v: VisualBoardItem) => VisualBoardItem) => {
    if (!activeVisual) return;
    const currentBoards = getDefaultVisualBoards(project);
    const updatedBoards = currentBoards.map((b) =>
      b.id === activeVisual.id ? updater(b) : b
    );
    updateProjectAndNotify((prev) => ({
      ...prev,
      visualBoards: updatedBoards,
    }));
  };

  const handleAddCustomVisualBoard = () => {
    const newId = `vis-custom-${Date.now()}`;
    const newBoard: VisualBoardItem = {
      id: newId,
      title: "新規 全体提示マップ・現場写真資料",
      subtitle: "プレイヤー全員に公開・提示する視覚資料シート",
      boardType: "custom_image",
      dayNumber: 1,
      captionTitle: "【視覚資料・現場解説】",
      captionBody:
        "ここに地図や写真に関する解説テキストを入力してください。上の「画像をアップロード」ボタンから手持ちの画像・図面を配置することも可能です。",
      annotations: [
        "注目ポイント①：クリックして注釈テキストを直接編集できます",
        "注目ポイント②：現場の位置関係や目撃情報をここに記載します",
      ],
      showGmSecrets: false,
    };
    const currentBoards = getDefaultVisualBoards(project);
    updateProjectAndNotify((prev) => ({
      ...prev,
      visualBoards: [...currentBoards, newBoard],
    }));
    setSelectedVisualId(newId);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleUpdateActiveVisual((v) => ({
          ...v,
          imageUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  // ④ GM進行資料（タイムライン＆GMノート）の更新ヘルパー
  const handleUpdateActiveTimelineStep = (updater: (step: IncidentStep) => IncidentStep) => {
    if (!activeTimelineStep) return;
    updateProjectAndNotify((prev) => ({
      ...prev,
      timeline: (prev.timeline || []).map((t) =>
        t.dayNumber === activeTimelineStep.dayNumber ? updater(t) : t
      ),
    }));
  };

  const handleUpdateActiveGmNote = (updater: (note: GmProgressionNote) => GmProgressionNote) => {
    const currentNote = getGmNoteForDay(project, selectedGmDay);
    const updatedNote = updater(currentNote);
    updateProjectAndNotify((prev) => ({
      ...prev,
      gmNotes: {
        ...(prev.gmNotes || {}),
        [selectedGmDay]: updatedNote,
      },
    }));
  };

  // デザインされたシートをそのままA4/PDF印刷する関数
  const handlePrintDesignedSheet = () => {
    if (category === "gm_prep" && gmPrepTool === "goal_boards") {
      handlePrintGmGoalBoards();
      return;
    }
    if (category === "gm_prep" && gmPrepTool === "coin_tokens") {
      handlePrintGmCoinTokens();
      return;
    }
    if (category === "gm_prep" && gmPrepTool === "whale_cards") {
      handlePrintWhaleMtgCards(whaleMtgFilter);
      return;
    }
    // 全体提示の地図・写真カテゴリの場合は、A4用紙（余白0mm・画像のみ最大化・90度回転配置）で印刷
    if (category === "visuals" && activeVisual?.imageUrl) {
      const imgUrl = activeVisual.imageUrl;
      const isRotated = visualOrientation === "landscape_rotated";
      const isWithMargin =
        visualMarginOverrides[activeVisual.id] ??
        activeVisual.hasWhiteMargin ??
        (activeVisual.id === "vis-day2-aerial");

      const printWin = document.createElement("iframe");
      printWin.style.position = "fixed";
      printWin.style.right = "0";
      printWin.style.bottom = "0";
      printWin.style.width = "0";
      printWin.style.height = "0";
      printWin.style.border = "0";
      document.body.appendChild(printWin);

      const doc = printWin.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>&nbsp;</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      background: #ffffff;
    }
    .print-wrapper {
      position: relative;
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    ${
      isRotated
        ? isWithMargin
          ? `
    /* 横長画像を90度回転＋適度な白い余白（88%縮小でA4用紙に美しいマージンを形成） */
    .print-img {
      position: absolute;
      width: 88vh;
      height: 88vw;
      max-width: none;
      max-height: none;
      object-fit: contain;
      transform: rotate(90deg);
      transform-origin: center center;
    }
    `
          : `
    /* 横長画像を90度回転させてA4縦用紙（210mm × 297mm）めいっぱいに最大化 */
    .print-img {
      position: absolute;
      width: 100vh;
      height: 100vw;
      max-width: none;
      max-height: none;
      object-fit: contain;
      transform: rotate(90deg);
      transform-origin: center center;
    }
    `
        : isWithMargin
        ? `
    .print-img {
      width: 88vw;
      height: 88vh;
      object-fit: contain;
    }
    `
        : `
    .print-img {
      width: 100vw;
      height: 100vh;
      object-fit: contain;
    }
    `
    }
  </style>
</head>
<body>
  <div class="print-wrapper">
    <img src="${imgUrl}" class="print-img" alt="${activeVisual.title}" />
  </div>
</body>
</html>`);
        doc.close();
        setTimeout(() => {
          printWin.contentWindow?.focus();
          printWin.contentWindow?.print();
          setTimeout(() => {
            if (document.body.contains(printWin)) {
              document.body.removeChild(printWin);
            }
          }, 3000);
        }, 800);
      }
      return;
    }

    if (!printableSheetRef.current) return;

    // 一時的に直接編集モードの補助ボタン等を非表示にしたHTMLを取得するため、クローンを作成してinput/textareaをテキスト化
    const clone = printableSheetRef.current.cloneNode(true) as HTMLElement;

    // クローン内のtextareaとinputの現在値をプレーンテキスト要素に置換（印刷時にスクロールバー等で切れないようにする）
    const origTextareas = printableSheetRef.current.querySelectorAll("textarea");
    const cloneTextareas = clone.querySelectorAll("textarea");
    origTextareas.forEach((orig, idx) => {
      const target = cloneTextareas[idx];
      if (target) {
        const div = document.createElement("div");
        div.className = target.className;
        div.style.whiteSpace = "pre-wrap";
        div.style.wordBreak = "break-word";
        div.style.border = "none";
        div.style.background = "transparent";
        div.style.padding = "0";
        div.textContent = orig.value;
        target.parentNode?.replaceChild(div, target);
      }
    });

    const origInputs = printableSheetRef.current.querySelectorAll("input[type='text'], input[type='number']");
    const cloneInputs = clone.querySelectorAll("input[type='text'], input[type='number']");
    origInputs.forEach((orig, idx) => {
      const target = cloneInputs[idx];
      if (target) {
        const span = document.createElement("span");
        span.className = target.className;
        span.style.border = "none";
        span.style.background = "transparent";
        span.textContent = (orig as HTMLInputElement).value;
        target.parentNode?.replaceChild(span, target);
      }
    });

    // 印刷不要な操作ボタン（.no-print）を除去
    clone.querySelectorAll(".no-print").forEach((el) => el.remove());

    const htmlContent = clone.outerHTML;
    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const isB5HandoutSheet = category === "handouts" && handoutViewMode === "sheet";
    const isSingleEvidenceSheet = category === "evidences" && evidenceViewMode === "single";
    const isNametagSheet = category === "gm_prep";
    const isLandscapeDuplexCardSheet =
      category === "handouts" && handoutViewMode === "nagatsu_cards";
    const isDuplexCardSheet =
      (category === "handouts" &&
        (handoutViewMode === "cards" || handoutViewMode === "nagatsu_cards")) ||
      (category === "evidences" && evidenceViewMode === "cards_a4");
    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${project.title} - デザイン配布資料印刷</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page {
      size: ${
        isLandscapeDuplexCardSheet
          ? "A4 landscape"
          : isSingleEvidenceSheet || isB5HandoutSheet
          ? "B5 portrait"
          : "A4 portrait"
      };
      margin: ${
        isDuplexCardSheet
          ? "0"
          : isNametagSheet
          ? "7mm 10mm"
          : isB5HandoutSheet
          ? "8mm 9mm"
          : isSingleEvidenceSheet
          ? "12mm"
          : "8mm"
      };
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html {
      margin: 0;
      padding: 0;
      background: #ffffff;
    }
    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-size: ${isB5HandoutSheet ? "10pt" : "11px"};
      line-height: ${isB5HandoutSheet ? "1.5" : "1.45"};
    }
    .page-break-before {
      page-break-before: always !important;
      break-before: page !important;
    }
    @media print {
      ${
        isDuplexCardSheet
          ? `
      body > div {
        padding: 0 !important;
        margin: 0 !important;
        border: none !important;
        max-width: none !important;
        box-shadow: none !important;
      }
      `
          : ""
      }
      .duplex-sheet-block {
        margin: 0 !important;
        padding: 0 !important;
      }
      .duplex-a4-page {
        position: relative !important;
        width: 210mm !important;
        height: 297mm !important;
        padding: 12.5mm 10mm !important;
        margin: 0 auto !important;
        border: none !important;
        border-radius: 0 !important;
        background: #ffffff !important;
        box-shadow: none !important;
        page-break-after: always !important;
        break-after: page !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        overflow: hidden !important;
      }
      .duplex-sheet-block:last-child .duplex-a4-page {
        page-break-after: auto !important;
        break-after: auto !important;
      }
      .duplex-cut-guide-h-top,
      .duplex-cut-guide-h,
      .duplex-cut-guide-h-bottom {
        position: absolute !important;
        left: 3mm !important;
        right: 3mm !important;
        height: 0 !important;
        border-top: 0.25mm dashed #94a3b8 !important;
        transform: translateY(-0.125mm) !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      .duplex-cut-guide-h-top {
        top: 9.5mm !important;
      }
      .duplex-cut-guide-h {
        top: 148.5mm !important;
      }
      .duplex-cut-guide-h-bottom {
        top: 287.5mm !important;
      }
      .duplex-cut-guide-v-left,
      .duplex-cut-guide-v,
      .duplex-cut-guide-v-right {
        position: absolute !important;
        top: 3mm !important;
        bottom: 3mm !important;
        width: 0 !important;
        border-left: 0.25mm dashed #94a3b8 !important;
        transform: translateX(-0.125mm) !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      .duplex-cut-guide-v-left {
        left: 7mm !important;
      }
      .duplex-cut-guide-v {
        left: 105mm !important;
      }
      .duplex-cut-guide-v-right {
        left: 203mm !important;
      }
      .duplex-card-grid {
        position: relative !important;
        z-index: 1 !important;
        display: grid !important;
        grid-template-columns: 92mm 92mm !important;
        grid-template-rows: 133mm 133mm !important;
        column-gap: 6mm !important;
        row-gap: 6mm !important;
        width: 190mm !important;
        height: 272mm !important;
        margin: 0 auto !important;
      }
      .card-face-134mm {
        position: relative !important;
        z-index: 1 !important;
        width: 92mm !important;
        height: 133mm !important;
        min-height: 133mm !important;
        max-height: 133mm !important;
        padding: 3.6mm !important;
        box-shadow: none !important;
        overflow: hidden !important;
      }
      .card-body-12px {
        font-size: 14px !important;
      }
      .card-glossary-12px {
        font-size: 12px !important;
      }
      .card-front-title-20px {
        font-size: 20px !important;
        line-height: 1.375 !important;
      }
      .briefing-title-15px {
        font-size: 15.5px !important;
      }
      .briefing-subhead-13px {
        font-size: 13.5px !important;
      }
      .briefing-body-13px {
        font-size: 13px !important;
      }
      .card-empty-slot {
        width: 92mm !important;
        height: 133mm !important;
        min-height: 133mm !important;
        max-height: 133mm !important;
        border: none !important;
        background: transparent !important;
      }
      /* 長津メモ専用：A4横置き・4面（133mm × 92mm 横長カード・両面印刷対応） */
      .duplex-a4-page-landscape {
        position: relative !important;
        width: 297mm !important;
        height: 210mm !important;
        padding: 10mm 12.5mm !important;
        margin: 0 auto !important;
        border: none !important;
        border-radius: 0 !important;
        background: #ffffff !important;
        box-shadow: none !important;
        page-break-after: always !important;
        break-after: page !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        overflow: hidden !important;
      }
      .duplex-sheet-block:last-child .duplex-a4-page-landscape {
        page-break-after: auto !important;
        break-after: auto !important;
      }
      .duplex-cut-guide-land-h-top,
      .duplex-cut-guide-land-h,
      .duplex-cut-guide-land-h-bottom {
        position: absolute !important;
        left: 3mm !important;
        right: 3mm !important;
        height: 0 !important;
        border-top: 0.25mm dashed #94a3b8 !important;
        transform: translateY(-0.125mm) !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      .duplex-cut-guide-land-h-top {
        top: 7mm !important;
      }
      .duplex-cut-guide-land-h {
        top: 105mm !important;
      }
      .duplex-cut-guide-land-h-bottom {
        top: 203mm !important;
      }
      .duplex-cut-guide-land-v-left,
      .duplex-cut-guide-land-v,
      .duplex-cut-guide-land-v-right {
        position: absolute !important;
        top: 3mm !important;
        bottom: 3mm !important;
        width: 0 !important;
        border-left: 0.25mm dashed #94a3b8 !important;
        transform: translateX(-0.125mm) !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      .duplex-cut-guide-land-v-left {
        left: 9.5mm !important;
      }
      .duplex-cut-guide-land-v {
        left: 148.5mm !important;
      }
      .duplex-cut-guide-land-v-right {
        left: 287.5mm !important;
      }
      .duplex-card-grid-landscape {
        position: relative !important;
        z-index: 1 !important;
        display: grid !important;
        grid-template-columns: 133mm 133mm !important;
        grid-template-rows: 92mm 92mm !important;
        column-gap: 6mm !important;
        row-gap: 6mm !important;
        width: 272mm !important;
        height: 190mm !important;
        margin: 0 auto !important;
      }
      .card-face-landscape-133x92 {
        position: relative !important;
        z-index: 1 !important;
        width: 133mm !important;
        height: 92mm !important;
        min-height: 92mm !important;
        max-height: 92mm !important;
        padding: 3.4mm 4.2mm !important;
        box-shadow: none !important;
        overflow: hidden !important;
      }
      .card-empty-slot-landscape {
        width: 133mm !important;
        height: 92mm !important;
        min-height: 92mm !important;
        max-height: 92mm !important;
        border: none !important;
        background: transparent !important;
      }
      .nametag-print-sheet {
        position: relative !important;
        width: 190mm !important;
        height: auto !important;
        max-height: 282mm !important;
        margin: 0 auto !important;
        padding: 0 !important;
        border: none !important;
        background: #ffffff !important;
        box-shadow: none !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .nametag-grid-print {
        display: grid !important;
        grid-template-columns: 93mm 93mm !important;
        grid-template-rows: 64mm 64mm 64mm 64mm !important;
        column-gap: 4mm !important;
        row-gap: 4mm !important;
        width: 190mm !important;
        height: 268mm !important;
        margin: 0 auto !important;
      }
      .nametag-card-print {
        position: relative !important;
        width: 93mm !important;
        height: 64mm !important;
        min-height: 64mm !important;
        max-height: 64mm !important;
        box-sizing: border-box !important;
        border: 1px dashed #94a3b8 !important;
        background: #ffffff !important;
        padding: 4mm 5mm !important;
        box-shadow: none !important;
        overflow: hidden !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
        align-items: center !important;
        text-align: center !important;
      }
    }
    ruby {
      ruby-align: center;
      white-space: nowrap;
    }
    rt {
      font-size: 7.5px !important;
      line-height: 1 !important;
      letter-spacing: -0.02em !important;
    }
  </style>
</head>
<body>
  ${htmlContent}
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 3000);
      }, 600);
    }
  };

  // 全キャラクターの個人ハンドアウト（B5規格）を一括印刷
  const handlePrintAllCharactersB5 = () => {
    printCharacterHandoutsB5(project.characters, project.title);
  };

  // 全体掲示用・Day別目的シート（A4横置き・全10枚または指定1枚）を印刷 / PDF保存
  const handlePrintGmGoalBoards = (targetBoardId?: string) => {
    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const formatLineHtml = (line: string) => {
      const parts = line.split(/(［[A-ZＡ-Ｚ]］|（[^）]+）)/g);
      return parts
        .map((part) => {
          if (/^［[A-ZＡ-Ｚ]］$/.test(part)) {
            const letter = escapeHtml(part.slice(1, -1));
            return `<span class="inline-flex items-center justify-center rounded-xl border-[5px] border-slate-900 bg-amber-100 px-4 py-1 mx-2 text-slate-950 font-black whitespace-nowrap">［${letter}］</span>`;
          }
          if (part.startsWith("（") && part.endsWith("）")) {
            return `<span class="inline-block whitespace-nowrap ml-3 text-indigo-900 font-black">${escapeHtml(part)}</span>`;
          }
          return escapeHtml(part);
        })
        .join("");
    };

    const formatLineHtmlWithBreaks = (line: string): string => {
      const sublines = line.split("\n");
      if (sublines.length === 1) {
        return `<div class="leading-tight">${formatLineHtml(sublines[0])}</div>`;
      }
      return sublines
        .map((sub) => `<div class="leading-tight">${formatLineHtml(sub)}</div>`)
        .join('<div class="h-3"></div>');
    };

    const targetBoards = targetBoardId
      ? GM_GOAL_BOARDS.filter((b) => b.id === targetBoardId)
      : GM_GOAL_BOARDS;

    const pagesHtml = targetBoards
      .map((board) => {
        return `
        <div class="goal-a4-landscape-page">
          <div class="goal-inner-frame">
            <div class="flex items-center justify-between border-b-4 border-slate-900 pb-4">
              <div class="flex items-center gap-4">
                <span class="rounded-lg bg-slate-900 px-6 py-2 text-3xl font-black tracking-widest text-white">
                  ${escapeHtml(board.phaseBadge)}
                </span>
                <span class="text-3xl font-black tracking-widest text-slate-900">
                  全体目的・達成ミッション
                </span>
              </div>
              <span class="font-mono text-sm font-bold text-slate-400">
                ${escapeHtml(project.title)} / SHEET ${String(board.sheetNumber).padStart(2, "0")}
              </span>
            </div>

            <div class="flex-1 flex flex-col items-center justify-center text-center px-4">
              <div class="w-full font-black tracking-tight text-slate-950 leading-tight" style="font-size: 48px;">
                ${formatLineHtmlWithBreaks(board.line1)}
              </div>
              ${
                board.line2
                  ? `
                <div class="my-7 w-4/5 border-t-4 border-dashed border-slate-300"></div>
                <div class="w-full font-black tracking-tight text-slate-950 leading-tight" style="font-size: 48px;">
                  ${formatLineHtmlWithBreaks(board.line2)}
                </div>
              `
                  : ""
              }
            </div>
          </div>
        </div>`;
      })
      .join("\n");

    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.title)} - 全体掲示用・Day別目的シート（A4横置き）</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page {
      size: A4 landscape;
      margin: 0;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
    }
    .goal-a4-landscape-page {
      width: 297mm;
      height: 210mm;
      padding: 12mm 14mm;
      margin: 0 auto;
      background: #ffffff;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
      display: flex;
    }
    .goal-a4-landscape-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .goal-inner-frame {
      width: 100%;
      height: 100%;
      border: 5px solid #0f172a;
      border-radius: 12px;
      padding: 10mm 12mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #ffffff;
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 3000);
      }, 700);
    }
  };

  // 海図用コイントークンシート（コイン直径2.49cm対応・切り抜き直径2.6cm ＝ 26mm・A4縦1枚一括）を印刷 / PDF保存
  const handlePrintGmCoinTokens = () => {
    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const renderTokenHtml = (tok: CoinTokenItem) => {
      const svgIcon = getCoinTokenSvgString(tok.kind, tok.rimHex);
      const isTwoLine = Boolean(tok.mainLine2);
      return `
        <div class="token-cell">
          <div class="token-cut-outer" style="background-color: ${tok.bgHex}; border-color: ${tok.rimHex};">
            <div class="token-coin-guide" style="border-color: ${tok.rimHex};">
              <div class="token-icon-wrap">${svgIcon}</div>
              ${
                isTwoLine
                  ? `
                  <div class="token-main-2line" style="color: ${tok.textHex};">
                    <span>${escapeHtml(tok.mainLine1)}</span>
                    <span class="token-divider-line" style="background-color: ${tok.rimHex};"></span>
                    <span>${escapeHtml(tok.mainLine2 || "")}</span>
                  </div>
                `
                  : `
                  <div class="token-main-1line" style="color: ${tok.textHex};">
                    ${escapeHtml(tok.mainLine1)}
                  </div>
                  ${
                    tok.bottomBadge
                      ? `<div class="token-bottom-badge" style="background-color: ${tok.rimHex};">${escapeHtml(
                          tok.bottomBadge
                        )}</div>`
                      : ""
                  }
                `
              }
            </div>
          </div>
          <div class="token-caption">${escapeHtml(tok.topSubLabel)}</div>
        </div>
      `;
    };

    const sectionsHtml = GM_COIN_TOKEN_SECTIONS.map(
      (sec) => `
      <div class="token-section">
        <div class="token-section-header">
          <span class="token-section-title">${escapeHtml(sec.sectionTitle)}</span>
          <span class="token-section-note">${escapeHtml(sec.usageNote)}</span>
        </div>
        <div class="token-grid">
          ${sec.tokens.map(renderTokenHtml).join("")}
        </div>
      </div>
    `
    ).join("");

    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.title)} - 海図用コイントークン印刷シート（コイン直径2.49cm対応 / 切り抜き直径2.6cm）</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 12mm;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
    }
    .sheet-header {
      border-bottom: 2.5px solid #0f172a;
      padding-bottom: 3mm;
      margin-bottom: 4mm;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .sheet-title {
      font-size: 14pt;
      font-weight: 900;
      letter-spacing: 0.04em;
    }
    .sheet-subtitle {
      font-size: 8.5pt;
      font-weight: 700;
      color: #334155;
      margin-top: 1mm;
    }
    .sheet-spec-badge {
      font-size: 8.5pt;
      font-weight: 800;
      background: #0f172a;
      color: #ffffff;
      padding: 1.5mm 3mm;
      border-radius: 1.5mm;
    }
    .token-section {
      border: 1.2px solid #cbd5e1;
      border-radius: 2.5mm;
      padding: 3mm 4mm;
      margin-bottom: 3.8mm;
      background: #ffffff;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .token-section-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1px dashed #cbd5e1;
      padding-bottom: 1.5mm;
      margin-bottom: 3mm;
    }
    .token-section-title {
      font-size: 9.5pt;
      font-weight: 900;
      color: #0f172a;
    }
    .token-section-note {
      font-size: 7.5pt;
      font-weight: 600;
      color: #475569;
    }
    .token-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 4mm 5.5mm;
      align-items: center;
    }
    .token-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    /* 外側切り抜き円：直径 26.2mm（2.62cm ＝ コイン2.49cmより少し大きめ） */
    .token-cut-outer {
      width: 26.2mm;
      height: 26.2mm;
      border-radius: 9999px;
      border: 1.4px dashed;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    /* 内側コイン実寸リング：直径 24.9mm（2.49cm）太枠 */
    .token-coin-guide {
      width: 24.9mm;
      height: 24.9mm;
      border-radius: 9999px;
      border: 1.7mm solid;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0.8mm;
      overflow: hidden;
    }
    .token-icon-wrap {
      line-height: 1;
      margin-bottom: 0.4mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .token-main-1line {
      font-size: 11.5pt;
      font-weight: 900;
      line-height: 1.05;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }
    .token-main-2line {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 9.6pt;
      font-weight: 900;
      line-height: 1.08;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }
    .token-divider-line {
      width: 14mm;
      height: 0.45mm;
      margin: 0.5mm 0;
      border-radius: 1mm;
      opacity: 0.65;
    }
    .token-bottom-badge {
      margin-top: 0.7mm;
      font-size: 6.5pt;
      font-weight: 900;
      color: #ffffff;
      padding: 0.2mm 2mm;
      border-radius: 2mm;
      line-height: 1.15;
    }
    .token-caption {
      margin-top: 1mm;
      font-size: 6.5pt;
      font-family: monospace;
      font-weight: 700;
      color: #64748b;
    }
    .sheet-footer {
      margin-top: 2mm;
      font-size: 7.5pt;
      color: #475569;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="sheet-header">
    <div>
      <div class="sheet-title">${escapeHtml(project.title)} ― 海図用コイントークン印刷シート</div>
      <div class="sheet-subtitle">✂ 外側の破線円（直径2.62cm）または内側の太枠円（コイン実寸・直径2.49cm）に沿って切り抜き、コインに貼り付けてご使用ください</div>
    </div>
    <div class="sheet-spec-badge">A4 等倍（100%）印刷 ／ 2.49cmコイン対応（外径2.62cm）</div>
  </div>
  ${sectionsHtml}
  <div class="sheet-footer">
    <span>収録数：ソノブイ×3 ／ 遭難船×1 ／ 巡視船×1 ／ 暗礁×2 ／ 火山噴火・海底噴火×6 ／ 火山性微動×6 （計19個 ＋ 予備8個）</span>
    <span>※印刷時は「倍率100%（実際のサイズ）」を選択してください</span>
  </div>
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 3000);
      }, 700);
    }
  };

  // GM用 クジラ言語 アナログ判定早見表（A4縦・ゆとり3頁構成）を印刷 / PDF保存
  const handlePrintWhaleJudgeSheet = () => {
    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const renderCategoryGroupHtml = (group: WhaleJudgeCategoryGroup) => {
      const rowsHtml = group.rows
        .map(
          (row) => `
          <tr>
            <td class="col-seq">
              <div class="seq-wrap">
                <span class="sound-pill">${escapeHtml(row.w1Code)} ${escapeHtml(row.w1Sound)}</span>
                <span class="plus-mark">＋</span>
                <span class="sound-pill">${escapeHtml(row.w2Code)} ${escapeHtml(row.w2Sound)}</span>
              </div>
            </td>
            <td class="col-jp">${escapeHtml(row.meaningPair)}</td>
            <td class="col-out${row.isSpecialEcho ? " special-out" : ""}">${escapeHtml(row.outcome)}</td>
          </tr>`
        )
        .join("");

      return `
        <div class="cat-block">
          <div class="cat-header" style="background-color: ${group.accentHex};">
            ${escapeHtml(group.title)}
          </div>
          <table class="judge-table">
            <thead>
              <tr>
                <th class="col-seq">並べる順番（1枚目 ＋ 2枚目）</th>
                <th class="col-jp">日本語の意味</th>
                <th class="col-out">GMが伝えるクジラの反応</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>`;
    };

    // 1頁目：①挨拶・盟約（2）＋ ②火山・敵・餌（9）＋ ③親子クジラ（5）＝ 16組
    const page1GroupsHtml = WHALE_JUDGE_CATEGORY_GROUPS.slice(0, 3)
      .map(renderCategoryGroupHtml)
      .join("");
    // 2頁目：④方角（10）＋ ⑤海域・島名（9）＝ 19組
    const page2GroupsHtml = WHALE_JUDGE_CATEGORY_GROUPS.slice(3)
      .map(renderCategoryGroupHtml)
      .join("");

    const halfCount = Math.ceil(WHALE_WORD_ORDERED_LIST.length / 2);
    const leftWords = WHALE_WORD_ORDERED_LIST.slice(0, halfCount);
    const rightWords = WHALE_WORD_ORDERED_LIST.slice(halfCount);
    const vocabRowsHtml = leftWords
      .map((lw, idx) => {
        const rw = rightWords[idx];
        return `
          <tr>
            <td class="v-code">${escapeHtml(lw.code)}</td>
            <td class="v-sound">${escapeHtml(lw.onomatopoeia)}</td>
            <td class="v-jp">${escapeHtml(lw.meaning)}${
              lw.isLockedInitial ? ' <span class="init-tag">初期確定</span>' : ""
            }</td>
            <td class="v-sep"></td>
            <td class="v-code">${rw ? escapeHtml(rw.code) : ""}</td>
            <td class="v-sound">${rw ? escapeHtml(rw.onomatopoeia) : ""}</td>
            <td class="v-jp">${
              rw
                ? `${escapeHtml(rw.meaning)}${
                    rw.isLockedInitial ? ' <span class="init-tag">初期確定</span>' : ""
                  }`
                : ""
            }</td>
          </tr>`;
      })
      .join("");

    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.title)} - GM用 クジラ言語 アナログ判定早見表（A4・3頁）</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
    }
    .a4-sheet {
      width: 210mm;
      height: 296mm;
      padding: 9mm 10mm 8mm;
      margin: 0 auto;
      background: #ffffff;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
      display: flex;
      flex-direction: column;
      gap: 3.5mm;
      overflow: hidden;
    }
    .a4-sheet:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .sheet-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 0.7mm solid #0f172a;
      padding-bottom: 1.8mm;
      flex-shrink: 0;
    }
    .sheet-title {
      font-size: 13pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.25;
    }
    .sheet-sub {
      font-size: 7.5pt;
      font-weight: 700;
      color: #475569;
      margin-bottom: 0.5mm;
    }
    .page-badge {
      font-size: 8.5pt;
      font-weight: 900;
      color: #ffffff;
      background: #1e293b;
      padding: 1mm 3mm;
      border-radius: 1.2mm;
      font-family: monospace;
      white-space: nowrap;
    }
    .rules-box {
      border: 0.5mm solid #334155;
      background: #f8fafc;
      border-radius: 1.8mm;
      padding: 2.5mm 3.5mm;
      font-size: 7.8pt;
      line-height: 1.48;
      flex-shrink: 0;
    }
    .rules-title {
      font-weight: 900;
      font-size: 8.5pt;
      color: #0f172a;
      margin-bottom: 1mm;
    }
    .cat-block {
      flex-shrink: 0;
    }
    .cat-header {
      color: #ffffff;
      font-size: 8.5pt;
      font-weight: 900;
      padding: 1.1mm 2.8mm;
      border-radius: 1.2mm 1.2mm 0 0;
    }
    .judge-table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      font-size: 7.8pt;
      line-height: 1.32;
    }
    .judge-table th {
      background: #e2e8f0;
      color: #1e293b;
      font-size: 7.2pt;
      font-weight: 900;
      text-align: left;
      padding: 1mm 1.8mm;
      border: 0.25mm solid #cbd5e1;
    }
    .judge-table td {
      border: 0.25mm solid #cbd5e1;
      padding: 1.1mm 1.8mm;
      vertical-align: middle;
      overflow-wrap: break-word;
      word-break: break-word;
    }
    .judge-table tbody tr:nth-child(even) td {
      background: #f8fafc;
    }
    .col-seq {
      width: 44%;
    }
    .seq-wrap {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: 0.8mm;
    }
    .sound-pill {
      display: inline-block;
      background: #e0f2fe;
      color: #0c4a6e;
      border: 0.25mm solid #7dd3fc;
      border-radius: 1mm;
      padding: 0.35mm 1.2mm;
      font-size: 7.3pt;
      font-weight: 800;
      white-space: nowrap;
    }
    .plus-mark {
      color: #64748b;
      font-weight: 900;
      font-size: 7.5pt;
      flex-shrink: 0;
    }
    .col-jp {
      width: 24%;
      font-weight: 700;
      color: #334155;
    }
    .col-out {
      width: 32%;
      font-weight: 800;
      color: #0f172a;
    }
    .special-out {
      color: #6d28d9;
      background: #faf5ff !important;
    }
    .vocab-table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      font-size: 8.2pt;
      line-height: 1.35;
    }
    .vocab-table th {
      background: #0f172a;
      color: #ffffff;
      font-weight: 900;
      padding: 1.5mm 1.8mm;
      font-size: 7.8pt;
      text-align: left;
      border: 0.25mm solid #0f172a;
    }
    .vocab-table td {
      border: 0.25mm solid #cbd5e1;
      padding: 1.3mm 1.6mm;
      vertical-align: middle;
      overflow-wrap: break-word;
    }
    .vocab-table tbody tr:nth-child(even) td {
      background: #f8fafc;
    }
    .v-code {
      width: 6.5%;
      font-family: monospace;
      font-weight: 900;
      color: #0369a1;
      text-align: center;
    }
    .v-sound {
      width: 19.5%;
      font-weight: 800;
      color: #0f172a;
      font-size: 7.8pt;
    }
    .v-jp {
      width: 23%;
      font-weight: 700;
      color: #334155;
      font-size: 7.8pt;
    }
    .v-sep {
      width: 2%;
      background: #e2e8f0 !important;
      border-top: none !important;
      border-bottom: none !important;
    }
    .init-tag {
      display: inline-block;
      background: #0369a1;
      color: #ffffff;
      font-size: 6.3pt;
      font-weight: 900;
      padding: 0.2mm 1.1mm;
      border-radius: 0.8mm;
      margin-left: 0.8mm;
      white-space: nowrap;
    }
    .memo-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3.5mm;
    }
    .memo-box {
      border: 0.45mm solid #cbd5e1;
      border-radius: 1.8mm;
      padding: 2.8mm 3.2mm;
      font-size: 8.2pt;
      line-height: 1.5;
      background: #ffffff;
    }
    .memo-box.abyss-memo {
      border-color: #b91c1c;
      background: #fef2f2;
    }
    .memo-box.day7-memo {
      border-color: #4338ca;
      background: #eef2ff;
      grid-column: span 2;
    }
    .memo-head {
      font-size: 9pt;
      font-weight: 900;
      margin-bottom: 1.4mm;
      border-bottom: 0.3mm solid rgba(15, 23, 42, 0.15);
      padding-bottom: 0.8mm;
    }
    .day7-table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      font-size: 8.2pt;
      margin-top: 1.2mm;
    }
    .day7-table td {
      border: 0.25mm solid #c7d2fe;
      padding: 1.4mm 2.2mm;
      background: #ffffff;
    }
    .sheet-foot {
      margin-top: auto;
      border-top: 0.3mm dashed #cbd5e1;
      padding-top: 1.4mm;
      font-size: 7.2pt;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      flex-shrink: 0;
    }
  </style>
</head>
<body>
  <!-- 1頁目：基本ルール＋①挨拶・盟約／②火山・敵・餌／③親子クジラ（計16組） -->
  <div class="a4-sheet">
    <div class="sheet-head">
      <div>
        <div class="sheet-sub">${escapeHtml(project.title)} ― GM用 アナログ進行カンペ（スマホ・イヤフォン不使用時対応）</div>
        <div class="sheet-title">🐋 クジラ言語 アナログ判定早見表（①挨拶・盟約 ／ ②行動 ／ ③親子）</div>
      </div>
      <span class="page-badge">A4縦 1 / 3 頁</span>
    </div>

    <div class="rules-box">
      <div class="rules-title">📌 基本判定ルール（最大8枚まで・先頭から2枚1組のペアで順番に判定）</div>
      <div>・<strong>1枚のみ</strong>：<code>#28 カッ（了解した）</code> のみ成立 → <strong>「クジラから『カッ（了解した）』というクリック音が返ってきた」</strong>。それ以外の1枚単独は「クジラは反応していない（『了解した』以外は2語の組み合わせと正しい順番が必要）」。</div>
      <div>・<strong>2枚以上</strong>：<code>[1・2枚目] [3・4枚目] [5・6枚目] [7・8枚目]</code> に区切って判定し、成立したペアの行動を<strong>並んだ順番通りにすべて</strong>伝える（奇数枚の余り1枚は無視）。基本は「カッ」と返り行動開始（①の2組のみ専用コーダ応答）。</div>
      <div>・<strong>0組成立時</strong>：語順が逆のペアが含まれる → <strong>「クジラは反応していない（語順が逆のようだ）」</strong> ／ 該当なし → <strong>「クリック音は海へ反響したが、クジラは反応していない」</strong>。</div>
    </div>

    ${page1GroupsHtml}

    <div class="sheet-foot">
      <span>※全35パターン（1頁目16組＋2頁目19組）はアプリ『マッコウクジラ音響言語解析システム』の判定ルールと完全一致</span>
      <span>GM ONLY // プレイヤーへは見せないでください</span>
    </div>
  </div>

  <!-- 2頁目：④方角（10組）＋ ⑤海域・島名（9組）＝ 計19組 -->
  <div class="a4-sheet">
    <div class="sheet-head">
      <div>
        <div class="sheet-sub">${escapeHtml(project.title)} ― GM用 アナログ進行カンペ（移動・索敵・警戒パターン）</div>
        <div class="sheet-title">🧭 クジラ言語 アナログ判定早見表（④方角 ／ ⑤海域・島名）</div>
      </div>
      <span class="page-badge">A4縦 2 / 3 頁</span>
    </div>

    ${page2GroupsHtml}

    <div class="sheet-foot">
      <span>※語順は必ず「方角・海域が1枚目 ＋ 集まれ／探せ／警戒せよが2枚目」です（逆順の場合は語順不一致を案内）</span>
      <span>GM ONLY // プレイヤーへは見せないでください</span>
    </div>
  </div>

  <!-- 3頁目：全28音 正解対応表 ＆ 狂気の深淵・Day 7 アナログ進行メモ -->
  <div class="a4-sheet">
    <div class="sheet-head">
      <div>
        <div class="sheet-sub">${escapeHtml(project.title)} ― GM用 アナログ進行カンペ（狂気の深淵・Day 7 対応含む）</div>
        <div class="sheet-title">📖 全28音（#01〜#28）正解対応表 ＆ アナログ運用メモ</div>
      </div>
      <span class="page-badge">A4縦 3 / 3 頁</span>
    </div>

    <table class="vocab-table">
      <thead>
        <tr>
          <th class="v-code">番号</th>
          <th class="v-sound">クリック音</th>
          <th class="v-jp">正解の日本語</th>
          <th class="v-sep"></th>
          <th class="v-code">番号</th>
          <th class="v-sound">クリック音</th>
          <th class="v-jp">正解の日本語</th>
        </tr>
      </thead>
      <tbody>
        ${vocabRowsHtml}
      </tbody>
    </table>

    <div class="memo-grid">
      <div class="memo-box">
        <div class="memo-head" style="color: #0369a1;">💡 アナログ運用時の注意点 ＆ 完成例</div>
        <div>・<strong>2語成語に使われない音（2枚）</strong>：<code>#14 ゴポ・ポポポ</code>（［大人］自分の場所はここだ）、<code>#23 カッカッ</code>（人間 ※「人間とクジラ＋約束」の返答読解ヒント）。</div>
        <div>・<strong>ダミー日本語（1枚）</strong>：<code>日本語 #14「南」</code> に対応するクリック音は存在しません（音28枚に対し日本語29枚）。</div>
        <div style="margin-top: 1.5mm;"><strong>✅ 代表的な8語完成例（2語×4組）</strong>：<br />
        <code>[#17＋#08]</code> 人間とクジラ＋約束<br />
        <code>[#01＋#15]</code> 海の下の火山＋探せ<br />
        <code>[#16＋#03]</code> 北＋集まれ<br />
        <code>[#22＋#26]</code> 大きい・たくさんの餌＋攻撃せよ</div>
      </div>

      <div class="memo-box abyss-memo">
        <div class="memo-head" style="color: #991b1b;">👁 「狂気の深淵」使用時のGM処理</div>
        <div>・Day 6 開始時にテーブルへ赤黒の<strong>「狂気の深淵」</strong>を置いておきます。</div>
        <div>・プレイヤーが使用を宣言したら、GMは上表の全28音と日本語の対応をすべて開示します（全単語を即座に解読可能）。</div>
        <div style="margin-top: 1.2mm;">・<strong>【5分後の心停止イベント】</strong>宣言から<strong>5分経過後（＋5分猶予）</strong>、覗いたPCが激しい心臓発作で<strong>心停止</strong>したことを宣言します。数分以内に <strong>①坂凪または初瀬の救命処置宣言（東京班なら遠隔指示）＋ ②名前を呼び「戻ってこい」「まだ死ぬな」の声かけ宣言</strong> で蘇生します。</div>
      </div>

      <div class="memo-box day7-memo">
        <div class="memo-head" style="color: #3730a3;">🐋 Day 7 専用（last-mission）アナログ対応：受信したクジラの4音声</div>
        <div>舟越（気象庁からの緊急連絡・太刀魚指名）で「クジラが同じクリック音を繰り返している」と連絡が入った際、Day 7 専用MTGシート（音声A〜D）を提示します。</div>
        <table class="day7-table">
          <tbody>
            <tr>
              <td><strong>Day 7 音声A</strong>：ド・ドーッカッカッ ➔ <strong>人間とクジラ</strong>（既知）</td>
              <td><strong>Day 7 音声B</strong>：チ・トン・チ ➔ <strong>約束</strong>（既知）</td>
            </tr>
            <tr>
              <td><strong>Day 7 音声C</strong>：ポ・ルル・トーン ➔ <strong>ありがとう</strong>（未知 ➔ 吉備津へ電話）</td>
              <td><strong>Day 7 音声D</strong>：タ・タン・ドーン ➔ <strong>ごちそうさま／完了した</strong>（未知 ➔ 吉備津へ電話）</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="sheet-foot">
      <span>※全3頁構成（1頁目：行動・親子 ／ 2頁目：方角・海域 ／ 3頁目：全28音正解表＆運用メモ）</span>
      <span>GM ONLY // プレイヤーへは見せないでください</span>
    </div>
  </div>
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 3000);
      }, 700);
    }
  };

  // オフライン（Wi-Fi不使用時）用 クジラクリック音カード ＆ 日本語カード ＆ 狂気の深淵カードをMTGサイズ（88mm × 63mm / A4横 9面配置）で印刷 / PDF保存
  const handlePrintWhaleMtgCards = (
    targetFilter:
      | "all"
      | "click_sound"
      | "japanese_meaning"
      | "abyss_only"
      | "day7_only" = whaleMtgFilter
  ) => {
    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const chunkIntoPagesOf9 = (cards: WhaleMtgCardItem[]): (WhaleMtgCardItem | null)[][] => {
      const pages: (WhaleMtgCardItem | null)[][] = [];
      for (let i = 0; i < cards.length; i += 9) {
        const chunk: (WhaleMtgCardItem | null)[] = [];
        for (let j = 0; j < 9; j++) {
          chunk.push(cards[i + j] ?? null);
        }
        pages.push(chunk);
      }
      return pages;
    };

    const pageGroups: {
      deckTitle: string;
      pages: (WhaleMtgCardItem | null)[][];
    }[] = [];

    if (targetFilter === "all" || targetFilter === "click_sound") {
      pageGroups.push({
        deckTitle: "【クジラクリック音】（全28枚）",
        pages: chunkIntoPagesOf9(WHALE_CLICK_MTG_CARDS),
      });
    }
    if (targetFilter === "all") {
      pageGroups.push({
        deckTitle: "【あてはめる日本語（29枚）＋ 狂気の深淵（1枚）】（全30枚）",
        pages: chunkIntoPagesOf9([...WHALE_JAPANESE_MTG_CARDS, WHALE_ABYSS_MTG_CARD]),
      });
    } else if (targetFilter === "japanese_meaning") {
      pageGroups.push({
        deckTitle: "【あてはめる日本語】（全29枚）",
        pages: chunkIntoPagesOf9(WHALE_JAPANESE_MTG_CARDS),
      });
    } else if (targetFilter === "abyss_only") {
      pageGroups.push({
        deckTitle: "【Day 6 アナログ用】狂気の深淵（1枚）",
        pages: chunkIntoPagesOf9([WHALE_ABYSS_MTG_CARD]),
      });
    }
    if (targetFilter === "all" || targetFilter === "day7_only") {
      pageGroups.push({
        deckTitle: "【Day 7 専用】クジラクリック音（4枚）＆ あてはめる日本語（4枚）別シート（全8枚）",
        pages: chunkIntoPagesOf9(WHALE_DAY7_ALL_MTG_CARDS),
      });
    }

    const renderMtgCardSlotHtml = (card: WhaleMtgCardItem | null) => {
      if (!card) {
        return `<div class="mtg-card-empty"></div>`;
      }
      if (card.kind === "abyss") {
        return `
          <div class="mtg-card-cell mtg-abyss-cell">
            <div class="mtg-abyss-inner">
              <div class="mtg-abyss-watermark">${ABYSS_EYE_WATERMARK_SVG}</div>
              <div class="mtg-abyss-corner mtg-abyss-tl"></div>
              <div class="mtg-abyss-corner mtg-abyss-tr"></div>
              <div class="mtg-abyss-corner mtg-abyss-bl"></div>
              <div class="mtg-abyss-corner mtg-abyss-br"></div>

              <div class="mtg-abyss-header">
                <span class="mtg-abyss-badge">👁 禁忌アクション</span>
                <span class="mtg-abyss-code">${escapeHtml(card.codeLabel)}</span>
              </div>

              <div class="mtg-abyss-body">
                <div class="mtg-abyss-title">${escapeHtml(card.mainText)}</div>
                ${
                  card.subText
                    ? `<div class="mtg-abyss-sub">${card.subText
                        .split("\n")
                        .map((line) => escapeHtml(line))
                        .join("<br />")}</div>`
                    : ""
                }
              </div>

              <div class="mtg-abyss-footer">
                <span class="mtg-abyss-footer-badge">⚠ ${escapeHtml(
                  card.lockedBadge || "使用する際はGMへ宣言"
                )}</span>
              </div>
            </div>
          </div>
        `;
      }
      const isClick = card.kind === "click_sound";
      const borderColor = isClick ? "#0284c7" : "#d97706";
      const bgColor = isClick ? "#f0f9ff" : "#fffbeb";
      const headerBg = isClick ? "#0369a1" : "#b45309";
      const textColor = isClick ? "#0c4a6e" : "#78350f";
      const deckBadge = isClick ? "クジラクリック音" : "あてはめる日本語";
      // 横長（88mm×63mm）化に伴い、全57枚共通の統一フォントサイズを19.5ptへ大幅拡大（最大9文字が1行に余裕で収まるサイズ）
      const fontSizePt = "19.5pt";
      const formattedMainHtml = card.mainRuby
        ? `<ruby>${escapeHtml(card.mainText)}<rt class="mtg-ruby-rt">${escapeHtml(
            card.mainRuby
          )}</rt></ruby>`
        : card.mainText
            .split("\n")
            .map((line) => escapeHtml(line))
            .join("<br />");

      return `
        <div class="mtg-card-cell" style="background-color: ${bgColor};">
          <div class="mtg-card-inner" style="border-color: ${borderColor};">
            <div class="mtg-card-header">
              <span class="mtg-deck-badge" style="background-color: ${headerBg};">${deckBadge}</span>
              <span class="mtg-code-label" style="color: ${headerBg};">${escapeHtml(card.codeLabel)}</span>
            </div>

            <div class="mtg-card-body">
              <div class="mtg-main-text" style="color: ${textColor}; font-size: ${fontSizePt};">
                ${formattedMainHtml}
              </div>
            </div>

            <div class="mtg-card-footer" style="border-top-color: ${borderColor};">
              ${
                card.lockedBadge
                  ? `<span class="mtg-locked-badge" style="background-color: ${headerBg};">${
                      card.lockedBadge === "Day 7 専用" ? "" : "🔒 "
                    }${escapeHtml(card.lockedBadge)}</span>`
                  : `<span class="mtg-footer-code" style="color: ${headerBg};">${
                      isClick ? "CLICK SOUND" : "JAPANESE MEANING"
                    }</span>`
              }
            </div>
          </div>
        </div>
      `;
    };

    let globalPageIdx = 0;
    const totalPages = pageGroups.reduce((acc, g) => acc + g.pages.length, 0);

    const allPagesHtml = pageGroups
      .map((group) =>
        group.pages
          .map((nineCards, pIdx) => {
            globalPageIdx++;
            return `
            <div class="mtg-a4-page">
              <div class="mtg-page-top-guide">
                <span>${escapeHtml(project.title)} ― ${escapeHtml(group.deckTitle)} （シート ${
              pIdx + 1
            }/${group.pages.length}）</span>
                <span>✂ 外枠の破線に沿って切り抜いてください ［${globalPageIdx}/${totalPages}頁］</span>
              </div>
              <div class="mtg-grid-9">
                ${nineCards.map(renderMtgCardSlotHtml).join("")}
              </div>
              <div class="mtg-page-bottom-guide">
                <span>※印刷時は倍率100%で出力し、破線に沿って切り抜いてご使用ください</span>
                <span>${globalPageIdx} / ${totalPages} 頁</span>
              </div>
            </div>
          `;
          })
          .join("\n")
      )
      .join("\n");

    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.title)} - クジラクリック音・日本語 ＆ 狂気の深淵</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 0;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
    }
    .mtg-a4-page {
      width: 297mm;
      height: 210mm;
      padding: 5.5mm 16.5mm;
      margin: 0 auto;
      background: #ffffff;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
    }
    .mtg-a4-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .mtg-page-top-guide,
    .mtg-page-bottom-guide {
      width: 264mm;
      font-size: 7.5pt;
      font-weight: 700;
      color: #475569;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    /* 3列 × 3行 ＝ 9枚（1枚 横88mm × 縦63mm、全体 264mm × 189mm） */
    .mtg-grid-9 {
      width: 264mm;
      height: 189mm;
      display: grid;
      grid-template-columns: 88mm 88mm 88mm;
      grid-template-rows: 63mm 63mm 63mm;
      gap: 0;
    }
    .mtg-card-cell {
      width: 88mm;
      height: 63mm;
      border: 0.35mm dashed #64748b;
      padding: 2.8mm;
      display: flex;
    }
    .mtg-card-empty {
      width: 88mm;
      height: 63mm;
      border: 0.25mm dashed #e2e8f0;
      background: transparent;
    }
    .mtg-card-inner {
      width: 100%;
      height: 100%;
      border: 0.8mm solid;
      border-radius: 3mm;
      background: #ffffff;
      padding: 3mm 3.2mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .mtg-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 0.35mm solid #cbd5e1;
      padding-bottom: 1.8mm;
    }
    .mtg-deck-badge {
      font-size: 7.5pt;
      font-weight: 900;
      color: #ffffff;
      padding: 0.6mm 2mm;
      border-radius: 1.2mm;
      letter-spacing: 0.02em;
    }
    .mtg-code-label {
      font-size: 9.5pt;
      font-weight: 900;
      font-family: monospace;
    }
    .mtg-card-body {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2mm 1mm;
    }
    .mtg-main-text {
      font-weight: 900;
      line-height: 1.3;
      letter-spacing: 0.01em;
      word-break: keep-all;
      overflow-wrap: break-word;
    }
    .mtg-main-text ruby {
      ruby-align: center;
    }
    .mtg-ruby-rt {
      font-size: 8.5pt;
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: 0.08em;
    }
    .mtg-card-footer {
      border-top: 0.35mm dashed;
      padding-top: 1.8mm;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 6mm;
    }
    .mtg-locked-badge {
      font-size: 7.5pt;
      font-weight: 900;
      color: #ffffff;
      padding: 0.6mm 2.2mm;
      border-radius: 1.2mm;
    }
    .mtg-footer-code {
      font-size: 6.8pt;
      font-weight: 800;
      font-family: monospace;
      letter-spacing: 0.04em;
      opacity: 0.75;
    }
    /* 狂気の深淵を覗くカード（赤×黒のおどろおどろしい意匠） */
    .mtg-abyss-cell {
      background: #090204;
      border: 0.4mm dashed #991b1b;
      padding: 2.2mm;
    }
    .mtg-abyss-inner {
      position: relative;
      width: 100%;
      height: 100%;
      border: 0.9mm solid #dc2626;
      outline: 0.45mm solid #7f1d1d;
      outline-offset: -1.6mm;
      border-radius: 2.6mm;
      background: radial-gradient(circle at 50% 48%, #4a060e 0%, #1d0206 54%, #060103 100%);
      padding: 2.8mm 3.4mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      box-shadow: inset 0 0 10mm rgba(185, 28, 28, 0.55);
    }
    .mtg-abyss-watermark {
      position: absolute;
      inset: 5mm 4mm;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0.45;
      pointer-events: none;
    }
    .mtg-abyss-watermark svg {
      width: 100%;
      height: 100%;
    }
    .mtg-abyss-corner {
      position: absolute;
      width: 3.5mm;
      height: 3.5mm;
      border-color: #ef4444;
      border-style: solid;
      pointer-events: none;
    }
    .mtg-abyss-tl { top: 1.5mm; left: 1.5mm; border-width: 0.7mm 0 0 0.7mm; }
    .mtg-abyss-tr { top: 1.5mm; right: 1.5mm; border-width: 0.7mm 0.7mm 0 0; }
    .mtg-abyss-bl { bottom: 1.5mm; left: 1.5mm; border-width: 0 0 0.7mm 0.7mm; }
    .mtg-abyss-br { bottom: 1.5mm; right: 1.5mm; border-width: 0 0.7mm 0.7mm 0; }
    .mtg-abyss-header {
      position: relative;
      z-index: 1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 0.35mm solid rgba(239, 68, 68, 0.55);
      padding-bottom: 1.5mm;
    }
    .mtg-abyss-badge {
      font-size: 7.2pt;
      font-weight: 900;
      color: #fef2f2;
      background: #991b1b;
      border: 0.3mm solid #f87171;
      padding: 0.5mm 2mm;
      border-radius: 1mm;
      letter-spacing: 0.08em;
    }
    .mtg-abyss-code {
      font-size: 8.2pt;
      font-weight: 900;
      font-family: monospace;
      color: #fca5a5;
      letter-spacing: 0.08em;
    }
    .mtg-abyss-body {
      position: relative;
      z-index: 1;
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 1.8mm;
      padding: 1mm;
    }
    .mtg-abyss-title {
      font-family: "Hiragino Mincho ProN", "Yu Mincho", serif;
      font-size: 18pt;
      font-weight: 900;
      color: #fff1f2;
      letter-spacing: 0.08em;
      white-space: nowrap;
      text-shadow: 0 0 2.5mm #dc2626, 0 0 5mm #7f1d1d, 0 0.5mm 0 #000000;
      line-height: 1.2;
    }
    .mtg-abyss-sub {
      font-size: 8.5pt;
      font-weight: 800;
      color: #fecaca;
      letter-spacing: 0.03em;
      line-height: 1.45;
      text-shadow: 0 0.3mm 1mm #000000;
    }
    .mtg-abyss-footer {
      position: relative;
      z-index: 1;
      border-top: 0.35mm dashed rgba(239, 68, 68, 0.65);
      padding-top: 1.5mm;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .mtg-abyss-footer-badge {
      font-size: 7pt;
      font-weight: 900;
      color: #fee2e2;
      background: rgba(127, 29, 29, 0.9);
      border: 0.3mm solid #ef4444;
      padding: 0.5mm 2.4mm;
      border-radius: 1mm;
      letter-spacing: 0.06em;
    }
  </style>
</head>
<body>
  ${allPagesHtml}
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 3000);
      }, 700);
    }
  };

  // Day別（単一DayまたはDay 1〜Day 7一括）のGM進行資料をA4印刷 / PDF保存（複数ページまたぎ時に文字切れ・枠切れを起こさないページネーション対応）
  const handlePrintAllGmProgressionSheets = (targetDayNumber?: number) => {
    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const targetSteps =
      typeof targetDayNumber === "number"
        ? allGmProgressionSteps.filter((s) => s.dayNumber === targetDayNumber)
        : allGmProgressionSteps;

    const pagesHtml = targetSteps
      .map((step, idx) => {
        const dayLabel = step.dayNumber === 0 ? "ゲーム開始前" : `Day ${step.dayNumber}`;
        const note = getGmNoteForDay(project, step.dayNumber);
        const structuredPhases = GM_DAY_STRUCTURED_PHASES[step.dayNumber] || [];

        const phasesHtml =
          structuredPhases.length > 0
            ? structuredPhases
                .map((ph) => {
                  const badgesHtml =
                    ph.handoutBadges && ph.handoutBadges.length > 0
                      ? `<div class="print-no-split flex flex-wrap items-center gap-1.5">
                          <span class="text-[12px] font-extrabold text-slate-700">📦 配布・提示：</span>
                          ${ph.handoutBadges
                            .map(
                              (b) =>
                                `<span class="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-[12px] font-bold text-slate-900">${escapeHtml(
                                  b
                                )}</span>`
                            )
                            .join("")}
                        </div>`
                      : "";

                  const gmOpeningBranchesHtml =
                    ph.gmOpeningBranches && ph.gmOpeningBranches.length > 0
                      ? ph.gmOpeningBranches
                          .map((ob) => {
                            const borderCol =
                              ob.tone === "emerald"
                                ? "border-emerald-700 bg-emerald-50/70"
                                : "border-amber-600 bg-amber-50/70";
                            const badgeCol =
                              ob.tone === "emerald" ? "bg-emerald-700" : "bg-amber-700";
                            return `
                              <div class="print-no-split rounded-lg border-2 ${borderCol} p-3 space-y-1.5">
                                <div class="flex flex-wrap items-center gap-2 border-b border-slate-300/80 pb-1">
                                  <span class="rounded ${badgeCol} px-2 py-0.5 text-[12px] font-bold text-white">${escapeHtml(
                                    ob.branchBadge
                                  )}</span>
                                  <span class="text-[12px] font-bold text-slate-900">${escapeHtml(
                                    ob.speakerLabel
                                  )}</span>
                                </div>
                                <div class="whitespace-pre-wrap text-[12px] font-bold leading-relaxed text-slate-900 bg-white p-3 rounded border border-slate-200">${escapeHtml(
                                  ob.text
                                )}</div>
                              </div>`;
                          })
                          .join("")
                      : "";

                  const gmOpeningHtml = ph.gmOpeningDescription
                    ? `<div class="print-no-split rounded-lg border-2 border-teal-700 bg-teal-50/80 p-3 space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 pb-1">
                          <span class="inline-block rounded bg-teal-800 px-2.5 py-0.5 text-[12px] font-bold text-white">📢 【GMからの開始描写（各チームの現在地・状況説明）】</span>
                        </div>
                        <div class="whitespace-pre-wrap text-[12px] font-bold leading-relaxed text-slate-900 bg-white p-3 rounded border border-teal-300">${escapeHtml(
                          ph.gmOpeningDescription
                        )}</div>
                      </div>`
                    : gmOpeningBranchesHtml;

                  const nagatsuHtml =
                    ph.nagatsuAnnouncements && ph.nagatsuAnnouncements.length > 0
                      ? ph.nagatsuAnnouncements
                          .map((ng) => {
                            const isFunakoshi = ng.speakerType === "funakoshi";
                            const boxClasses = isFunakoshi
                              ? "border-sky-700 bg-sky-50/80"
                              : "border-indigo-700 bg-indigo-50/80";
                            const headerBorder = isFunakoshi ? "border-sky-200" : "border-indigo-200";
                            const badgeClasses = isFunakoshi ? "bg-sky-800" : "bg-indigo-800";
                            const labelColor = isFunakoshi ? "text-sky-950" : "text-indigo-950";
                            const innerBorder = isFunakoshi ? "border-sky-300" : "border-indigo-300";
                            const speakerHeading = isFunakoshi
                              ? "🎙️ 【第2オペレーター 舟越（GM）からの案内】"
                              : "📡 【オペレーター 長津からの案内】";
                            return `
                          <div class="print-no-split rounded-lg border-2 ${boxClasses} p-3 space-y-1.5">
                            <div class="flex flex-wrap items-center justify-between gap-2 border-b ${headerBorder} pb-1">
                              <span class="inline-block rounded ${badgeClasses} px-2.5 py-0.5 text-[12px] font-bold text-white">${speakerHeading}</span>
                              <span class="text-[12px] font-bold ${labelColor}">✅ ${escapeHtml(
                                ng.sourceLabel
                              )}</span>
                            </div>
                            <div class="whitespace-pre-wrap text-[12px] font-bold leading-relaxed text-slate-900 bg-white p-3 rounded border ${innerBorder}">${escapeHtml(
                              ng.text
                            )}</div>
                          </div>`;
                          })
                          .join("")
                      : "";

                  const gmAnnounceHtml =
                    ph.gmAnnouncements && ph.gmAnnouncements.length > 0
                      ? `<div class="space-y-2">
                          ${ph.gmAnnouncements
                            .map((ga) => {
                              const borderBg =
                                ga.tone === "emerald"
                                  ? "border-emerald-600 bg-emerald-50/70"
                                  : ga.tone === "amber"
                                  ? "border-amber-600 bg-amber-50/70"
                                  : ga.tone === "rose"
                                  ? "border-rose-600 bg-rose-50/70"
                                  : "border-slate-500 bg-slate-50";
                                const gaBadgesHtml =
                                  ga.handoutBadges && ga.handoutBadges.length > 0
                                    ? `<div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                                        <span class="text-[12px] font-extrabold text-slate-700">📦 配布・提示：</span>
                                        ${ga.handoutBadges
                                          .map(
                                            (b) =>
                                              `<span class="rounded border border-slate-300 bg-white px-2 py-0.5 text-[12px] font-bold text-slate-900">${escapeHtml(
                                                b
                                              )}</span>`
                                          )
                                          .join("")}
                                      </div>`
                                    : "";
                                const subAnnounceHtml =
                                  ga.subAnnouncements && ga.subAnnouncements.length > 0
                                    ? ga.subAnnouncements
                                        .map((sub) => {
                                          const subBadges =
                                            sub.handoutBadges && sub.handoutBadges.length > 0
                                              ? `<div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                                                  <span class="text-[12px] font-extrabold text-slate-700">📦 配布・提示：</span>
                                                  ${sub.handoutBadges
                                                    .map(
                                                      (b) =>
                                                        `<span class="rounded border border-slate-300 bg-white px-2 py-0.5 text-[12px] font-bold text-slate-900">${escapeHtml(
                                                          b
                                                        )}</span>`
                                                    )
                                                    .join("")}
                                                </div>`
                                              : "";
                                          return `
                                          <div class="border-t border-amber-300 pt-2 mt-2 space-y-1.5">
                                            ${
                                              sub.subBadge
                                                ? `<div class="text-[12px] font-extrabold text-slate-900">${escapeHtml(
                                                    sub.subBadge
                                                  )}</div>`
                                                : ""
                                            }
                                            <div class="text-[12px] font-bold text-slate-800">${escapeHtml(
                                              sub.speakerLabel
                                            )}</div>
                                            <div class="whitespace-pre-wrap text-[12px] leading-relaxed text-slate-900 bg-white p-2.5 rounded border border-slate-300">${escapeHtml(
                                              sub.text
                                            )}</div>
                                            ${subBadges}
                                          </div>`;
                                        })
                                        .join("")
                                    : "";
                                return `
                                <div class="print-no-split rounded-lg border-2 ${borderBg} p-3 space-y-1.5">
                                  ${
                                    ga.branchBadge
                                      ? `<div class="text-[12px] font-extrabold text-slate-900">${escapeHtml(
                                          ga.branchBadge
                                        )}</div>`
                                      : ""
                                  }
                                  <div class="text-[12px] font-bold text-slate-800">${escapeHtml(
                                    ga.speakerLabel
                                  )}</div>
                                  <div class="whitespace-pre-wrap text-[12px] leading-relaxed text-slate-900 bg-white p-2.5 rounded border border-slate-300">${escapeHtml(
                                    ga.text
                                  )}</div>
                                  ${gaBadgesHtml}
                                  ${subAnnounceHtml}
                                  ${
                                    ga.cardActionNote
                                      ? `<div class="text-[12px] font-bold text-indigo-950 bg-indigo-100/70 border border-indigo-300 rounded px-2.5 py-1.5">${escapeHtml(
                                          ga.cardActionNote
                                        )}</div>`
                                      : ""
                                  }
                                </div>`;
                            })
                            .join("")}
                        </div>`
                      : "";

                  const guidesHtml =
                    ph.gmGuides && ph.gmGuides.length > 0
                      ? `<div class="print-no-split rounded border border-slate-300 bg-slate-50 p-2.5 space-y-1">
                          ${ph.gmGuides
                            .map(
                              (g) =>
                                `<div class="text-[12px] leading-relaxed text-slate-800 font-medium">・${escapeHtml(
                                  g
                                )}</div>`
                            )
                            .join("")}
                        </div>`
                      : "";

                  return `
                  <div class="rounded-lg border-2 border-slate-800 bg-white p-2.5 space-y-2">
                    <div class="print-no-split space-y-1.5">
                      <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200 pb-1">
                        <div class="flex items-start gap-2">
                          <span class="rounded bg-slate-900 px-2.5 py-0.5 text-[12px] font-extrabold text-white whitespace-nowrap shrink-0">${escapeHtml(
                            ph.phaseNumber
                          )}</span>
                          <span class="text-[13px] font-extrabold text-slate-900 leading-snug">${escapeHtml(
                            ph.phaseTitle
                          )}</span>
                        </div>
                      </div>
                      <div class="rounded border border-amber-400 bg-amber-50 px-2.5 py-1 text-[12px] font-bold text-amber-950">
                        ⏱️ 開始タイミング・発生条件：${escapeHtml(ph.startTrigger)}
                      </div>
                    </div>
                    ${badgesHtml}
                    ${gmOpeningHtml}
                    ${nagatsuHtml}
                    ${gmAnnounceHtml}
                    ${guidesHtml}
                  </div>`;
                })
                .join("")
            : `<div class="whitespace-pre-wrap text-[12px] font-semibold leading-relaxed text-slate-900 bg-white p-3.5 rounded border border-slate-300">${escapeHtml(
                note.readAloudScript
              )}</div>`;

        return `
        <div class="${idx > 0 ? "page-break-before" : ""} space-y-2.5 text-[12px]">
          <div class="print-no-split">
            <div class="rounded-md p-3 bg-slate-900 text-white flex items-end justify-between gap-4">
              <div>
                <span class="block text-[12px] uppercase tracking-wider text-slate-300">${dayLabel} 状況タイトル</span>
                <h1 class="mt-0.5 text-base font-bold leading-snug">${escapeHtml(
                  step.situationTitle
                )
                  .replace(/ ＆ /g, "<br />＆ ")
                  .replace(/(（[^）]+）)/g, '<span class="inline-block">$1</span>')}</h1>
              </div>
              <div class="flex items-center gap-4 text-[12px] shrink-0">
                <div>
                  <span class="block text-[12px] text-slate-300">拠点・観測地点</span>
                  <div class="font-semibold">${escapeHtml(step.locationName)}</div>
                </div>
                <div class="border-l border-white/25 pl-3">
                  <span class="block text-[12px] text-slate-300">目標進行時間</span>
                  <div class="font-semibold">${note.targetMinutes} 分</div>
                </div>
              </div>
            </div>
          </div>
          <div class="space-y-2.5">
            ${phasesHtml}
          </div>
          <div class="print-no-split rounded-md border border-slate-300 p-3 bg-white">
            <div class="mb-1 text-[12px] font-bold text-slate-900">✅ ${dayLabel} GM進行チェックリスト</div>
            <div class="space-y-1">
              ${(note.gmCheckpoints || [])
                .map(
                  (chk) => `
                <div class="print-no-split flex items-start gap-2 text-[12px] text-slate-800">
                  <span class="mt-1 inline-block h-3.5 w-3.5 rounded border border-slate-500 bg-white shrink-0"></span>
                  <span>${escapeHtml(chk)}</span>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>`;
      })
      .join("\n");

    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.title)} - GM進行資料（${
        typeof targetDayNumber === "number" ? `Day ${targetDayNumber}` : "Day 1〜7 一括印刷"
      }）</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 10mm;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: sans-serif;
      overflow: visible !important;
      height: auto !important;
    }
    .page-break-before {
      page-break-before: always !important;
      break-before: page !important;
    }
    .print-no-split {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 3000);
      }, 700);
    }
  };

  // 全19枚の全体提示地図・写真を一括でA4印刷 / PDF保存（タイトル・ファイル名等の一切の文字を入れず純粋な画像のみ出力）
  const handlePrintAllVisualBoards = () => {
    const boardsToPrint = visualBoards.filter((b) => Boolean(b.imageUrl));
    if (boardsToPrint.length === 0) return;

    const pagesHtml = boardsToPrint
      .map((b) => {
        const isRotated = (b.orientation || "landscape_rotated") === "landscape_rotated";
        const isWithMargin =
          visualMarginOverrides[b.id] ?? b.hasWhiteMargin ?? (b.id === "vis-day2-aerial");
        const imgClass = isRotated
          ? isWithMargin
            ? "img-rotated-margin"
            : "img-rotated-full"
          : isWithMargin
          ? "img-portrait-margin"
          : "img-portrait-full";
        return `<div class="visual-print-page"><img src="${b.imageUrl}" class="${imgClass}" alt="" /></div>`;
      })
      .join("\n");

    const printWin = document.createElement("iframe");
    printWin.style.position = "fixed";
    printWin.style.right = "0";
    printWin.style.bottom = "0";
    printWin.style.width = "0";
    printWin.style.height = "0";
    printWin.style.border = "0";
    document.body.appendChild(printWin);

    const doc = printWin.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <title>&nbsp;</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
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
    }
    .visual-print-page {
      position: relative;
      width: 210mm;
      height: 297mm;
      page-break-after: always;
      break-after: page;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #ffffff;
    }
    .visual-print-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .img-portrait-full {
      width: 210mm;
      height: 297mm;
      object-fit: contain;
    }
    .img-portrait-margin {
      width: 184.8mm;
      height: 261.36mm;
      object-fit: contain;
    }
    .img-rotated-full {
      position: absolute;
      width: 297mm;
      height: 210mm;
      max-width: none;
      max-height: none;
      object-fit: contain;
      transform: rotate(90deg);
      transform-origin: center center;
    }
    .img-rotated-margin {
      position: absolute;
      width: 261.36mm;
      height: 184.8mm;
      max-width: none;
      max-height: none;
      object-fit: contain;
      transform: rotate(90deg);
      transform-origin: center center;
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`);
      doc.close();
      setTimeout(() => {
        printWin.contentWindow?.focus();
        printWin.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(printWin)) {
            document.body.removeChild(printWin);
          }
        }, 4000);
      }, 900);
    }
  };

  // 全資料をIllustrator編集可能なSVGファイル一式としてZIP一括ダウンロード
  const handleDownloadAllMaterialsSvgZip = () => {
    if (svgZipStatus === "exporting") return;
    setSvgZipStatus("exporting");
    setTimeout(() => {
      try {
        const allSevenCharacters = getCharactersForPlayerCount(7);
        const entries = buildAllMaterialsSvgZipEntries({
          projectTitle: project.title || initialProject.title,
          characters: allSevenCharacters,
          specialCards: SPECIAL_CHARACTER_CARDS,
          briefings: DAILY_COMMANDER_BRIEFINGS,
          nagatsuMemos: NAGATSU_PHASE_CARDS,
          evidences: allEvidences,
          goalBoards: GM_GOAL_BOARDS,
          nametags: NAMETAG_ITEMS,
          whaleClickCards: WHALE_CLICK_MTG_CARDS,
          whaleJapaneseCards: WHALE_JAPANESE_MTG_CARDS,
          whaleAbyssCard: WHALE_ABYSS_MTG_CARD,
          whaleDay7Cards: WHALE_DAY7_ALL_MTG_CARDS,
          coinTokenSections: GM_COIN_TOKEN_SECTIONS,
        });
        const safeTitle = (project.title || "全資料").replace(/[\\/:*?"<>|\r\n]+/g, "_");
        triggerZipDownload(entries, `${safeTitle}_全資料SVG一式.zip`);
        setSvgZipStatus("done");
        setTimeout(() => setSvgZipStatus("idle"), 2800);
      } catch (err) {
        console.error("SVG ZIP export failed:", err);
        setSvgZipStatus("idle");
      }
    }, 30);
  };

  // 枠線スタイルのクラス計算
  const getBorderFrameClasses = () => {
    switch (currentDesign.borderStyle) {
      case "double_official":
        return `border-4 double ${accent.borderMain} shadow-xl`;
      case "classic_ornament":
        return `border-2 ${accent.borderMain} ring-4 ring-inset ${accent.borderSub} shadow-xl`;
      case "tech_corner":
        return `border-2 ${accent.borderMain} shadow-xl`;
      case "hazard_stripe":
        return `border-t-8 border-b-8 border-l-2 border-r-2 ${accent.borderMain} shadow-xl`;
      case "minimal_line":
      default:
        return `border ${accent.borderSub} shadow-lg`;
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-950 text-slate-100">
      <p className="no-print border-b border-cyan-900 px-6 py-2 text-sm text-cyan-200">組み込み作品は閲覧専用です。資料の選択・印刷を利用できます。</p>
      {/* 1. 最上部ヘッダー：4大資料カテゴリー切替（色・配置を完全統一） */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-6 py-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
          <button
            onClick={() => setCategory("handouts")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              category === "handouts"
                ? "bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Users className="h-4 w-4" />
            ① 個人向けハンドアウト
            <span className="rounded-full bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-300">
              {(project.characters || []).length}名
            </span>
          </button>

          <button
            onClick={() => setCategory("evidences")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              category === "evidences"
                ? "bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <FileText className="h-4 w-4" />
            ② 証拠資料
            <span className="rounded-full bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-300">
              {allEvidences.length}件
            </span>
          </button>

          <button
            onClick={() => setCategory("visuals")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              category === "visuals"
                ? "bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <MapIcon className="h-4 w-4" />
            ③ 全体提示の地図・写真
            <span className="rounded-full bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-300">
              {visualBoards.length}枚
            </span>
          </button>

          <button
            onClick={() => setCategory("gm_guides")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              category === "gm_guides"
                ? "bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Radio className="h-4 w-4" />
            ④ GM用の進行資料
            <span className="rounded-full bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-300">
              全{(project.timeline || []).length}フェーズ
            </span>
          </button>

          <button
            onClick={() => setCategory("gm_prep")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              category === "gm_prep"
                ? "bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <IdCard className="h-4 w-4" />
            ⑤ GM事前準備
            <span className="rounded-full bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-300">
              目的・トークン・名札
            </span>
          </button>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadAllMaterialsSvgZip}
            disabled={svgZipStatus === "exporting"}
            title="個人HO・個別資料・指令書・長津メモ・証拠資料・GM事前準備の全資料を、Illustratorで編集可能なSVG一式（ZIP）で一括ダウンロードします"
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-md transition ${
              svgZipStatus === "done"
                ? "border-emerald-500/60 bg-emerald-600 text-white"
                : svgZipStatus === "exporting"
                ? "cursor-wait border-amber-500/60 bg-amber-600/80 text-white"
                : "border-emerald-500/40 bg-emerald-700/90 text-white hover:bg-emerald-600"
            }`}
          >
            {svgZipStatus === "done" ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {svgZipStatus === "exporting"
              ? "SVG一式を作成中..."
              : svgZipStatus === "done"
              ? "全資料SVG（ZIP）をDLしました"
              : "全資料SVG一括DL（ZIP）"}
          </button>
        </div>
      </div>

      {/* 2. メイン作業エリア：左サイドバー（区分選択＆リスト）＋ 右メインキャンバス（白紙プレビュー＆右上印刷ボタン） */}
      <div className="grid flex-1 grid-cols-12 overflow-hidden">
        {/* 左サイドバー：すべてのタブで「証拠資料」と同一の色・レイアウトに統一 */}
        <div className="col-span-3 flex flex-col border-r border-slate-800 bg-slate-900/50 p-4 overflow-y-auto">
          {/* ① 個人ハンドアウト ＆ 別配付カード選択リスト */}
          {category === "handouts" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {handoutViewMode === "daily_briefings"
                    ? `指令書 (${filteredBriefings.length}枚)`
                    : handoutViewMode === "nagatsu_cards"
                    ? `長津メモ (${NAGATSU_PHASE_CARDS.length}枚)`
                    : handoutViewMode === "cards"
                    ? `個別資料 (${SPECIAL_CHARACTER_CARDS.length}枚)`
                    : `個人向けハンドアウト (${charactersList.length}名)`}
                </h3>
              </div>

              {/* 区分切替（2列グリッド・インディゴ選択で統一） */}
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
                <button
                  data-handout-mode="sheet"
                  aria-pressed={handoutViewMode === "sheet"}
                  onClick={() => setHandoutViewMode("sheet")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    handoutViewMode === "sheet"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📄 本紙（B5）
                </button>
                <button
                  data-handout-mode="cards"
                  aria-pressed={handoutViewMode === "cards"}
                  onClick={() => setHandoutViewMode("cards")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    handoutViewMode === "cards"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📑 個別資料
                </button>
                <button
                  data-handout-mode="daily_briefings"
                  aria-pressed={handoutViewMode === "daily_briefings"}
                  onClick={() => setHandoutViewMode("daily_briefings")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    handoutViewMode === "daily_briefings"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📋 Day別指令
                </button>
                <button
                  data-handout-mode="nagatsu_cards"
                  aria-pressed={handoutViewMode === "nagatsu_cards"}
                  onClick={() => setHandoutViewMode("nagatsu_cards")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    handoutViewMode === "nagatsu_cards"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🎙️ 長津メモ
                </button>
              </div>

              {/* 特別カードモード時はDay 1〜6 / Day 7秘匿の絞り込みチップを表示 */}
              {handoutViewMode === "cards" && (
                <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1.5">
                  <button
                    onClick={() => setSpecialCardFilterMode("all")}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      specialCardFilterMode === "all"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    全て({SPECIAL_CHARACTER_CARDS.length})
                  </button>
                  <button
                    onClick={() => setSpecialCardFilterMode("day1to6")}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      specialCardFilterMode === "day1to6"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Day 1〜6({SPECIAL_CHARACTER_CARDS.filter((c) => c.revealDayNumber <= 6).length})
                  </button>
                  <button
                    onClick={() => setSpecialCardFilterMode("day7")}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      specialCardFilterMode === "day7"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Day 7 配布({SPECIAL_CHARACTER_CARDS.filter((c) => c.revealDayNumber === 7).length})
                  </button>
                </div>
              )}

              {/* Day別指令モード時は証拠資料と同じ形式で絞り込みチップを表示 */}
              {handoutViewMode === "daily_briefings" && (
                <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1.5">
                  <button
                    onClick={() => setBriefingFilterMode("all")}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      briefingFilterMode === "all"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    全て({DAILY_COMMANDER_BRIEFINGS.length})
                  </button>
                  <button
                    onClick={() => setBriefingFilterMode("start")}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      briefingFilterMode === "start"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    各Day開始時({DAILY_COMMANDER_BRIEFINGS.filter((briefing) => !briefing.isMidDayAddition).length})
                  </button>
                  <button
                    onClick={() => setBriefingFilterMode("midday")}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      briefingFilterMode === "midday"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    途中追加({DAILY_COMMANDER_BRIEFINGS.filter((briefing) => briefing.isMidDayAddition).length})
                  </button>
                </div>
              )}

              {handoutViewMode === "daily_briefings" ? (
                <div className="space-y-2" role="group" aria-label="指令書一覧">
                  {filteredBriefings.map((briefing) => (
                    <button
                      key={briefing.id}
                      data-handout-list-id={briefing.id}
                      aria-pressed={briefing.id === activeBriefingId}
                      onClick={() => selectHandoutDocument(briefing.id, "briefing")}
                      className={`w-full rounded-xl border p-3 text-left transition ${briefing.id === activeBriefingId
                        ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                        : "border-slate-800 bg-slate-950/80 hover:border-slate-700"}`}
                    >
                      <div className="text-[10px] font-mono font-bold text-indigo-300">{briefing.sheetCode} ｜ {briefing.badgeLabel}</div>
                      <div className="mt-1.5 text-xs font-bold text-white">{briefing.title}</div>
                      {briefing.timingNote && <div className="mt-1 text-[11px] text-slate-400">{briefing.timingNote}</div>}
                    </button>
                  ))}
                </div>
              ) : handoutViewMode === "nagatsu_cards" ? (
                <div className="space-y-2" role="group" aria-label="長津メモ一覧">
                  {NAGATSU_PHASE_CARDS.map((card) => (
                    <button
                      key={card.id}
                      data-handout-list-id={card.id}
                      aria-pressed={card.id === activePhaseCardId}
                      onClick={() => selectHandoutDocument(card.id, "phase-card")}
                      className={`w-full rounded-xl border p-3 text-left transition ${card.id === activePhaseCardId
                        ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                        : "border-slate-800 bg-slate-950/80 hover:border-slate-700"}`}
                    >
                      <div className="text-[10px] font-mono font-bold text-indigo-300">{card.cardCode} ｜ {card.timingBadge}</div>
                      <div className="mt-1.5 text-xs font-bold text-white">{card.title}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {(project.characters || []).map((c, idx) => {
                    const isSelected = c.id === activeChar?.id;
                    const spCards = SPECIAL_CHARACTER_CARDS.filter((sc) => sc.characterId === c.id);
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCharId(c.id)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                            : "border-slate-800 bg-slate-950/80 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                              {c.location === "headquarters" ? "東京本部" : "現地救難隊"}
                            </span>
                          </div>
                          {spCards.length > 0 && (
                            <span className="text-[10px] font-mono text-slate-400">
                              {spCards.map((sc) => sc.revealDayLabel).join(" / ")}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 font-bold text-xs text-white">{cleanCharacterName(c.name)}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400 truncate">{c.profession}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ② 証拠資料選択リスト */}
          {category === "evidences" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  証拠・調査記録 ({filteredEvidences.length}件)
                </h3>

              </div>

              {/* A4 4分割カード一覧 vs 個別カード詳細 切替 */}
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
                <button
                  onClick={() => setEvidenceViewMode("cards_a4")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    evidenceViewMode === "cards_a4"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📑 A4 4分割一覧
                </button>
                <button
                  onClick={() => setEvidenceViewMode("single")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    evidenceViewMode === "single"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📄 個別詳細
                </button>
              </div>

              {/* フェーズ・用語解説絞り込み */}
              <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1.5">
                <button
                  onClick={() => setEvidenceDayFilter("all")}
                  className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                    evidenceDayFilter === "all"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  全て({allEvidences.length})
                </button>
                <button
                  onClick={() => setEvidenceDayFilter("glossary")}
                  className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                    evidenceDayFilter === "glossary"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title="初心者向け用語解説（下部余白）が追加された16枚の証拠資料のみに絞り込みます"
                >
                  📖 用語解説付き({allEvidences.filter((e) => Boolean(e.glossaryNote)).length})
                </button>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <button
                    key={d}
                    onClick={() => setEvidenceDayFilter(d)}
                    className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                      evidenceDayFilter === d
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Day {d}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredEvidences.map((ev) => {
                  const isSelected = ev.id === activeEvidence?.id;
                  const globalIdx = allEvidences.findIndex((e) => e.id === ev.id) + 1;
                  return (
                    <button
                      key={ev.id}
                      onClick={() => setSelectedEvidenceId(ev.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                          : "border-slate-800 bg-slate-950/80 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            EV-{String(globalIdx).padStart(2, "0")}
                          </span>
                          <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                            Day {ev.foundPhase}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {ev.category === "document"
                            ? "📄 文書記録"
                            : ev.category === "data"
                            ? "📊 観測データ"
                            : ev.category === "sample"
                            ? "🔬 検体・物証"
                            : ev.category === "testimony"
                            ? "🗣️ 証言調書"
                            : "📻 音声・通信"}
                        </span>
                      </div>
                      <div className="mt-1.5 font-bold text-xs text-white line-clamp-2">
                        {ev.title}
                      </div>
                      {ev.glossaryNote && (
                        <div className="mt-1 text-[10px] text-slate-400 truncate">
                          📖 下部余白に用語解説あり
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ③ 全体提示される地図や写真リスト */}
          {category === "visuals" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  全体提示マップ・写真 ({visualBoards.length}枚)
                </h3>

              </div>

              {/* 印刷向き・余白設定（証拠資料と同じ2列ボタン形式に統一） */}
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
                <button
                  onClick={() => setVisualOrientation("landscape_rotated")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    visualOrientation === "landscape_rotated"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🔄 A4縦最大化(90°回転)
                </button>
                <button
                  onClick={() => setVisualOrientation("portrait")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    visualOrientation === "portrait"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📄 通常向き(回転なし)
                </button>
              </div>

              <div className="space-y-2">
                {/* 📱 マッコウクジラ音響言語解析システム（QR＆画面説明・A4表裏2ページ） */}
                <button
                  onClick={() => {
                    setSelectedVisualId("vis-whale-sonar-qr-guide");
                    previewCanvasRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    selectedVisualId === "vis-whale-sonar-qr-guide"
                      ? "border-cyan-400 bg-cyan-950/70 shadow-md ring-1 ring-cyan-400/50"
                      : "border-cyan-800/60 bg-slate-950/90 hover:border-cyan-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-cyan-500/20 border border-cyan-500/40 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      Day 6 / 全体提示
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300">
                      📱 QR＆画面説明（A4・2P）
                    </span>
                  </div>
                  <div className="mt-1.5 font-bold text-xs text-white">
                    『マッコウクジラ音響言語解析システム』
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 truncate">
                    表面：QR＆PW（whale-study）／裏面：画面サンプル＆操作説明
                  </div>
                </button>

                {visualBoards.map((vb) => {
                  const isSelected =
                    selectedVisualId !== "vis-whale-sonar-qr-guide" &&
                    vb.id === activeVisual?.id;
                  return (
                    <button
                      key={vb.id}
                      onClick={() => {
                        setSelectedVisualId(vb.id);
                        if (vb.orientation) {
                          setVisualOrientation(vb.orientation);
                        }
                        previewCanvasRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                          : "border-slate-800 bg-slate-950/80 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                          {vb.dayNumber === 0 ? "全域" : `Day ${vb.dayNumber}`}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {vb.boardType === "nautical_chart_white"
                            ? "🧭 白海図（PL用）"
                            : vb.boardType === "nautical_chart_gm"
                            ? "🎯 GM解析海図"
                            : vb.boardType === "aerial_photo"
                            ? "📷 航空偵察写真"
                            : vb.boardType === "tactical_chart" || vb.boardType === "sector_grid"
                            ? "🎯 索敵作戦図"
                            : vb.boardType === "sonar_photo"
                            ? "📷 索敵撮影写真"
                            : vb.boardType.includes("eruption") || vb.boardType === "seismic_chart"
                            ? "🌋 噴火観測図"
                            : vb.boardType === "day4_shrine_chronicle"
                            ? "📜 古文書・手記"
                            : vb.boardType === "theater_map" || vb.boardType === "route_map"
                            ? "🗺️ 広域作戦海図"
                            : "🖼️ 図版・写真"}
                        </span>
                      </div>
                      <div className="mt-1.5 font-bold text-xs text-white">{vb.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                        {vb.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ④ GM進行資料選択リスト */}
          {category === "gm_guides" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  GM進行資料（開始前＋全{(project.timeline || []).length}フェーズ）
                </h3>
              </div>

              {/* 区分切替（証拠資料と同一の2列グリッド・インディゴ選択で統一） */}
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
                <button
                  onClick={() => setGmGuideViewMode("flowchart")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmGuideViewMode === "flowchart"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🔀 分岐チャート(A4)
                </button>
                <button
                  onClick={() => setGmGuideViewMode("daily_sheet")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmGuideViewMode === "daily_sheet"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📄 Day別 進行資料
                </button>
              </div>

              <div className="space-y-2">
                {allGmProgressionSteps.map((step) => {
                  const isPreGame = step.dayNumber === 0;
                  const isSelected = step.dayNumber === selectedGmDay;
                  const fc = GM_DAY_FLOWCHARTS.find((f) => f.dayNumber === step.dayNumber);
                  return (
                    <button
                      key={step.dayNumber}
                      onClick={() => {
                        setSelectedGmDay(step.dayNumber);
                        if (isPreGame && gmGuideViewMode === "flowchart") {
                          setGmGuideViewMode("daily_sheet");
                        }
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? isPreGame
                            ? "border-teal-400 bg-teal-950/70 shadow-md ring-1 ring-teal-400/50"
                            : "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                          : isPreGame
                          ? "border-teal-800/60 bg-slate-950/90 hover:border-teal-600"
                          : "border-slate-800 bg-slate-950/80 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold border ${
                            isPreGame
                              ? "bg-teal-500/20 border-teal-500/40 text-teal-300"
                              : "bg-indigo-500/20 border-indigo-500/40 text-indigo-300"
                          }`}
                        >
                          {isPreGame ? "ゲーム開始前" : `Day ${step.dayNumber}`}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {isPreGame
                            ? "🎙️ 導入シート"
                            : fc?.hasFailureBranch
                            ? "🔀 分岐あり"
                            : step.locationName}
                        </span>
                      </div>
                      <div className="mt-1.5 font-bold text-xs text-white">
                        {step.situationTitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ⑤ GM事前準備メニュー */}
          {category === "gm_prep" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  GM事前準備ツール
                </h3>
                <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  A4印刷用
                </span>
              </div>

              {/* ツール切替（全体目的シート / コイントークン / クジラ音＆日本語カード / 首下げネームタグ） */}
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => setGmPrepTool("goal_boards")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmPrepTool === "goal_boards"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🎯 目的シート (10枚)
                </button>
                <button
                  type="button"
                  onClick={() => setGmPrepTool("coin_tokens")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmPrepTool === "coin_tokens"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🪙 コイントークン
                </button>
                <button
                  type="button"
                  onClick={() => setGmPrepTool("whale_cards")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmPrepTool === "whale_cards"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🐋 クジラ音・日本語
                </button>
                <button
                  type="button"
                  onClick={() => setGmPrepTool("whale_judge_sheet")}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmPrepTool === "whale_judge_sheet"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📋 クジラ判定早見表
                </button>
                <button
                  type="button"
                  onClick={() => setGmPrepTool("nametags")}
                  className={`col-span-2 rounded-md px-1.5 py-1.5 text-[10px] font-bold transition ${
                    gmPrepTool === "nametags"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🏷️ ネームタグ (8枠)
                </button>
              </div>

              {gmPrepTool === "goal_boards" ? (
                <>
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-slate-200">🎯 全体掲示用・Day別目的シート</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      その日の大きな目的と回答担当者を特大文字で記したA4横置きシート（全10枚）です。会場の全体から見える位置に掲示することで、議論のゴールが明確になります。
                    </div>
                  </div>

                  <div className="space-y-2">
                    {GM_GOAL_BOARDS.map((board) => {
                      const isSelected = selectedGoalBoardId === board.id;
                      return (
                        <button
                          key={board.id}
                          type="button"
                          onClick={() => selectGoalBoardDocument(board.id)}
                          className={`w-full rounded-xl border p-3 text-left transition ${
                            isSelected
                              ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                              : "border-slate-800 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-900"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                isSelected
                                  ? "bg-indigo-500/20 border border-indigo-500/40 text-indigo-300"
                                  : "bg-slate-900 border border-slate-800 text-slate-400"
                              }`}
                            >
                              {board.phaseBadge}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              A4横・#{String(board.sheetNumber).padStart(2, "0")}
                            </span>
                          </div>
                          <div className="mt-1.5 font-bold text-xs text-white leading-snug">
                            {board.line1}
                          </div>
                          {board.line2 && (
                            <div className="mt-0.5 font-bold text-xs text-indigo-200 leading-snug">
                              {board.line2}
                            </div>
                          )}
                          <div className="mt-1 text-[10px] text-slate-400">
                            {board.timingNote}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : gmPrepTool === "coin_tokens" ? (
                <>
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-slate-200">🪙 海図用コイントークン（2.49cmコイン対応）</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      直径2.49cmのコインに貼れるよう、少し大きめの切り抜き円（外径2.62cm・内枠2.49cm）と大きな文字で設計されたA4一括シートです。
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="w-full rounded-xl border border-indigo-500 bg-indigo-950/70 p-3 text-left shadow-md ring-1 ring-indigo-500/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                          A4・全19個＋予備8個
                        </span>
                        <span className="text-[10px] font-mono text-slate-300">
                          直径2.49cmコイン用
                        </span>
                      </div>
                      <div className="font-bold text-xs text-white">
                        海図用コイントークン一括シート
                      </div>
                      <div className="text-[11px] text-slate-300 space-y-0.5">
                        <div>・ソノブイ × 3</div>
                        <div>・遭難船 × 1 ／ 巡視船 × 1</div>
                        <div>・暗礁 × 2</div>
                        <div>・火山噴火／海底噴火 × 6</div>
                        <div>・火山性微動 × 6</div>
                      </div>
                    </div>
                  </div>
                </>
              ) : gmPrepTool === "whale_cards" ? (
                <>
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-slate-200">🐋 クジラクリック音・日本語 ＆ 狂気の深淵（MTG横長）</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      Wi-Fiが使えない環境に備え、クジラクリック音（28枚）とそれにあてはめる日本語（29枚）、狂気の深淵（1枚）をMTG横長サイズ（横88mm×縦63mm）で印刷できる一覧シートです。
                    </div>
                  </div>

                  {/* 表示・印刷対象の絞り込み */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400">
                      表示・印刷する種別
                    </span>
                    <div className="space-y-1.5">
                      {(
                        [
                          {
                            id: "all",
                            badge: "全66枚（A4横・9頁）",
                            title: "すべて（Day 6用58枚［深淵含む］＋ Day 7専用8枚）",
                          },
                          {
                            id: "click_sound",
                            badge: "全28枚（A4横・4頁）",
                            title: "🌊 クジラクリック音のみ（音 #01〜#28）",
                          },
                          {
                            id: "japanese_meaning",
                            badge: "全29枚（A4横・4頁）",
                            title: "🏷️ あてはめる日本語のみ（日本語 #01〜#29）",
                          },
                          {
                            id: "abyss_only",
                            badge: "1枚（A4横・1頁）",
                            title: "👁️ 狂気の深淵のみ（赤×黒・Day 6アナログ用）",
                          },
                          {
                            id: "day7_only",
                            badge: "全8枚（A4横・別シート1頁）",
                            title: "🐋 Day 7 専用シート（受信音4枚 ＋ 日本語4枚）",
                          },
                        ] as const
                      ).map((opt) => {
                        const isSelected = whaleMtgFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setWhaleMtgFilter(opt.id)}
                            className={`w-full rounded-xl border p-2.5 text-left transition ${
                              isSelected
                                ? "border-indigo-500 bg-indigo-950/70 shadow-md ring-1 ring-indigo-500/40"
                                : "border-slate-800 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-900"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  isSelected
                                    ? "bg-indigo-500/20 border border-indigo-500/40 text-indigo-300"
                                    : "bg-slate-900 border border-slate-800 text-slate-400"
                                }`}
                              >
                                {opt.badge}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                横88mm × 縦63mm
                              </span>
                            </div>
                            <div className="mt-1 font-bold text-xs text-white">
                              {opt.title}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : gmPrepTool === "whale_judge_sheet" ? (
                <>
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-slate-200">📋 クジラ言語 アナログ判定早見表（GM用）</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      スマホやイヤフォンを使えない場合に、GMがアナログ資料でクジラの反応を即座に判定するためのA4縦3頁カンペシートです。
                    </div>
                  </div>
                  <div className="w-full rounded-xl border border-indigo-500 bg-indigo-950/70 p-3 text-left shadow-md ring-1 ring-indigo-500/40 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                        A4縦・全3頁
                      </span>
                      <span className="text-[10px] font-mono text-slate-300">GM専用</span>
                    </div>
                    <div className="font-bold text-xs text-white">収録内容</div>
                    <div className="text-[11px] text-slate-300 space-y-0.5">
                      <div>・1頁目：基本判定ルール ＋ 挨拶・行動・親子（16組）</div>
                      <div>・2頁目：方角・海域パターン一覧（19組）</div>
                      <div>・3頁目：全28音 正解対応表 ＋ 狂気の深淵・Day 7 メモ</div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-slate-200">🏷️ ネームタグ（首下げ名札中紙）</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      市販の首下げ名札ケース（名刺サイズ〜A7）に入る中紙です。文字が中央に大きく配置されており、ホルダーの枠で端が隠れても名前とルビが欠けません。
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="w-full rounded-xl border border-indigo-500 bg-indigo-950/70 p-3 text-left shadow-md ring-1 ring-indigo-500/40">
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                          A4・8面配置
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          全7名 ＋ GM用
                        </span>
                      </div>
                      <div className="mt-1.5 font-bold text-xs text-white flex items-center gap-1.5">
                        <IdCard className="h-3.5 w-3.5 text-indigo-400" />
                        首下げネームタグ一括シート
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        切り取り線（破線）付き・中央セーフエリア配置
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* 右メインキャンバス：すべてのタブで「証拠資料」と同じ白い用紙コンテナに統一 */}
        <div ref={previewCanvasRef} data-handout-canvas className="col-span-9 flex-1 overflow-y-auto bg-slate-900/90 p-6 md:p-10">
          <div
            ref={printableSheetRef}
            className="mx-auto max-w-4xl bg-white text-slate-900 border border-slate-300 shadow-xl font-sans rounded-sm p-6 sm:p-7 print:p-0 print:border-0 print:shadow-none print:max-w-none transition-all relative"
          >

            {/* ================================================================
                ① 個人向けハンドアウト（6項目シンプル本紙 ＆ 別配付カード）
               ================================================================ */}
            {category === "handouts" && activeChar && (
              <div className="space-y-6">
                {handoutViewMode === "sheet" ? (
                  /* ------------------------------------------------------------
                     📄 個人ハンドアウト（B5規格・全3枚組：①表紙 ②メンバー紹介 ③個人秘匿）
                     ------------------------------------------------------------ */
                  <div className="space-y-6 font-sans">
                    {/* 画面上部タイトル ＆ 右上印刷ボタン行 */}
                    <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold tracking-widest text-slate-500 block">
                          {project.title} ― 個人ハンドアウト（B5規格・全3枚組・全{(project.characters || []).length}名）
                        </span>
                        <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                          個人ハンドアウト（選択中：{cleanCharacterName(activeChar.name)} / 3枚組）
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            printCharacterHandoutsB5(
                              project.characters || [],
                              project.title,
                              activeChar.id
                            )
                          }
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          このPC（3枚組）をB5印刷 / PDF保存
                        </button>
                        <button
                          type="button"
                          onClick={handlePrintAllCharactersB5}
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          全員分（全21枚）を一括B5印刷 / PDF保存
                        </button>
                      </div>
                    </div>

                    {/* 3枚組切り替えタブ */}
                    <div className="no-print flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setHandoutSheetPage("all")}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          handoutSheetPage === "all"
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "text-slate-600 hover:bg-white hover:text-slate-900"
                        }`}
                      >
                        📄 全3枚を連続表示
                      </button>
                      <button
                        type="button"
                        onClick={() => setHandoutSheetPage(1)}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          handoutSheetPage === 1
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "text-slate-600 hover:bg-white hover:text-slate-900"
                        }`}
                      >
                        ① 1枚目：表紙（役職・氏名）
                      </button>
                      <button
                        type="button"
                        onClick={() => setHandoutSheetPage(2)}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          handoutSheetPage === 2
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "text-slate-600 hover:bg-white hover:text-slate-900"
                        }`}
                      >
                        ② 2枚目：チームメンバー紹介（全7名）
                      </button>
                      <button
                        type="button"
                        onClick={() => setHandoutSheetPage(3)}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          handoutSheetPage === 3
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "text-slate-600 hover:bg-white hover:text-slate-900"
                        }`}
                      >
                        ③ 3枚目：内面・記憶・自己紹介
                      </button>
                    </div>

                    {/* ========================================================
                        【1枚目】表紙シート（肩書きと名前のみ・白地・最初にプレイヤー達が見る）
                       ======================================================== */}
                    {(handoutSheetPage === "all" || handoutSheetPage === 1) && (
                      <div className="rounded-lg border-2 border-slate-800 bg-white p-6 sm:p-8 shadow-md flex flex-col justify-between min-h-[580px] space-y-6">
                        {/* ヘッダー */}
                        <div className="border-b-2 border-slate-900 pb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[10.5px] font-bold tracking-wider uppercase text-slate-500">
                              合同対策本部 公式記録資料
                            </span>
                            <span className="text-xs font-black text-slate-900">
                              『{project.title}』
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              拠点：{activeChar.location === "headquarters" ? "海上保安庁東京本部" : "小笠原・現地救難隊"}
                            </span>
                          </div>
                        </div>

                        {/* 中央配役カード（白地・格式ある二重枠・省インク印刷仕様） */}
                        <div className="my-auto py-14 px-8 rounded-2xl bg-white border-2 border-slate-900 text-slate-900 text-center shadow-sm flex flex-col items-center justify-center space-y-4">
                          <span className="rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                            {activeChar.location === "headquarters" ? "海上保安庁東京本部" : "小笠原・現地救難隊"}
                          </span>
                          <div className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-wide">
                            {activeChar.profession}
                          </div>
                          <div className="space-y-1">
                            {CHARACTER_NAME_RUBIES[activeChar.id] && (
                              <div className="text-sm font-bold tracking-[0.3em] text-slate-500 pl-[0.3em]">
                                {CHARACTER_NAME_RUBIES[activeChar.id]}
                              </div>
                            )}
                            <div className="text-4xl sm:text-5xl font-black tracking-[0.2em] text-slate-950 pl-[0.2em]">
                              {cleanCharacterName(activeChar.name)}
                            </div>
                          </div>
                          <div className="pt-4 text-xs font-semibold text-slate-500 border-t border-slate-200 w-2/3 mx-auto">
                            合同対策本部 構成員 // 『{project.title}』
                          </div>
                        </div>

                        {/* フッター */}
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                          <span>合同対策本部 記録 // JIS B5 規格ハンドアウト</span>
                          <span className="font-mono font-bold">B5 1/3 頁（表紙）</span>
                        </div>
                      </div>
                    )}

                    {/* ========================================================
                        【2枚目】チームメンバー紹介シート（全7名一覧・自分はグレー表示）
                       ======================================================== */}
                    {(handoutSheetPage === "all" || handoutSheetPage === 2) && (
                      <div className="rounded-lg border-2 border-slate-800 bg-white p-6 sm:p-8 shadow-md flex flex-col justify-start min-h-[580px] space-y-4">
                        {/* ヘッダー */}
                        <div className="border-b-2 border-slate-900 pb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[10.5px] font-bold tracking-wider uppercase text-slate-500">
                              合同対策本部 チーム編成
                            </span>
                            <span className="text-xs font-black text-slate-900">
                              『{project.title}』
                            </span>
                          </div>
                          <span className="rounded bg-blue-900 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                            【公開情報】対策本部 参加メンバー一覧（全{(project.characters || []).length}名）
                          </span>
                        </div>

                        {/* サブガイドバー */}
                        <div className="rounded border border-slate-200 bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600 font-semibold flex items-center justify-between">
                          <span>※自己紹介フェーズや議論の際、各PCの役職や公開プロフィールを手元で確認できる一覧シートです</span>
                          <span className="text-slate-500 font-bold">（※灰色の枠は【あなた】です）</span>
                        </div>

                        {/* メンバー一覧（全7名・上詰め配置） */}
                        <div className="space-y-2 flex-none">
                          {(project.characters || []).map((m) => {
                            const isSelf = m.id === activeChar.id;
                            const mRuby = CHARACTER_COMPACT_RUBIES[m.id] || "";
                            const mLoc = m.location === "headquarters" ? "東京本部" : "小笠原現地";

                            return (
                              <div
                                key={m.id}
                                className={`rounded-lg border p-3 flex flex-col sm:flex-row items-start sm:items-center gap-3 transition ${
                                  isSelf
                                    ? "border-slate-300 bg-slate-100/70 text-slate-400"
                                    : "border-slate-300 bg-white text-slate-900 shadow-sm"
                                }`}
                              >
                                {/* バッジ列 */}
                                <div className="flex sm:flex-col items-center justify-center gap-1 min-w-[70px] border-b sm:border-b-0 sm:border-r border-slate-200 pb-1 sm:pb-0 sm:pr-3 w-full sm:w-auto">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                      isSelf
                                        ? "bg-slate-200 text-slate-400"
                                        : "bg-slate-100 text-slate-700 border border-slate-300"
                                    }`}
                                  >
                                    {mLoc}
                                  </span>
                                  {isSelf && (
                                    <span className="rounded bg-slate-300 px-1.5 py-0.5 text-[9px] font-black text-slate-600">
                                      あなた
                                    </span>
                                  )}
                                </div>

                                {/* 情報列 */}
                                <div className="flex-1 space-y-1">
                                  <div className="flex flex-wrap items-baseline gap-2">
                                    <span
                                      className={`text-base font-black tracking-wide ${
                                        isSelf ? "text-slate-400" : "text-slate-950"
                                      }`}
                                    >
                                      <ruby>
                                        {cleanCharacterName(m.name)}
                                        {mRuby && (
                                          <rt
                                            className={`text-[10px] ${
                                              isSelf ? "text-slate-400" : "text-slate-500"
                                            }`}
                                          >
                                            {mRuby}
                                          </rt>
                                        )}
                                      </ruby>
                                    </span>
                                    <span
                                      className={`text-xs sm:text-[13px] font-bold ${
                                        isSelf ? "text-slate-400" : "text-slate-700"
                                      }`}
                                    >
                                      {m.profession}
                                    </span>
                                  </div>
                                  <p
                                    className={`text-[13.5px] leading-relaxed ${
                                      isSelf ? "text-slate-400" : "text-slate-700"
                                    }`}
                                  >
                                    {m.handout?.publicProfile || ""}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* フッター */}
                        <div className="mt-auto pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                          <span>合同対策本部 記録 // JIS B5 規格ハンドアウト</span>
                          <span className="font-mono font-bold">B5 2/3 頁（メンバー紹介）</span>
                        </div>
                      </div>
                    )}

                    {/* ========================================================
                        【3枚目】個人秘匿シート（内面・記憶・自己紹介台詞）
                       ======================================================== */}
                    {(handoutSheetPage === "all" || handoutSheetPage === 3) && (
                      <div className="rounded-lg border-2 border-slate-800 bg-white p-6 sm:p-8 shadow-md flex flex-col justify-start min-h-[580px] space-y-4">
                        {/* ヘッダー（3段スタック構造） */}
                        <div className="border-b-2 border-slate-900 pb-2 space-y-1">
                          <div className="text-[10.5px] font-bold tracking-wider uppercase text-slate-500">
                            合同対策本部
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-base sm:text-lg font-black text-slate-900">
                              個人記録　{cleanCharacterName(activeChar.name)}
                            </span>
                            <span className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              拠点：{activeChar.location === "headquarters" ? "海上保安庁東京本部" : "小笠原・現地救難隊"}
                            </span>
                          </div>
                          <div className="rounded bg-slate-900 px-3 py-1 text-center text-xs font-bold tracking-wider text-white">
                            【非公開情報】他のプレイヤーには見せないでください
                          </div>
                        </div>

                        {/* ① あなたの内面・行動指針（誇り vs 喪失） */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between px-0.5">
                            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <Lock className="h-3.5 w-3.5 text-slate-700" />
                              <span>あなたの内面・行動指針</span>
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* 誇り・信条 */}
                            <div className="rounded-lg border border-amber-300/80 bg-amber-50/50 p-3.5">
                              <div className="text-xs font-bold text-amber-950 border-b border-amber-200/80 pb-1 mb-2 flex items-center gap-1">
                                <span>✦</span>
                                <span>誇り・信条・行動指針</span>
                              </div>
                              <p className="text-[13.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                                {formatJapaneseParagraphs(activeChar.handout?.internalDrama?.pride || "")}
                              </p>
                            </div>

                            {/* 過去の喪失・悔恨 */}
                            <div className="rounded-lg border border-slate-300 bg-slate-50/70 p-3.5">
                              <div className="text-xs font-bold text-slate-800 border-b border-slate-200 pb-1 mb-2 flex items-center gap-1">
                                <span>✦</span>
                                <span>過去の喪失・悔恨</span>
                              </div>
                              <p className="text-[13.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                                {formatJapaneseParagraphs(activeChar.handout?.internalDrama?.loss || "")}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* ② あなたの記憶（全幅・自然な高さ） */}
                        <div className="rounded-lg border border-slate-300 bg-white p-4 shadow-sm flex-none">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2.5">
                            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <BookOpen className="h-4 w-4 text-indigo-700" />
                              <span>あなたの記憶（当日の状況・背景情報）</span>
                            </h3>
                          </div>
                          <div
                            className="text-[14px] leading-relaxed text-slate-800 tracking-normal [&_ruby]:ruby-align-center [&_rt]:text-[10px] [&_rt]:text-slate-500"
                            dangerouslySetInnerHTML={{
                              __html: formatJapaneseParagraphsHtml(activeChar.introduction),
                            }}
                          />
                        </div>

                        {/* ③ 自己紹介（開始時ロールプレイ台詞・シートの最後） */}
                        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4">
                          <div className="flex items-center justify-between border-b border-indigo-200 pb-1.5 mb-2.5">
                            <h3 className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                              <span>💬</span>
                              <span>自己紹介（開始時ロールプレイ台詞）</span>
                            </h3>
                            <span className="text-[10px] font-bold text-indigo-600">
                              ※ゲーム開始の自己紹介フェーズでそのまま音読してください
                            </span>
                          </div>
                          <blockquote className="border-l-4 border-indigo-500 pl-3 text-[14px] font-medium leading-relaxed italic text-slate-900 whitespace-pre-wrap">
                            {formatJapaneseParagraphs(activeChar.handout?.handoutBody || "")}
                          </blockquote>
                        </div>

                        {/* フッター */}
                        <div className="mt-auto pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                          <span>合同対策本部 記録 // JIS B5 規格ハンドアウト</span>
                          <span className="font-mono font-bold">B5 3/3 頁（個人秘匿シート）</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : handoutViewMode === "cards" ? (
                  /* ------------------------------------------------------------
                     📑 個別資料（全14枚：Day 1〜6 配布7枚 ＋ Day 7 配布7枚・両面印刷対応）
                     ------------------------------------------------------------ */
                  <div className="space-y-6">
                    <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold tracking-widest text-slate-500 block">
                          {project.title} ― 個別資料（全{SPECIAL_CHARACTER_CARDS.length}枚・A4 4分割 両面印刷レイアウト）
                        </span>
                        <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                          {specialCardFilterMode === "day7"
                            ? "個別資料（Day 7 配布）一覧（全7枚：東京＝青・坂凪＝紫・小笠原＝赤 ／ 両面印刷対応）"
                            : specialCardFilterMode === "day1to6"
                            ? "個別資料（Day 1〜6 配布）一覧（全7枚：表紙ページ ／ 内容ページ分離・長辺とじ両面印刷対応）"
                            : `個別資料一覧（全${SPECIAL_CHARACTER_CARDS.length}枚：表紙ページ ／ 内容ページ分離・長辺とじ両面印刷対応）`}
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePrintDesignedSheet}
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          A4 両面印刷用（表紙／内容ページ）で印刷・PDF保存
                        </button>
                      </div>
                    </div>

                    <div className="no-print rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-950 leading-relaxed">
                      <strong>🖨️ コンビニ・キンコーズ・家庭用プリンタの両面印刷（長辺とじ）完全対応：</strong>
                      奇数ページに<strong>「表紙のみ（4枚）」</strong>、偶数ページに<strong>「内容のみ（4枚・裏表が重なるよう左右反転配置）」</strong>が交互に並びます。そのまま1つのPDFとして<strong>「倍率100％（等倍）・両面印刷（長辺とじ）」</strong>で出力し、表面（奇数ページ）に入った<strong>上下左右＋中央の破線（タテ3本・ヨコ3本）</strong>に沿ってカットすると、四辺すべて均等な3mm余白（98×139mm）で表裏がピタッと一致します（※裏面には切り取り線を入れないため、印刷のわずかなズレでも余計な線が残りません。左メニューで「Day 7 配布(7)」を選ぶと、個別資料［Day 7 配布］7枚［東京＝青・坂凪＝紫・小笠原＝赤］だけを印刷できます）。
                    </div>

                    {(() => {
                      const rawCardsSource =
                        project.specialCharacterCards &&
                        project.specialCharacterCards.length === SPECIAL_CHARACTER_CARDS.length
                          ? project.specialCharacterCards
                          : SPECIAL_CHARACTER_CARDS;
                      const mergedCards = rawCardsSource.map((c) => {
                        const master = SPECIAL_CHARACTER_CARDS.find((m) => m.id === c.id);
                        return master
                          ? {
                              ...c,
                              title: master.title,
                              frontTitleHtml: master.frontTitleHtml,
                              description: master.description,
                              rubyHtml: master.rubyHtml,
                              glossaryNote: master.glossaryNote,
                              revealDayLabel: master.revealDayLabel,
                              categoryLabel: master.categoryLabel,
                              accentHex: master.accentHex,
                            }
                          : c;
                      });
                      const cardsSource = mergedCards.filter((c) =>
                        specialCardFilterMode === "day7"
                          ? c.revealDayNumber === 7
                          : specialCardFilterMode === "day1to6"
                          ? c.revealDayNumber <= 6
                          : true
                      );

                      const sheets: ((typeof cardsSource)[number] | null)[][] = [];
                      for (let i = 0; i < cardsSource.length; i += 4) {
                        sheets.push([
                          cardsSource[i] ?? null,
                          cardsSource[i + 1] ?? null,
                          cardsSource[i + 2] ?? null,
                          cardsSource[i + 3] ?? null,
                        ]);
                      }

                      const getSecretCardTheme = (accentHex: string) =>
                        accentHex === "#7e22ce"
                          ? {
                              frontBg: "#faf5ff",
                              backBg: "#fdfaff",
                              badgeBg: "#f3e8ff",
                              badgeBorder: "#c084fc",
                              badgeText: "#581c87",
                            }
                          : accentHex === "#dc2626"
                          ? {
                              frontBg: "#fef2f2",
                              backBg: "#fffafa",
                              badgeBg: "#fee2e2",
                              badgeBorder: "#f87171",
                              badgeText: "#991b1b",
                            }
                          : {
                              frontBg: "#eff6ff",
                              backBg: "#f8fbff",
                              badgeBg: "#dbeafe",
                              badgeBorder: "#60a5fa",
                              badgeText: "#1e3a8a",
                            };

                      const renderFrontFace = (
                        card: (typeof cardsSource)[number] | null,
                        slotKey: string
                      ) => {
                        if (!card) {
                          return (
                            <div
                              key={slotKey}
                              className="card-empty-slot hidden md:flex print:block items-center justify-center rounded-md border border-dashed border-slate-200 min-h-[380px] text-xs text-slate-400"
                            >
                              <span className="no-print">（空白枠：両面位置合わせ用）</span>
                            </div>
                          );
                        }
                        const charShort = (card.characterName || "").split("（")[0];
                        const cardLabel = card.categoryLabel || `個別資料（${charShort}）`;
                        const isSelected = card.characterId === activeChar?.id;
                        const isSecretCard = card.revealDayNumber === 7;
                        const secretTheme = getSecretCardTheme(card.accentHex);

                        return (
                          <div
                            key={slotKey}
                            onClick={() => setSelectedCharId(card.characterId)}
                            className={`card-face-134mm cursor-pointer rounded-md border-2 p-5 flex flex-col justify-between min-h-[380px] shadow-sm transition ${
                              isSelected ? "ring-2 ring-indigo-500 print:ring-0" : ""
                            }`}
                            style={{
                              borderColor: card.accentHex,
                              backgroundColor: isSecretCard ? secretTheme.frontBg : "#f8fafc",
                            }}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className="rounded border px-2 py-0.5 font-bold"
                                style={{
                                  backgroundColor: isSecretCard ? secretTheme.badgeBg : "#eff6ff",
                                  borderColor: isSecretCard ? secretTheme.badgeBorder : "#93c5fd",
                                  color: isSecretCard ? secretTheme.badgeText : "#1e40af",
                                }}
                              >
                                {card.revealDayLabel}
                              </span>
                              <span
                                className="rounded px-2.5 py-0.5 font-bold text-white"
                                style={{ backgroundColor: card.accentHex }}
                              >
                                {cardLabel}
                              </span>
                            </div>

                            <div className="my-auto py-5 text-center space-y-2.5">
                              <div
                                className="text-[11px] font-bold tracking-widest"
                                style={{ color: card.accentHex }}
                              >
                                海上保安庁・合同対策本部
                              </div>
                              {card.frontTitleHtml ? (
                                <div
                                  className="card-front-title-20px text-[20px] text-xl font-black text-slate-900 leading-snug px-2"
                                  dangerouslySetInnerHTML={{ __html: card.frontTitleHtml }}
                                />
                              ) : (
                                <div className="card-front-title-20px text-[20px] text-xl font-black text-slate-900 leading-snug px-2">
                                  {card.title}
                                </div>
                              )}
                              <div
                                className="mx-auto w-4/5 border-t-2 pt-2 text-xs font-bold"
                                style={{
                                  borderColor: card.accentHex,
                                  color: card.accentHex,
                                }}
                              >
                                {cardLabel}
                              </div>
                            </div>

                            <div
                              className="border-t border-dashed pt-2 flex items-center justify-between"
                              style={{
                                borderColor: isSecretCard ? secretTheme.badgeBorder : "#cbd5e1",
                              }}
                            >
                              <span
                                className="text-[10.5px] font-bold"
                                style={{ color: card.accentHex }}
                              />
                              <span
                                className="font-mono text-xs font-bold"
                                style={{ color: card.accentHex }}
                              >
                                {card.cardCode} / {String(SPECIAL_CHARACTER_CARDS.length).padStart(2, "0")}
                              </span>
                            </div>
                          </div>
                        );
                      };

                      const renderBackFace = (
                        card: (typeof cardsSource)[number] | null,
                        slotKey: string
                      ) => {
                        if (!card) {
                          return (
                            <div
                              key={slotKey}
                              className="card-empty-slot hidden md:flex print:block items-center justify-center rounded-md border border-dashed border-slate-200 min-h-[380px] text-xs text-slate-400"
                            >
                              <span className="no-print">（空白枠：両面位置合わせ用）</span>
                            </div>
                          );
                        }
                        const charShort = (card.characterName || "").split("（")[0];
                        const cardLabel = card.categoryLabel || `個別資料（${charShort}）`;
                        const isSelected = card.characterId === activeChar?.id;
                        const isSecretCard = card.revealDayNumber === 7;
                        const secretTheme = getSecretCardTheme(card.accentHex);

                        return (
                          <div
                            key={slotKey}
                            onClick={() => setSelectedCharId(card.characterId)}
                            className={`card-face-134mm cursor-pointer rounded-md border-2 p-5 flex flex-col justify-between min-h-[380px] shadow-sm transition ${
                              isSelected ? "ring-2 ring-indigo-500 print:ring-0" : ""
                            }`}
                            style={{
                              borderColor: card.accentHex,
                              backgroundColor: isSecretCard ? secretTheme.backBg : "#ffffff",
                            }}
                          >
                            <div>
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span
                                  className="rounded px-2.5 py-0.5 font-bold text-white"
                                  style={{ backgroundColor: card.accentHex }}
                                >
                                  {cardLabel}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="rounded border px-2 py-0.5 font-bold"
                                    style={{
                                      backgroundColor: isSecretCard ? secretTheme.badgeBg : "#eff6ff",
                                      borderColor: isSecretCard ? secretTheme.badgeBorder : "#93c5fd",
                                      color: isSecretCard ? secretTheme.badgeText : "#1e40af",
                                    }}
                                  >
                                    {card.revealDayLabel}
                                  </span>
                                  <span
                                    className="font-mono text-[11px] font-bold"
                                    style={{ color: card.accentHex }}
                                  >
                                    {card.cardCode}/{String(SPECIAL_CHARACTER_CARDS.length).padStart(2, "0")}
                                  </span>
                                </div>
                              </div>

                              <div
                                className="border-b-2 pb-1 mb-1.5"
                                style={{ borderColor: card.accentHex }}
                              >
                                <h3
                                  className="text-base font-extrabold"
                                  style={{ color: isSecretCard ? secretTheme.badgeText : "#0f172a" }}
                                >
                                  {card.title}
                                </h3>
                              </div>

                              {card.rubyHtml ? (
                                <div
                                  className="card-body-12px text-[14px] leading-[1.68] text-slate-800 text-left [&_ruby]:whitespace-nowrap [&_rt]:text-[7.5px] [&_rt]:leading-none [&_rt]:tracking-tight [&_rt]:text-slate-600 [&_rt]:font-semibold"
                                  dangerouslySetInnerHTML={{ __html: card.rubyHtml }}
                                />
                              ) : (
                                <div
                                  className={`card-body-12px text-[14px] ${
                                    card.glossaryNote || (card.description || "").length > 260
                                      ? "leading-[1.42]"
                                      : "leading-[1.52]"
                                  } text-slate-800 whitespace-pre-wrap text-left`}
                                >
                                  {renderColoredCardBody(card.description)}
                                </div>
                              )}
                            </div>

                            {card.glossaryNote && (
                              <div className="mt-1.5">
                                <div
                                  className="card-glossary-12px rounded border px-2.5 py-1.5 text-[12px] leading-[1.35] whitespace-pre-wrap"
                                  style={{
                                    backgroundColor: "#f0f9ff",
                                    borderColor: "#7dd3fc",
                                  }}
                                >
                                  {renderColoredGlossaryNote(card.glossaryNote)}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      };

                      return (
                        <div className="space-y-8 print:space-y-0">
                          {sheets.map((quad, sheetIdx) => {
                            const frontOrder = [quad[0], quad[1], quad[2], quad[3]];
                            // 長辺とじ両面印刷用：裏面は左右列を入れ替え（[左上=1, 右上=0, 左下=3, 右下=2]）
                            const backOrder = [quad[1], quad[0], quad[3], quad[2]];
                            const frontPageNum = sheetIdx * 2 + 1;
                            const backPageNum = sheetIdx * 2 + 2;

                            return (
                              <React.Fragment key={`sp-sheet-${sheetIdx}`}>
                                {/* 奇数ページ：表紙のみ 4枚 */}
                                <div className="duplex-sheet-block space-y-2 print:space-y-0">
                                  <div className="no-print flex items-center justify-between rounded bg-slate-800 px-3 py-1.5 text-xs font-bold text-white">
                                    <span>
                                      📄 第{sheetIdx + 1}シート 表面（{frontPageNum}ページ目）：【表紙のみ】4枚配置
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-300">
                                      配置順：左上 ➔ 右上 ➔ 左下 ➔ 右下（表面のみ切り取り線あり）
                                    </span>
                                  </div>
                                  <div className="duplex-a4-page rounded-lg border border-slate-200 bg-slate-50/40 p-4 relative">
                                    <div className="duplex-cut-guide-h-top hidden print:block" />
                                    <div className="duplex-cut-guide-h hidden print:block" />
                                    <div className="duplex-cut-guide-h-bottom hidden print:block" />
                                    <div className="duplex-cut-guide-v-left hidden print:block" />
                                    <div className="duplex-cut-guide-v hidden print:block" />
                                    <div className="duplex-cut-guide-v-right hidden print:block" />
                                    <div className="duplex-card-grid grid grid-cols-1 md:grid-cols-2 gap-5">
                                      {frontOrder.map((c, slotIdx) =>
                                        renderFrontFace(c, `sp-f-${sheetIdx}-${slotIdx}`)
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* 偶数ページ：内容のみ 4枚（長辺とじ裏面合わせ左右反転） */}
                                <div className="duplex-sheet-block space-y-2 print:space-y-0">
                                  <div className="no-print flex items-center justify-between rounded bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white">
                                    <span>
                                      📄 第{sheetIdx + 1}シート 裏面（{backPageNum}ページ目）：【内容のみ】4枚配置
                                    </span>
                                    <span className="font-mono text-[11px] text-indigo-200">
                                      ※両面印刷（長辺とじ）で表紙と一致するよう左右列を反転配置済み
                                    </span>
                                  </div>
                                  <div className="duplex-a4-page rounded-lg border border-indigo-200 bg-indigo-50/20 p-4 relative">
                                    <div className="duplex-card-grid grid grid-cols-1 md:grid-cols-2 gap-5">
                                      {backOrder.map((c, slotIdx) =>
                                        renderBackFace(c, `sp-b-${sheetIdx}-${slotIdx}`)
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                ) : handoutViewMode === "daily_briefings" ? (
                  /* ------------------------------------------------------------
                     📋 Day別・朝潮＆オペレーター（長津・舟越）ブリーフィング指令書（全11枚）
                     ------------------------------------------------------------ */
                  <div className="space-y-6">
                    <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold tracking-widest text-slate-500 block">
                          {project.title} ― 対策本部・日次ブリーフィング ＆ 途中追加指令シート（全{DAILY_COMMANDER_BRIEFINGS.length}枚）
                        </span>
                        <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                          Day別＆途中指令シート一覧（朝潮・長津・舟越用）
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePrintDesignedSheet}
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          表示中の指令書を印刷 / PDF保存
                        </button>
                      </div>
                    </div>

                    <div className="space-y-5 print:space-y-4">
                      {filteredBriefings.map((b, idx) => (
                        <div
                          key={b.id}
                          data-handout-id={b.id}
                          data-selected={b.id === activeBriefingId}
                          className={`rounded-md border-2 bg-white p-4 shadow-sm space-y-2.5 break-inside-avoid ${b.id === activeBriefingId ? "ring-2 ring-indigo-500 print:ring-0" : ""} ${
                            idx % 2 === 0 && idx > 0 ? "page-break-before" : ""
                          }`}
                          style={{
                            borderColor: b.isMidDayAddition ? "#3730a3" : "#1e293b",
                          }}
                        >
                          <div
                            className="flex items-start justify-between gap-2 border-b-2 pb-2"
                            style={{
                              borderColor: b.isMidDayAddition ? "#3730a3" : "#1e293b",
                            }}
                          >
                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <span
                                className="mt-0.5 shrink-0 rounded px-2.5 py-0.5 text-xs font-black text-white whitespace-nowrap"
                                style={{
                                  backgroundColor: b.isMidDayAddition ? "#3730a3" : "#0f172a",
                                }}
                              >
                                {b.badgeLabel}
                              </span>
                              <h3 className="briefing-title-15px text-[15.5px] font-black text-slate-900 leading-snug whitespace-pre-line">
                                {b.title}
                              </h3>
                            </div>
                          </div>

                          {/* 上段：舟越または長津からの緊急通信ブリーフィング / 途中アナウンス */}
                          <div
                            className="rounded border p-3 space-y-1.5"
                            style={{
                              backgroundColor: b.isMidDayAddition ? "#f5f7ff" : "#f8fafc",
                              borderColor: b.isMidDayAddition ? "#c7d2fe" : "#cbd5e1",
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span
                                className="briefing-subhead-13px text-[13.5px] font-extrabold"
                                style={{
                                  color: b.isMidDayAddition ? "#312e81" : "#1e293b",
                                }}
                              >
                                {b.nagatsuBriefingTitle}
                              </span>
                            </div>
                            {b.nagatsuBriefingRubyHtml ? (
                              <p
                                className="briefing-body-13px text-[13px] leading-[1.78] text-slate-800 font-medium [&_ruby]:whitespace-nowrap [&_rt]:text-[7.5px] [&_rt]:leading-none [&_rt]:tracking-tight [&_rt]:text-slate-600 [&_rt]:font-semibold"
                                dangerouslySetInnerHTML={{ __html: b.nagatsuBriefingRubyHtml }}
                              />
                            ) : (
                              <p className="briefing-body-13px text-[13px] leading-[1.78] text-slate-800 font-medium whitespace-pre-wrap">
                                {b.nagatsuBriefingText}
                              </p>
                            )}
                          </div>

                          {/* 上段後半：長津からの追加アナウンス（Day 5 開始時など・長津メモ連動） */}
                          {b.secondaryBriefingTitle && b.secondaryBriefingText && (
                            <div
                              className="rounded border p-3 space-y-1.5"
                              style={{
                                backgroundColor: "#fff7ed",
                                borderColor: "#fdba74",
                              }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span
                                  className="briefing-subhead-13px text-[13.5px] font-extrabold"
                                  style={{
                                    color: "#9a3412",
                                  }}
                                >
                                  {b.secondaryBriefingTitle}
                                </span>
                              </div>
                              {b.secondaryBriefingRubyHtml ? (
                                <p
                                  className="briefing-body-13px text-[13px] leading-[1.78] text-slate-800 font-medium [&_ruby]:whitespace-nowrap [&_rt]:text-[7.5px] [&_rt]:leading-none [&_rt]:tracking-tight [&_rt]:text-slate-600 [&_rt]:font-semibold"
                                  dangerouslySetInnerHTML={{ __html: b.secondaryBriefingRubyHtml }}
                                />
                              ) : (
                                <p className="briefing-body-13px text-[13px] leading-[1.78] text-slate-800 font-medium whitespace-pre-wrap">
                                  {b.secondaryBriefingText}
                                </p>
                              )}
                            </div>
                          )}

                          {/* 下段：危機管理官 朝潮（PC1）の指揮ミッション */}
                          <div className="rounded border border-slate-300 bg-white p-3 space-y-1.5">
                            <div
                              className="briefing-subhead-13px text-[13.5px] font-extrabold border-b border-slate-200 pb-1"
                              style={{
                                color: b.isMidDayAddition ? "#1e3a8a" : "#0f172a",
                              }}
                            >
                              {b.isMidDayAddition
                                ? "🧭 危機管理官 朝潮がこの局面で指揮・達成すべき追加ミッション"
                                : `🧭 危機管理官 朝潮がDay${b.dayNumber}で指揮・達成すべきミッション`}
                            </div>
                            {b.missionLeadText && (
                              <p className="briefing-body-13px text-[13px] leading-[1.72] text-slate-800 font-semibold">
                                {renderColoredCardBody(b.missionLeadText)}
                              </p>
                            )}
                            <ul className="briefing-body-13px space-y-1.5 text-[13px] leading-[1.72] text-slate-800 list-none">
                              {b.asashioMissions.map((m, mIdx) => (
                                <li key={mIdx} className="flex items-start gap-2">
                                  <span className="mt-1 inline-block h-3.5 w-3.5 rounded border border-slate-500 bg-white shrink-0" />
                                  <span>{renderColoredCardBody(m)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="text-[10px] text-slate-500 flex items-center justify-end pt-1 border-t border-dashed border-slate-200">
                            <span className="font-mono font-bold">{b.sheetCode}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* ------------------------------------------------------------
                     🎙️ 長津（PC7）専用 フェーズ進行＆ミッション達成時 長津メモ一覧（全9枚・横長133mm×92mm・A4横4分割両面印刷対応・オレンジ統一）
                     ------------------------------------------------------------ */
                  <div className="space-y-6">
                    <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold tracking-widest text-slate-500 block">
                          {project.title} ― 長津（PC7）専用 フェーズ進行＆ミッション達成時 長津メモ（全{NAGATSU_PHASE_CARDS.length}枚・横長133mm×92mm ／ A4横 4分割 両面印刷レイアウト）
                        </span>
                        <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                          長津メモ一覧（全{NAGATSU_PHASE_CARDS.length}枚・横長デザイン ／ NG-08は枝番2枚組）
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePrintDesignedSheet}
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          A4横 両面印刷用（表紙／内容ページ）で印刷・PDF保存
                        </button>
                      </div>
                    </div>

                    <div className="no-print rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-950 leading-relaxed">
                      <strong>🖨️ コンビニ・キンコーズ・家庭用プリンタのA4横・両面印刷（短辺とじ）完全対応：</strong>
                      奇数ページに<strong>「表紙のみ（横長4枚）」</strong>、偶数ページに<strong>「内容のみ（横長4枚・裏表が重なるよう左右反転配置）」</strong>が交互に並びます。そのまま1つのPDFとして<strong>「A4横・倍率100％（等倍）・両面印刷（短辺とじ）」</strong>で出力し、表面（奇数ページ）に入った<strong>上下左右＋中央の破線（タテ3本・ヨコ3本）</strong>に沿ってカットすると、四辺すべて均等な3mm余白（139×98mm）で表裏がピタッと一致します（※裏面には切り取り線を入れないため、印刷のわずかなズレでも余計な線が残りません）。
                    </div>

                    {(() => {
                      const sheets: ((typeof NAGATSU_PHASE_CARDS)[number] | null)[][] = [];
                      for (let i = 0; i < NAGATSU_PHASE_CARDS.length; i += 4) {
                        sheets.push([
                          NAGATSU_PHASE_CARDS[i] ?? null,
                          NAGATSU_PHASE_CARDS[i + 1] ?? null,
                          NAGATSU_PHASE_CARDS[i + 2] ?? null,
                          NAGATSU_PHASE_CARDS[i + 3] ?? null,
                        ]);
                      }

                      const renderNagatsuFront = (
                        nc: (typeof NAGATSU_PHASE_CARDS)[number] | null,
                        slotKey: string
                      ) => {
                        if (!nc) {
                          return (
                            <div
                              key={slotKey}
                              className="card-empty-slot-landscape hidden md:flex print:block items-center justify-center rounded-md border border-dashed border-slate-200 aspect-[133/92] text-xs text-slate-400"
                            >
                              <span className="no-print">（空白枠：両面位置合わせ用）</span>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={slotKey}
                            data-handout-id={nc.id}
                            data-handout-face="front"
                            data-selected={nc.id === activePhaseCardId}
                            className={`card-face-landscape-133x92 rounded-md border-2 p-4 flex flex-col justify-between aspect-[133/92] shadow-sm ${nc.id === activePhaseCardId ? "ring-2 ring-indigo-500 print:ring-0" : ""}`}
                            style={{
                              borderColor: nc.accentHex,
                              backgroundColor: "#fff7ed",
                            }}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className="rounded border px-2 py-0.5 font-bold"
                                style={{
                                  backgroundColor: "#ffedd5",
                                  borderColor: "#fdba74",
                                  color: "#9a3412",
                                }}
                              >
                                {nc.timingBadge}
                              </span>
                              <span
                                className="rounded px-2.5 py-0.5 font-bold text-white"
                                style={{ backgroundColor: nc.accentHex }}
                              >
                                長津メモ
                              </span>
                            </div>

                            <div className="my-auto py-2 text-center space-y-2">
                              <div
                                className="text-[11px] font-bold tracking-widest"
                                style={{ color: nc.accentHex }}
                              >
                                海上保安庁・合同対策本部
                              </div>
                              {nc.frontTitleHtml ? (
                                <div
                                  className="card-front-title-20px text-[20px] font-black text-slate-900 leading-snug px-3"
                                  dangerouslySetInnerHTML={{ __html: nc.frontTitleHtml }}
                                />
                              ) : (
                                <div className="card-front-title-20px text-[20px] font-black text-slate-900 leading-snug px-3">
                                  {nc.title}
                                </div>
                              )}
                              <div
                                className="mx-auto w-3/5 border-t-2 pt-1.5 text-xs font-bold"
                                style={{
                                  borderColor: nc.accentHex,
                                  color: nc.accentHex,
                                }}
                              >
                                長津メモ
                              </div>
                            </div>

                            <div
                              className="border-t border-dashed pt-1.5 flex items-center justify-end"
                              style={{ borderColor: "#fdba74" }}
                            >
                              <span
                                className="font-mono text-xs font-bold"
                                style={{ color: nc.accentHex }}
                              >
                                {nc.cardCode} / {String(NAGATSU_PHASE_CARDS.length).padStart(2, "0")}
                              </span>
                            </div>
                          </div>
                        );
                      };

                      const renderNagatsuBack = (
                        nc: (typeof NAGATSU_PHASE_CARDS)[number] | null,
                        slotKey: string
                      ) => {
                        if (!nc) {
                          return (
                            <div
                              key={slotKey}
                              className="card-empty-slot-landscape hidden md:flex print:block items-center justify-center rounded-md border border-dashed border-slate-200 aspect-[133/92] text-xs text-slate-400"
                            >
                              <span className="no-print">（空白枠：両面位置合わせ用）</span>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={slotKey}
                            data-handout-id={nc.id}
                            data-handout-face="back"
                            data-selected={nc.id === activePhaseCardId}
                            className={`card-face-landscape-133x92 rounded-md border-2 bg-white p-4 flex flex-col justify-between aspect-[133/92] shadow-sm ${nc.id === activePhaseCardId ? "ring-2 ring-indigo-500 print:ring-0" : ""}`}
                            style={{ borderColor: nc.accentHex }}
                          >
                            <div>
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span
                                  className="rounded px-2.5 py-0.5 font-bold text-white"
                                  style={{ backgroundColor: nc.accentHex }}
                                >
                                  長津メモ
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="rounded border px-2 py-0.5 font-bold"
                                    style={{
                                      backgroundColor: "#ffedd5",
                                      borderColor: "#fdba74",
                                      color: "#9a3412",
                                    }}
                                  >
                                    {nc.timingBadge}
                                  </span>
                                  <span
                                    className="font-mono text-[11px] font-bold"
                                    style={{ color: nc.accentHex }}
                                  >
                                    {nc.cardCode}/{String(NAGATSU_PHASE_CARDS.length).padStart(2, "0")}
                                  </span>
                                </div>
                              </div>

                              <div
                                className="border-b-2 pb-1 mb-1.5"
                                style={{ borderColor: nc.accentHex }}
                              >
                                <h4 className="text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                                  {nc.title}
                                </h4>
                              </div>

                              <div
                                className="card-body-12px text-[14px] leading-[1.58] text-slate-800 text-left [&_ruby]:whitespace-nowrap [&_rt]:text-[7.5px] [&_rt]:leading-none [&_rt]:tracking-tight [&_rt]:text-slate-600 [&_rt]:font-semibold"
                                dangerouslySetInnerHTML={{ __html: nc.rubyHtml }}
                              />
                            </div>
                          </div>
                        );
                      };

                      return (
                        <div className="space-y-8 print:space-y-0">
                          {sheets.map((quad, sheetIdx) => {
                            const frontOrder = [quad[0], quad[1], quad[2], quad[3]];
                            const backOrder = [quad[1], quad[0], quad[3], quad[2]];
                            const frontPageNum = sheetIdx * 2 + 1;
                            const backPageNum = sheetIdx * 2 + 2;

                            return (
                              <React.Fragment key={`ng-sheet-${sheetIdx}`}>
                                {/* 奇数ページ：表紙のみ 横長4枚 */}
                                <div className="duplex-sheet-block space-y-2 print:space-y-0">
                                  <div className="no-print flex items-center justify-between rounded bg-slate-800 px-3 py-1.5 text-xs font-bold text-white">
                                    <span>
                                      📄 第{sheetIdx + 1}シート 表面（{frontPageNum}ページ目）：【表紙のみ】横長4枚配置（A4横）
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-300">
                                      配置順：左上 ➔ 右上 ➔ 左下 ➔ 右下（表面のみ切り取り線あり）
                                    </span>
                                  </div>
                                  <div className="duplex-a4-page-landscape rounded-lg border border-slate-200 bg-slate-50/40 p-4 relative">
                                    <div className="duplex-cut-guide-land-h-top hidden print:block" />
                                    <div className="duplex-cut-guide-land-h hidden print:block" />
                                    <div className="duplex-cut-guide-land-h-bottom hidden print:block" />
                                    <div className="duplex-cut-guide-land-v-left hidden print:block" />
                                    <div className="duplex-cut-guide-land-v hidden print:block" />
                                    <div className="duplex-cut-guide-land-v-right hidden print:block" />
                                    <div className="duplex-card-grid-landscape grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {frontOrder.map((c, slotIdx) =>
                                        renderNagatsuFront(c, `ng-f-${sheetIdx}-${slotIdx}`)
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* 偶数ページ：内容のみ 横長4枚（A4横・短辺とじ裏面合わせ左右反転） */}
                                <div className="duplex-sheet-block space-y-2 print:space-y-0">
                                  <div className="no-print flex items-center justify-between rounded bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white">
                                    <span>
                                      📄 第{sheetIdx + 1}シート 裏面（{backPageNum}ページ目）：【内容のみ】横長4枚配置（A4横）
                                    </span>
                                    <span className="font-mono text-[11px] text-indigo-200">
                                      ※A4横・両面印刷（短辺とじ）で表紙と一致するよう左右列を反転配置済み
                                    </span>
                                  </div>
                                  <div className="duplex-a4-page-landscape rounded-lg border border-indigo-200 bg-indigo-50/20 p-4 relative">
                                    <div className="duplex-card-grid-landscape grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {backOrder.map((c, slotIdx) =>
                                        renderNagatsuBack(c, `ng-b-${sheetIdx}-${slotIdx}`)
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================
                ② 証拠資料（A4 4分割カード一覧 ＆ 個別カードの直接編集ビュー）
               ================================================================ */}
            {category === "evidences" && (
              evidenceViewMode === "cards_a4" ? (
                <div className="space-y-6">
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― 証拠資料一覧（A4 4分割 両面印刷レイアウト・下部余白の用語解説付き）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        証拠資料一覧（表示中：{filteredEvidences.length}枚 ／ 全{allEvidences.length}枚・表紙ページ／内容ページ分離）
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrintDesignedSheet}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        A4 両面印刷用（表紙／内容ページ）で印刷・PDF保存
                      </button>
                    </div>
                  </div>

                  <div className="no-print rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-950 leading-relaxed">
                    <strong>🖨️ コンビニ・キンコーズ・家庭用プリンタの両面印刷（長辺とじ）完全対応：</strong>
                    奇数ページに<strong>「表紙のみ（4枚）」</strong>、偶数ページに<strong>「内容のみ（4枚・裏表が重なるよう左右反転配置）」</strong>が交互に並びます。そのまま1つのPDFとして<strong>「倍率100％（等倍）・両面印刷（長辺とじ）」</strong>で出力し、表面（奇数ページ）に入った<strong>上下左右＋中央の破線（タテ3本・ヨコ3本）</strong>に沿ってカットすると、四辺すべて均等な3mm余白（98×139mm）で表裏がピタッと一致します（※裏面には切り取り線を入れないため、印刷のわずかなズレでも余計な線が残りません）。
                  </div>

                  {(() => {
                    const sheets: (EvidenceItem | null)[][] = [];
                    for (let i = 0; i < filteredEvidences.length; i += 4) {
                      sheets.push([
                        filteredEvidences[i] ?? null,
                        filteredEvidences[i + 1] ?? null,
                        filteredEvidences[i + 2] ?? null,
                        filteredEvidences[i + 3] ?? null,
                      ]);
                    }

                    const renderEvidenceFront = (ev: EvidenceItem | null, slotKey: string) => {
                      if (!ev) {
                        return (
                          <div
                            key={slotKey}
                            className="card-empty-slot hidden md:flex print:block items-center justify-center rounded-md border border-dashed border-slate-200 min-h-[380px] text-xs text-slate-400"
                          >
                            <span className="no-print">（空白枠：両面位置合わせ用）</span>
                          </div>
                        );
                      }
                      const globalIdx = allEvidences.findIndex((e) => e.id === ev.id) + 1;
                      const evCode = `EV-${String(globalIdx).padStart(2, "0")}`;
                      const ownerChar = (project.characters || []).find((c) => c.id === ev.ownerId);
                      const ownerShort = ownerChar
                        ? (ownerChar.name || "").split("（")[0]
                        : ev.ownerId === "pc-7"
                        ? "長津"
                        : "全体公開";
                      const isSelected = ev.id === activeEvidence?.id;
                      const cardColor = getEvidenceCardColorTheme(ev.ownerId, ev.foundPhase);
                      const formattedFrontTitleHtml = formatEvidenceFrontTitleHtml(
                        ev.title,
                        ev.frontTitleHtml
                      );

                      return (
                        <div
                          key={slotKey}
                          onClick={() => setSelectedEvidenceId(ev.id)}
                          className={`card-face-134mm cursor-pointer rounded-md border-2 p-5 flex flex-col justify-between min-h-[380px] shadow-sm transition ${
                            isSelected ? "ring-2 ring-indigo-500 print:ring-0" : ""
                          }`}
                          style={{
                            borderColor: cardColor.borderHex,
                            backgroundColor: cardColor.frontBgHex,
                          }}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span
                              className="rounded border px-2 py-0.5 font-bold"
                              style={{
                                backgroundColor: cardColor.dayBg,
                                borderColor: cardColor.dayBorder,
                                color: cardColor.dayText,
                              }}
                            >
                              Day {ev.foundPhase} 開示
                            </span>
                            <span
                              className="rounded px-2.5 py-0.5 font-bold text-white"
                              style={{ backgroundColor: cardColor.badgeBg }}
                            >
                              証拠資料（{ownerShort}）
                            </span>
                          </div>

                          <div className="my-auto py-5 text-center space-y-2">
                            <div
                              className="text-[11px] font-bold tracking-widest"
                              style={{ color: cardColor.headerHex }}
                            >
                              海上保安庁・合同対策本部
                            </div>
                            <div
                              className="card-front-title-20px text-[20px] text-xl font-black text-slate-900 leading-snug px-2"
                              dangerouslySetInnerHTML={{ __html: formattedFrontTitleHtml }}
                            />
                            <div
                              className="mx-auto w-4/5 border-t-2 pt-2 text-xs font-bold"
                              style={{
                                borderColor: cardColor.dividerHex,
                                color: cardColor.headerHex,
                              }}
                            >
                              証拠資料（{ownerShort}）
                            </div>
                          </div>

                          <div className="border-t border-dashed border-slate-300 pt-2 flex items-center justify-end">
                            <span
                              className="font-mono text-xs font-bold"
                              style={{ color: cardColor.headerHex }}
                            >
                              {evCode} / {String(allEvidences.length).padStart(2, "0")}
                            </span>
                          </div>
                        </div>
                      );
                    };

                    const renderEvidenceBack = (ev: EvidenceItem | null, slotKey: string) => {
                      if (!ev) {
                        return (
                          <div
                            key={slotKey}
                            className="card-empty-slot hidden md:flex print:block items-center justify-center rounded-md border border-dashed border-slate-200 min-h-[380px] text-xs text-slate-400"
                          >
                            <span className="no-print">（空白枠：両面位置合わせ用）</span>
                          </div>
                        );
                      }
                      const globalIdx = allEvidences.findIndex((e) => e.id === ev.id) + 1;
                      const evCode = `EV-${String(globalIdx).padStart(2, "0")}`;
                      const ownerChar = (project.characters || []).find((c) => c.id === ev.ownerId);
                      const ownerShort = ownerChar
                        ? (ownerChar.name || "").split("（")[0]
                        : ev.ownerId === "pc-7"
                        ? "長津"
                        : "全体公開";
                      const isSelected = ev.id === activeEvidence?.id;
                      const cardColor = getEvidenceCardColorTheme(ev.ownerId, ev.foundPhase);

                      return (
                        <div
                          key={slotKey}
                          onClick={() => setSelectedEvidenceId(ev.id)}
                          className={`card-face-134mm cursor-pointer rounded-md border-2 bg-white p-5 flex flex-col justify-between min-h-[380px] shadow-sm transition ${
                            isSelected ? "ring-2 ring-indigo-500 print:ring-0" : ""
                          }`}
                          style={{ borderColor: cardColor.borderHex }}
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span
                                className="rounded px-2.5 py-0.5 font-bold text-white"
                                style={{ backgroundColor: cardColor.badgeBg }}
                              >
                                証拠資料（{ownerShort}）
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="rounded border px-2 py-0.5 font-bold"
                                  style={{
                                    backgroundColor: cardColor.dayBg,
                                    borderColor: cardColor.dayBorder,
                                    color: cardColor.dayText,
                                  }}
                                >
                                  Day {ev.foundPhase} 開示
                                </span>
                                <span
                                  className="font-mono text-[11px] font-bold"
                                  style={{ color: cardColor.headerHex }}
                                >
                                  {evCode}/{String(allEvidences.length).padStart(2, "0")}
                                </span>
                              </div>
                            </div>

                            <div
                              className="border-b-2 pb-1 mb-1.5"
                              style={{ borderColor: cardColor.borderHex }}
                            >
                              <h3
                                className="text-base font-extrabold"
                                style={{ color: "#0f172a" }}
                              >
                                {ev.title}
                              </h3>
                            </div>

                            <div
                              className={`card-body-12px text-[14px] ${
                                ev.glossaryNote
                                  ? "leading-[1.42]"
                                  : "leading-[1.52]"
                              } text-slate-800 whitespace-pre-wrap text-left`}
                            >
                              {renderColoredCardBody(ev.description)}
                            </div>
                          </div>

                          {ev.glossaryNote && (
                            <div className="mt-1.5">
                              <div
                                className="card-glossary-12px rounded border px-2.5 py-1.5 text-[12px] leading-[1.35] whitespace-pre-wrap"
                                style={{
                                  backgroundColor: "#f0f9ff",
                                  borderColor: "#7dd3fc",
                                }}
                              >
                                {renderColoredGlossaryNote(ev.glossaryNote)}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <div className="space-y-8 print:space-y-0">
                        {sheets.map((quad, sheetIdx) => {
                          const frontOrder = [quad[0], quad[1], quad[2], quad[3]];
                          const backOrder = [quad[1], quad[0], quad[3], quad[2]];
                          const frontPageNum = sheetIdx * 2 + 1;
                          const backPageNum = sheetIdx * 2 + 2;

                          return (
                            <React.Fragment key={`ev-sheet-${sheetIdx}`}>
                              {/* 奇数ページ：表紙のみ 4枚 */}
                              <div className="duplex-sheet-block space-y-2 print:space-y-0">
                                <div className="no-print flex items-center justify-between rounded bg-slate-800 px-3 py-1.5 text-xs font-bold text-white">
                                  <span>
                                    📄 第{sheetIdx + 1}シート 表面（{frontPageNum}ページ目）：【表紙のみ】4枚配置
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-300">
                                    配置順：左上 ➔ 右上 ➔ 左下 ➔ 右下（表面のみ切り取り線あり）
                                  </span>
                                </div>
                                <div className="duplex-a4-page rounded-lg border border-slate-200 bg-slate-50/40 p-4 relative">
                                  <div className="duplex-cut-guide-h-top hidden print:block" />
                                  <div className="duplex-cut-guide-h hidden print:block" />
                                  <div className="duplex-cut-guide-h-bottom hidden print:block" />
                                  <div className="duplex-cut-guide-v-left hidden print:block" />
                                  <div className="duplex-cut-guide-v hidden print:block" />
                                  <div className="duplex-cut-guide-v-right hidden print:block" />
                                  <div className="duplex-card-grid grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {frontOrder.map((evItem, slotIdx) =>
                                      renderEvidenceFront(evItem, `ev-f-${sheetIdx}-${slotIdx}`)
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* 偶数ページ：内容のみ 4枚（長辺とじ裏面合わせ左右反転） */}
                              <div className="duplex-sheet-block space-y-2 print:space-y-0">
                                <div className="no-print flex items-center justify-between rounded bg-indigo-900 px-3 py-1.5 text-xs font-bold text-white">
                                  <span>
                                    📄 第{sheetIdx + 1}シート 裏面（{backPageNum}ページ目）：【内容のみ】4枚配置
                                  </span>
                                  <span className="font-mono text-[11px] text-indigo-200">
                                    ※両面印刷（長辺とじ）で表紙と一致するよう左右列を反転配置済み
                                  </span>
                                </div>
                                <div className="duplex-a4-page rounded-lg border border-indigo-200 bg-indigo-50/20 p-4 relative">
                                  <div className="duplex-card-grid grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {backOrder.map((evItem, slotIdx) =>
                                      renderEvidenceBack(evItem, `ev-b-${sheetIdx}-${slotIdx}`)
                                    )}
                                  </div>
                                </div>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                activeEvidence && (() => {
                  const ownerChar = (project.characters || []).find((c) => c.id === activeEvidence.ownerId);
                  const ownerName =
                    activeEvidence.ownerId === "all" || !activeEvidence.ownerId
                      ? "全体公開 / 現場資料"
                      : ownerChar
                      ? `${ownerChar.name}（${ownerChar.profession || "所持"}）`
                      : activeEvidence.ownerId;
                  const singleColor = getEvidenceCardColorTheme(
                    activeEvidence.ownerId,
                    activeEvidence.foundPhase
                  );

                  return (
                    <div className="space-y-6">
                      {/* 証拠資料一覧と同一形式の上部タイトル ＆ 右上印刷ボタン行 */}
                      <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-xs font-bold tracking-widest text-slate-500 block">
                            {project.title} ― 証拠資料 個別詳細（Day {activeEvidence.foundPhase} 開示）
                          </span>
                          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                            {activeEvidence.title}
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handlePrintDesignedSheet}
                            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            この証拠資料を印刷 / PDF保存
                          </button>
                        </div>
                      </div>

                      {/* 証拠資料 ヘッダー＆メタ情報 */}
                      <div
                        className="rounded-lg border-2 p-4"
                        style={{
                          borderColor: singleColor.borderHex,
                          backgroundColor: singleColor.frontBgHex,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 text-xs">
                          {/* Day & 種別 */}
                          <div className="flex items-center gap-2">
                            <span
                              className="rounded px-2.5 py-1 font-mono font-bold text-white shadow-sm"
                              style={{ backgroundColor: singleColor.badgeBg }}
                            >
                              証拠資料
                            </span>
                            {isDirectEditMode ? (
                              <select
                                value={activeEvidence.foundPhase}
                                onChange={(e) =>
                                  handleUpdateActiveEvidence((ev) => ({
                                    ...ev,
                                    foundPhase: parseInt(e.target.value, 10) || 1,
                                  }))
                                }
                                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                              >
                                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                                  <option key={d} value={d}>
                                    開示: Day {d}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span
                                className="rounded border px-2 py-0.5 font-bold"
                                style={{
                                  backgroundColor: singleColor.dayBg,
                                  borderColor: singleColor.dayBorder,
                                  color: singleColor.dayText,
                                }}
                              >
                                開示フェーズ: Day {activeEvidence.foundPhase}
                              </span>
                            )}
                          </div>

                          {/* 所持者 & カテゴリ */}
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            {isDirectEditMode ? (
                              <>
                                <select
                                  value={activeEvidence.ownerId || "all"}
                                  onChange={(e) =>
                                    handleUpdateActiveEvidence((ev) => ({
                                      ...ev,
                                      ownerId: e.target.value,
                                    }))
                                  }
                                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                                >
                                  <option value="all">🌐 全体公開 / 現場</option>
                                  {(project.characters || []).map((c) => (
                                    <option key={c.id} value={c.id}>
                                      👤 {c.name}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={activeEvidence.category}
                                  onChange={(e) =>
                                    handleUpdateActiveEvidence((ev) => ({
                                      ...ev,
                                      category: e.target.value as EvidenceItem["category"],
                                    }))
                                  }
                                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                                >
                                  <option value="document">📄 文書・記録</option>
                                  <option value="data">📊 観測・データ</option>
                                  <option value="sample">🔬 検体・物証</option>
                                  <option value="testimony">🗣️ 証言・調書</option>
                                  <option value="audio">📻 音声・ログ</option>
                                </select>
                              </>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 rounded px-2.5 py-0.5 font-bold text-white"
                                style={{ backgroundColor: singleColor.badgeBg }}
                              >
                                所持: {ownerName}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 件名 / タイトル */}
                        <div className="mt-3">
                          <span
                            className="block text-[10px] font-bold tracking-wider uppercase"
                            style={{ color: singleColor.headerHex }}
                          >
                            資料件名
                          </span>
                          {isDirectEditMode ? (
                            <input
                              type="text"
                              value={activeEvidence.title}
                              onChange={(e) =>
                                handleUpdateActiveEvidence((ev) => ({
                                  ...ev,
                                  title: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-base font-bold text-slate-900 focus:border-slate-600 focus:outline-none"
                            />
                          ) : (
                            <h1 className="mt-1 text-lg font-extrabold text-slate-900">
                              {activeEvidence.title}
                            </h1>
                          )}
                        </div>
                      </div>

                      {/* 本文エリア（B5カードの適正サイズ） */}
                      <div
                        className="rounded-lg border-2 bg-white p-5 shadow-sm"
                        style={{ borderColor: singleColor.borderHex }}
                      >
                        <div
                          className="mb-2 flex items-center justify-between border-b-2 pb-2"
                          style={{ borderColor: singleColor.dividerHex }}
                        >
                          <span
                            className="text-xs font-bold uppercase tracking-wider"
                            style={{ color: singleColor.headerHex }}
                          >
                            ■ 記録・本文内容
                          </span>
                          {isDirectEditMode && (
                            <span className="text-[10px] text-slate-400">
                              ※直接編集可能
                            </span>
                          )}
                        </div>
                        {isDirectEditMode ? (
                          <textarea
                            rows={10}
                            value={activeEvidence.description}
                            onChange={(e) =>
                              handleUpdateActiveEvidence((ev) => ({
                                ...ev,
                                description: e.target.value,
                              }))
                            }
                            className="w-full rounded border border-dashed border-slate-300 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-900 focus:border-slate-500 focus:bg-white focus:outline-none"
                          />
                        ) : (
                          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                            {renderColoredCardBody(activeEvidence.description)}
                          </div>
                        )}
                      </div>

                      {/* 下部余白：初心者向け用語解説（「〜とは：…」） */}
                      {(activeEvidence.glossaryNote || isDirectEditMode) && (
                        <div
                          className="rounded-lg border p-4 shadow-sm"
                          style={{
                            backgroundColor: "#f0f9ff",
                            borderColor: "#7dd3fc",
                          }}
                        >
                          <div
                            className="mb-1.5 flex items-center justify-between border-b pb-1.5"
                            style={{ borderColor: "#bae6fd" }}
                          >
                            <span
                              className="text-xs font-extrabold"
                              style={{ color: "#0369a1" }}
                            >
                              📖 用語解説（資料下部余白に表示）
                            </span>
                            {isDirectEditMode && (
                              <span className="text-[10px] text-slate-400">
                                ※空欄にすると非表示になります
                              </span>
                            )}
                          </div>
                          {isDirectEditMode ? (
                            <textarea
                              rows={3}
                              placeholder="例：※風圧流（リーウェイ）とは：エンジンが止まった船などが、海面に出ている船体に風を受けることで、風下の方向へと押し流される現象のこと。"
                              value={activeEvidence.glossaryNote || ""}
                              onChange={(e) =>
                                handleUpdateActiveEvidence((ev) => ({
                                  ...ev,
                                  glossaryNote: e.target.value,
                                }))
                              }
                              className="w-full rounded border border-dashed border-slate-300 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-slate-500 focus:outline-none"
                            />
                          ) : (
                            <div className="whitespace-pre-wrap text-xs leading-relaxed">
                              {renderColoredGlossaryNote(activeEvidence.glossaryNote || "")}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              )
            )}

            {/* ================================================================
                ③ 全体提示される地図や写真（ビジュアル提示ボード）のA4印刷最大化ビュー
               ================================================================ */}
            {category === "visuals" && selectedVisualId === "vis-whale-sonar-qr-guide" && (
              <div className="space-y-8">
                {/* 画面上部タイトル ＆ 右上印刷ボタン行 */}
                <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold tracking-widest text-slate-500 block">
                      {project.title} ― プレイヤー提示用シート（A4縦・表裏2ページ）
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                      『マッコウクジラ音響言語解析システム』（表面：QRコード＆PW ／ 裏面：画面サンプル＆操作説明）
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => printWhaleSonarGuideA4("both")}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      この提示資料（A4・表裏2ページ）を印刷 / PDF保存
                    </button>
                  </div>
                </div>

                {/* ------------------------------------------------------------
                    【1ページ目（表面）プレビュー】：メインタイトル・QRコード・パスワード（A4・1ページ収容・省トナー配色）
                   ------------------------------------------------------------ */}
                <div className="mx-auto max-w-[680px] rounded-xl border-2 border-slate-900 bg-white p-5 shadow-xl space-y-4 print:break-inside-avoid">
                  <div className="rounded-lg bg-sky-50 px-5 py-3.5 text-center text-slate-900 border-2 border-sky-600 border-b-4">
                    <div className="text-[10px] font-extrabold tracking-[0.18em] text-sky-700 mb-0.5">
                      MARINE MAMMAL ACOUSTIC ANALYSIS TERMINAL
                    </div>
                    <h1 className="text-xl font-black tracking-wider text-slate-900">
                      『マッコウクジラ音響言語解析システム』
                    </h1>
                  </div>

                  <div className="flex flex-col items-center justify-center py-1">
                    <div className="rounded-xl border-2 border-slate-900 bg-white p-4 shadow-sm flex flex-col items-center">
                      <img
                        src={scenarioAssetUrl("releases/images/sonar_qr.png")}
                        alt="マッコウクジラ音響言語解析システム QRコード"
                        className="h-52 w-52 object-contain"
                      />
                      <div className="mt-2 text-xs font-extrabold text-slate-900 tracking-wide">
                        📱 スマートフォンのカメラで読み取ってください
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-cyan-600 bg-cyan-50/80 p-3.5 text-center space-y-1.5">
                    <div className="text-[11px] font-extrabold tracking-widest text-cyan-900">
                      🔑 アクセスパスワード（半角英数字・ハイフンあり）
                    </div>
                    <div>
                      <span className="inline-block rounded-lg border-2 border-cyan-500 bg-white px-6 py-1.5 font-mono text-3xl font-black tracking-wider text-slate-900 shadow-sm">
                        whale-study
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-slate-700">
                      ※上記のパスワードを入力して「ロック解除」を押すとシステムが起動します
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-300 bg-slate-50 p-3.5 space-y-1.5">
                    <div className="text-xs font-black text-slate-900 border-b border-slate-300 pb-1">
                      【システムへの接続手順と使い方】
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-black text-white">
                        1
                      </span>
                      <span>
                        スマートフォンのカメラで上のQRコードを読み取り、専用画面を開いてください。
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-black text-white">
                        2
                      </span>
                      <span>
                        パスワード欄に <strong className="font-mono text-sm underline">whale-study</strong> と入力してロックを解除してください。
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-black text-white">
                        3
                      </span>
                      <span>
                        詳しい画面の見方と操作方法は、<strong>裏面</strong>をご覧ください。
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-300 pt-1.5 text-[10px] font-bold text-slate-500">
                    <span>マッコウクジラ音響言語解析システム ― プレイヤー提示用シート（表面）</span>
                    <span>1 / 2</span>
                  </div>
                </div>

                {/* ------------------------------------------------------------
                    【2ページ目（裏面）プレビュー】：操作説明3項目 ＆ 画面サンプル4パート（A4・1ページ収容・省トナー配色）
                   ------------------------------------------------------------ */}
                <div className="page-break-before mx-auto max-w-[680px] rounded-xl border-2 border-slate-900 bg-white p-5 shadow-xl space-y-3 print:break-inside-avoid">
                  <div className="rounded-lg bg-sky-50 px-4 py-2.5 text-center text-slate-900 border-2 border-sky-600 border-b-4">
                    <div className="text-[9.5px] font-extrabold tracking-[0.18em] text-sky-700">
                      SYSTEM OPERATION GUIDE &amp; SCREEN SAMPLES
                    </div>
                    <h2 className="text-lg font-black tracking-wider text-slate-900">
                      『マッコウクジラ音響言語解析システム』画面説明
                    </h2>
                  </div>

                  {/* ご指定のプレイヤー向け説明文（3項目） */}
                  <div className="rounded-lg border-2 border-cyan-600 bg-cyan-50/70 p-3 space-y-1">
                    <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <span>💡 システムの操作方法</span>
                    </div>
                    <div className="space-y-1 text-[11px] font-extrabold text-slate-900 leading-snug">
                      <div className="flex items-start gap-1.5">
                        <span className="text-cyan-700 font-black">●</span>
                        <span>
                          クリック音ボタンを押して海中にクリック音を鳴らすと、それに対するクジラの行動が観察できます。
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="text-cyan-700 font-black">●</span>
                        <span>
                          別の内容を流すときは、一度流したクリック音をクリアすることをお勧めします。
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="text-cyan-700 font-black">●</span>
                        <span>
                          言語について想定できたら、日本語を当てはめるボタンを押すことでクリック音を解析していくことができます。
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* スマートフォン画面サンプル枠（4つの主要パーツ・1ページ完全収容） */}
                  <div className="rounded-xl border-2 border-slate-600 bg-slate-50 p-3 text-slate-900 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-300 pb-1.5">
                      <span className="text-[11px] font-extrabold text-sky-800">
                        📱 スマートフォン画面サンプル（主要4パート）
                      </span>
                      <span className="rounded border border-slate-400 bg-white px-2 py-0.5 text-[9.5px] font-bold text-slate-700">
                        実際の操作画面イメージ
                      </span>
                    </div>

                    {/* ① 時間変化・音響波形ログ */}
                    <div className="rounded-lg border border-slate-300 bg-white p-2.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="rounded-full border border-sky-600 bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                          ① 時間変化・音響波形ログ
                        </span>
                        <span className="text-[10px] font-bold text-slate-700">
                          鳴らしたクリック音の波形が時間変化で記録され、再生後も形が残ります
                        </span>
                      </div>
                      <div className="rounded border border-sky-600 bg-white overflow-hidden">
                        <div className="flex items-center justify-between px-2.5 py-1 border-b border-sky-200 bg-sky-50 text-[10px] font-bold text-sky-800">
                          <span>📈 時間変化・音響波形ログ（再生後も形が残ります）</span>
                          <span className="rounded bg-white border border-sky-600 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-800">
                            ▶ もう一度再生
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 600 64"
                          className="w-full h-12 block bg-white"
                        >
                          <line x1="0" y1="16" x2="600" y2="16" stroke="#e2e8f0" strokeWidth="1" />
                          <line x1="0" y1="34" x2="600" y2="34" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="0" y1="52" x2="600" y2="52" stroke="#e2e8f0" strokeWidth="1" />
                          <line x1="300" y1="0" x2="300" y2="64" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
                          <text x="12" y="12" fill="#0369a1" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                            1. 音 #01『ゴゴゴゴ…』(海の下の火山)
                          </text>
                          <text x="312" y="12" fill="#0369a1" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                            2. 音 #03『カ・カ・カカッ！』
                          </text>
                          <path
                            d="M 15 34 Q 25 16, 35 34 T 55 34 T 75 34 T 95 34 T 115 34 T 135 34 T 155 34 T 175 34 T 195 34 T 215 34 T 235 34 T 255 34 L 285 34"
                            fill="none"
                            stroke="#d97706"
                            strokeWidth="2"
                          />
                          <path
                            d="M 315 34 L 335 34 L 340 13 L 345 56 L 350 34 L 385 34 L 390 13 L 395 56 L 400 34 L 435 34 L 440 11 L 445 58 L 450 16 L 455 52 L 460 34 L 580 34"
                            fill="none"
                            stroke="#0284c7"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>
                    </div>

                    {/* ② クジラの行動観測モニター */}
                    <div className="rounded-lg border border-slate-300 bg-white p-2.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="rounded-full border border-sky-600 bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                          ② クジラの行動観測モニター
                        </span>
                        <span className="text-[10px] font-bold text-slate-700">
                          海中にクリック音を流した結果、クジラがどう動いたかが文字で表示されます
                        </span>
                      </div>
                      <div className="rounded-lg border border-slate-400 bg-slate-50 p-2 text-center space-y-0.5">
                        <div className="text-[11px] font-extrabold text-slate-900">
                          【クジラの行動観測モニター】
                        </div>
                        <p className="text-[10px] font-semibold text-slate-700 leading-snug">
                          クリック音ボタンを組み合わせて「海中にクリック音を流す」を押すと、ここにクジラの行動が文字で表示されます。
                        </p>
                      </div>
                    </div>

                    {/* ③ 海中にクリック音を流す（発信）のボタン ＆ クリアボタン */}
                    <div className="rounded-lg border border-slate-300 bg-white p-2.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="rounded-full border border-sky-600 bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                          ③ 発信ボタン ＆ クリア操作
                        </span>
                        <span className="text-[10px] font-bold text-slate-700">
                          選んだ音を海中に流します（別の内容を流す時は「クリア」を押します）
                        </span>
                      </div>
                      <div className="space-y-1.5 rounded-lg border border-slate-300 bg-slate-50 p-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-sky-800">
                            発信するクリック音パターン（2語ごと判定）
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="rounded border border-slate-500 bg-white px-1.5 py-0.5 text-[9.5px] font-extrabold text-slate-800">
                              ⌫ 1つ戻す
                            </span>
                            <span className="rounded border border-amber-600 bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-900">
                              ↺ クリア
                            </span>
                          </div>
                        </div>
                        <div className="rounded border border-slate-300 bg-white p-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-indigo-50 border border-indigo-600 px-2 py-0.5 text-[11px] font-extrabold text-indigo-950">
                            <span className="text-[9.5px] font-mono text-sky-700 mr-1">1.</span>
                            海の下の火山
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">＋</span>
                          <span className="rounded bg-indigo-50 border border-indigo-600 px-2 py-0.5 text-[11px] font-extrabold text-indigo-950">
                            <span className="text-[9.5px] font-mono text-sky-700 mr-1">2.</span>
                            音 #03（カ・カ・カカッ！）
                          </span>
                        </div>
                        <div className="w-full rounded-lg border-2 border-sky-600 bg-sky-100 py-1.5 px-3 text-center text-[11px] font-black text-slate-900 shadow-sm">
                          🔊 海中にクリック音を流す（発信）
                        </div>
                      </div>
                    </div>

                    {/* ④ クリック音ボタンのサンプル（音 #01 と 音 #03） */}
                    <div className="rounded-lg border border-slate-300 bg-white p-2.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="rounded-full border border-sky-600 bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                          ④ クリック音ボタンのサンプル
                        </span>
                        <span className="text-[10px] font-bold text-slate-700">
                          左：最初から意味が判明している音 ／ 右：未解明の音（日本語をあてはめ可能）
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {/* 音 #01：ゴゴゴゴ…（海の下の火山） */}
                        <div className="rounded-lg border-2 border-amber-600 bg-slate-50 p-2 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="rounded bg-white border border-slate-500 px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-sky-800">
                                音 #01
                              </span>
                              <span className="rounded bg-sky-100 border border-sky-600 px-1.5 py-0.5 text-[9.5px] font-extrabold text-sky-800">
                                🔊 試聴
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] font-black text-amber-900">
                              『ゴゴゴゴ…』
                            </div>
                            <div className="mt-0.5">
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 border border-amber-600 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                                🔒 海の下の火山
                              </span>
                            </div>
                          </div>
                          <div className="mt-1.5 pt-1 border-t border-slate-300 text-[9.5px] font-extrabold text-amber-800">
                            ✔ 海野教授記録により確定
                          </div>
                        </div>

                        {/* 音 #03：カ・カ・カカッ！（未解明） */}
                        <div className="rounded-lg border-2 border-slate-400 bg-slate-50 p-2 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="rounded bg-white border border-slate-500 px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-sky-800">
                                音 #03
                              </span>
                              <span className="rounded bg-sky-100 border border-sky-600 px-1.5 py-0.5 text-[9.5px] font-extrabold text-sky-800">
                                🔊 試聴
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] font-black text-amber-900">
                              『カ・カ・カカッ！』
                            </div>
                            <div className="mt-0.5 text-[10px] font-extrabold text-slate-600">
                              【未解明：？？？】
                            </div>
                          </div>
                          <div className="mt-1.5 pt-1 border-t border-slate-300">
                            <div className="w-full rounded bg-indigo-50 border border-indigo-600 py-0.5 px-2 text-center text-[9.5px] font-black text-indigo-950">
                              🏷️ 日本語をあてはめる
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-300 pt-1.5 text-[10px] font-bold text-slate-500">
                    <span>
                      マッコウクジラ音響言語解析システム ― プレイヤー提示用シート（裏面：画面サンプル＆操作案内）
                    </span>
                    <span>2 / 2</span>
                  </div>
                </div>
              </div>
            )}
            {category === "visuals" &&
              selectedVisualId !== "vis-whale-sonar-qr-guide" &&
              activeVisual &&
              (() => {
              const isWithMargin =
                visualMarginOverrides[activeVisual.id] ??
                activeVisual.hasWhiteMargin ??
                (activeVisual.id === "vis-day2-aerial");
              return (
                <div className="space-y-6">
                  {/* 証拠資料と同じ形式の白いシート上部タイトル ＆ 右上印刷ボタン行 */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― 全体提示の地図・写真（{activeVisual.dayNumber === 0 ? "全域" : `Day ${activeVisual.dayNumber}`}）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        {activeVisual.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* 白い余白切り替えボタン（シンプル統一） */}
                      <button
                        type="button"
                        onClick={() => {
                          const nextMargin = !isWithMargin;
                          setVisualMarginOverrides((prev) => ({
                            ...prev,
                            [activeVisual.id]: nextMargin,
                          }));
                          handleUpdateActiveVisual((v) => ({
                            ...v,
                            hasWhiteMargin: nextMargin,
                          }));
                        }}
                        className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 transition"
                      >
                        {isWithMargin ? "🖼️ 現在：白い余白あり" : "🖼️ 現在：全面最大（余白なし）"}
                      </button>

                      {/* 証拠資料と同一位置・同一色の個別A4印刷ボタン */}
                      <button
                        type="button"
                        onClick={handlePrintDesignedSheet}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        この図・写真をA4印刷 / PDF保存
                      </button>

                      {/* 全19枚の地図・写真を一括でPDF保存・印刷するボタン（個人向けハンドアウトの一括印刷と同形式） */}
                      <button
                        type="button"
                        onClick={handlePrintAllVisualBoards}
                        className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-indigo-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        全{visualBoards.length}枚の図・写真を一括A4印刷 / PDF保存
                      </button>
                    </div>
                  </div>

                  {/* A4プレビューキャンバス（デザイン枠や余計な文字を完全排除し、画像のみをA4比率で最大表示） */}
                  <div className="flex justify-center py-2">
                    <div
                      className="relative w-full max-w-[700px] aspect-[210/297] bg-white shadow-2xl rounded-sm overflow-hidden flex items-center justify-center border border-slate-300"
                      style={{ aspectRatio: "210 / 297" }}
                    >
                      {activeVisual.imageUrl ? (
                        visualOrientation === "landscape_rotated" ? (
                          /* 横長画像を90度回転させてA4縦（210mm × 297mm）にプレビュー（余白あり時は88%に縮小） */
                          <div
                            className="absolute flex items-center justify-center overflow-hidden"
                            style={{
                              width: isWithMargin ? "calc(88% * 297 / 210)" : "calc(100% * 297 / 210)",
                              height: isWithMargin ? "calc(88% * 210 / 297)" : "calc(100% * 210 / 297)",
                              transform: "rotate(90deg)",
                              transformOrigin: "center center",
                            }}
                          >
                            <img
                              src={activeVisual.imageUrl}
                              alt={activeVisual.title}
                              className={`max-w-full max-h-full w-full h-full object-contain select-none pointer-events-none ${
                                isWithMargin ? "shadow-md" : ""
                              }`}
                            />
                          </div>
                        ) : (
                          /* 通常向き（回転なし）プレビュー（余白あり時は88%に縮小） */
                          <div
                            className={`w-full h-full flex items-center justify-center ${
                              isWithMargin ? "p-8" : "p-2"
                            }`}
                          >
                            <img
                              src={activeVisual.imageUrl}
                              alt={activeVisual.title}
                              className={`${
                                isWithMargin
                                  ? "max-w-[88%] max-h-[88%] shadow-md"
                                  : "max-w-full max-h-full"
                              } w-full h-full object-contain select-none pointer-events-none`}
                            />
                          </div>
                        )
                      ) : (
                        <div className="text-center p-8 text-slate-400 text-sm">
                          画像が設定されていません
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
            {/* ================================================================
                ④ GM用の進行資料（成功・失敗分岐フローチャート ＆ フェーズ別進行表）
               ================================================================ */}
            {category === "gm_guides" && activeTimelineStep && (
              gmGuideViewMode === "flowchart" ? (
                <div className="space-y-6">
                  {/* 証拠資料と同一形式の上部タイトル ＆ 右上印刷ボタン行（フローチャート用1つ） */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM進行資料（A4・1枚完結 成功・失敗分岐フローチャート）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        Day 1〜Day 7 成功・失敗分岐フローチャート図
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrintDesignedSheet}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        フローチャートを印刷 / PDF保存（A4・1枚）
                      </button>
                    </div>
                  </div>

                  {/* A4・1枚完結の視覚的成功・失敗分岐フローチャート図 */}
                  <GmOnePageFlowchart
                    projectTitle={project.title}
                    selectedDay={selectedGmDay === 0 ? 1 : selectedGmDay}
                    onSelectDay={setSelectedGmDay}
                  />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 証拠資料と同一形式の上部タイトル ＆ 右上印刷ボタン行（進行資料一括印刷用1つ） */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM進行資料（
                        {activeTimelineStep.dayNumber === 0
                          ? "ゲーム開始前"
                          : `Day ${activeTimelineStep.dayNumber}`}{" "}
                        進行台本＆管理シート）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        {activeTimelineStep.dayNumber === 0
                          ? "ゲーム開始前"
                          : `Day ${activeTimelineStep.dayNumber}`}
                        ：{activeTimelineStep.situationTitle}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintAllGmProgressionSheets(activeTimelineStep.dayNumber)}
                        className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-indigo-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        この
                        {activeTimelineStep.dayNumber === 0
                          ? "ゲーム開始前シート"
                          : `Day ${activeTimelineStep.dayNumber}`}{" "}
                        のみを印刷 / PDF保存
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintAllGmProgressionSheets()}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        進行資料を一括印刷 / PDF保存（開始前＋Day 1〜7）
                      </button>
                    </div>
                  </div>

                  {/* ============================================================
                      【GM進行資料】：フェーズ開始条件・長津アナウンス囲み枠・12px文字サイズ対応
                     ============================================================ */}
                  <div className="space-y-4 text-[12px]">
                    {/* GM進行ヘッダー帯（スレートダークで統一） */}
                    <div className="rounded-md p-4 bg-slate-900 text-white shadow">
                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex-1 min-w-[260px]">
                          <span className="block text-[12px] uppercase tracking-wider text-slate-300">
                            {activeTimelineStep.dayNumber === 0
                              ? "ゲーム開始前"
                              : `Day ${activeTimelineStep.dayNumber}`}{" "}
                            状況タイトル
                          </span>
                          <h1 className="mt-0.5 text-lg font-bold leading-tight">
                            {activeTimelineStep.situationTitle}
                          </h1>
                        </div>

                        <div className="flex items-center gap-4 text-[12px] shrink-0">
                          <div>
                            <span className="block text-[12px] uppercase tracking-wider text-slate-300">
                              拠点・観測地点
                            </span>
                            <div className="mt-1 text-sm font-semibold">
                              {activeTimelineStep.locationName}
                            </div>
                          </div>

                          <div className="border-l border-white/25 pl-4">
                            <span className="block text-[12px] uppercase tracking-wider text-slate-300">
                              目標進行時間
                            </span>
                            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                              <Clock className="h-3.5 w-3.5 text-indigo-300" />
                              <strong>{activeGmNote.targetMinutes}</strong>
                              <span>分</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* BGM・音響演出キュー枠 */}
                    <div className="flex items-center gap-3 rounded-md border border-slate-300 bg-slate-50 px-4 py-2.5 text-[12px] text-slate-800">
                      <Volume2 className="h-4 w-4 text-indigo-700 shrink-0" />
                      <span className="font-bold shrink-0">演出・BGMキュー:</span>
                      <span>{activeGmNote.bgmCue}</span>
                    </div>

                    {/* 📢 フェーズ別 進行・アナウンス一覧（開始タイミング・長津囲み枠・GM案内） */}
                    {(() => {
                      const structuredPhases =
                        GM_DAY_STRUCTURED_PHASES[activeTimelineStep.dayNumber] || [];
                      if (structuredPhases.length === 0) {
                        return (
                          <div className="rounded-md border-2 border-slate-800 bg-slate-50/50 p-4">
                            <div className="whitespace-pre-wrap text-[12px] font-semibold leading-relaxed text-slate-900 bg-white p-4 rounded border border-slate-200 select-text">
                              {activeGmNote.readAloudScript}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div className="space-y-4">
                          {structuredPhases.map((ph, pIdx) => (
                            <div
                              key={pIdx}
                              className="rounded-lg border-2 border-slate-800 bg-white p-4 space-y-3 shadow-sm"
                            >
                              {/* フェーズ見出し */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200 pb-2">
                                <div className="flex items-start gap-2">
                                  <span className="rounded bg-slate-900 px-2.5 py-0.5 text-[12px] font-extrabold text-white whitespace-nowrap shrink-0">
                                    {ph.phaseNumber}
                                  </span>
                                  <span className="text-[13px] font-extrabold text-slate-900 leading-snug">
                                    {ph.phaseTitle}
                                  </span>
                                </div>
                              </div>

                              {/* ⏱️ 開始タイミング・発生条件 */}
                              <div className="rounded border border-amber-400 bg-amber-50 px-3 py-2 text-[12px] font-bold text-amber-950">
                                ⏱️ 開始タイミング・発生条件：{ph.startTrigger}
                              </div>

                              {/* 📦 配布・提示資料 */}
                              {ph.handoutBadges && ph.handoutBadges.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[12px] font-extrabold text-slate-700">
                                    📦 配布・提示：
                                  </span>
                                  {ph.handoutBadges.map((badge, bIdx) => (
                                    <span
                                      key={bIdx}
                                      className="rounded border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[12px] font-bold text-slate-900"
                                    >
                                      {badge}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* 📢 GMからの開始描写（各チームの現在地・状況説明） */}
                              {ph.gmOpeningDescription && (
                                <div className="rounded-lg border-2 border-teal-700 bg-teal-50/80 p-3.5 space-y-2 shadow-sm">
                                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 pb-1.5">
                                    <span className="inline-flex items-center gap-1.5 rounded bg-teal-800 px-2.5 py-0.5 text-[12px] font-bold text-white">
                                      📢 【GMからの開始描写（各チームの現在地・状況説明）】
                                    </span>
                                  </div>
                                  <div className="whitespace-pre-wrap text-[12px] font-bold leading-relaxed text-slate-900 bg-white p-3 rounded border border-teal-300 select-text">
                                    {ph.gmOpeningDescription}
                                  </div>
                                </div>
                              )}

                              {/* 📢 GMからの開始案内（分岐あり：Day 4 等） */}
                              {ph.gmOpeningBranches &&
                                ph.gmOpeningBranches.map((ob, obIdx) => {
                                  const isEmerald = ob.tone === "emerald";
                                  return (
                                    <div
                                      key={obIdx}
                                      className={`rounded-lg border-2 ${
                                        isEmerald
                                          ? "border-emerald-700 bg-emerald-50/70"
                                          : "border-amber-600 bg-amber-50/70"
                                      } p-3.5 space-y-2 shadow-sm`}
                                    >
                                      <div className="flex flex-wrap items-center gap-2 border-b border-slate-300/80 pb-1.5">
                                        <span
                                          className={`rounded ${
                                            isEmerald ? "bg-emerald-700" : "bg-amber-700"
                                          } px-2.5 py-0.5 text-[12px] font-bold text-white`}
                                        >
                                          {ob.branchBadge}
                                        </span>
                                        <span className="text-[12px] font-extrabold text-slate-900">
                                          {ob.speakerLabel}
                                        </span>
                                      </div>
                                      <div className="whitespace-pre-wrap text-[12px] font-bold leading-relaxed text-slate-900 bg-white p-3 rounded border border-slate-200 select-text">
                                        {ob.text}
                                      </div>
                                    </div>
                                  );
                                })}

                              {/* 📡 オペレーター（舟越［GM］または長津）のアナウンス（太枠囲み） */}
                              {ph.nagatsuAnnouncements &&
                                ph.nagatsuAnnouncements.map((ng, nIdx) => {
                                  const isFunakoshi = ng.speakerType === "funakoshi";
                                  return (
                                    <div
                                      key={nIdx}
                                      className={`rounded-lg border-2 ${
                                        isFunakoshi
                                          ? "border-sky-700 bg-sky-50/80"
                                          : "border-indigo-700 bg-indigo-50/80"
                                      } p-3.5 space-y-2 shadow-sm`}
                                    >
                                      <div
                                        className={`flex flex-wrap items-center justify-between gap-2 border-b ${
                                          isFunakoshi ? "border-sky-200" : "border-indigo-200"
                                        } pb-1.5`}
                                      >
                                        <span
                                          className={`inline-flex items-center gap-1.5 rounded ${
                                            isFunakoshi ? "bg-sky-800" : "bg-indigo-800"
                                          } px-2.5 py-0.5 text-[12px] font-bold text-white`}
                                        >
                                          {isFunakoshi
                                            ? "🎙️ 【第2オペレーター 舟越（GM）からの案内】"
                                            : "📡 【オペレーター 長津からの案内】"}
                                        </span>
                                        <span
                                          className={`text-[12px] font-bold ${
                                            isFunakoshi ? "text-sky-950" : "text-indigo-950"
                                          }`}
                                        >
                                          ✅ {ng.sourceLabel}
                                        </span>
                                      </div>
                                      <div
                                        className={`whitespace-pre-wrap text-[12px] font-bold leading-relaxed text-slate-900 bg-white p-3 rounded border ${
                                          isFunakoshi ? "border-sky-300" : "border-indigo-300"
                                        } select-text`}
                                      >
                                        {ng.text}
                                      </div>
                                    </div>
                                  );
                                })}

                              {/* 📢 GMからのアナウンス・NPCロールプレイ・条件分岐 */}
                              {ph.gmAnnouncements && ph.gmAnnouncements.length > 0 && (
                                <div className="space-y-2.5">
                                  {ph.gmAnnouncements.map((ga, gIdx) => {
                                    const toneStyle =
                                      ga.tone === "emerald"
                                        ? "border-emerald-600 bg-emerald-50/70"
                                        : ga.tone === "amber"
                                        ? "border-amber-600 bg-amber-50/70"
                                        : ga.tone === "rose"
                                        ? "border-rose-600 bg-rose-50/70"
                                        : "border-slate-500 bg-slate-50";
                                    return (
                                      <div
                                        key={gIdx}
                                        className={`rounded-lg border-2 ${toneStyle} p-3.5 space-y-1.5`}
                                      >
                                        {ga.branchBadge && (
                                          <div className="text-[12px] font-extrabold text-slate-900">
                                            {ga.branchBadge}
                                          </div>
                                        )}
                                        <div className="text-[12px] font-bold text-slate-800">
                                          {ga.speakerLabel}
                                        </div>
                                        <div className="whitespace-pre-wrap text-[12px] leading-relaxed text-slate-900 bg-white p-3 rounded border border-slate-300 select-text">
                                          {ga.text}
                                        </div>
                                        {ga.handoutBadges && ga.handoutBadges.length > 0 && (
                                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                            <span className="text-[12px] font-extrabold text-slate-700">
                                              📦 配布・提示：
                                            </span>
                                            {ga.handoutBadges.map((badge, bIdx) => (
                                              <span
                                                key={bIdx}
                                                className="rounded border border-slate-300 bg-white px-2.5 py-0.5 text-[12px] font-bold text-slate-900"
                                              >
                                                {badge}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                        {ga.subAnnouncements &&
                                          ga.subAnnouncements.map((sub, sIdx) => (
                                            <div
                                              key={sIdx}
                                              className="border-t border-amber-300 pt-2.5 mt-2 space-y-1.5"
                                            >
                                              {sub.subBadge && (
                                                <div className="text-[12px] font-extrabold text-slate-900">
                                                  {sub.subBadge}
                                                </div>
                                              )}
                                              <div className="text-[12px] font-bold text-slate-800">
                                                {sub.speakerLabel}
                                              </div>
                                              <div className="whitespace-pre-wrap text-[12px] leading-relaxed text-slate-900 bg-white p-3 rounded border border-slate-300 select-text">
                                                {sub.text}
                                              </div>
                                              {sub.handoutBadges && sub.handoutBadges.length > 0 && (
                                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                                  <span className="text-[12px] font-extrabold text-slate-700">
                                                    📦 配布・提示：
                                                  </span>
                                                  {sub.handoutBadges.map((badge, bIdx) => (
                                                    <span
                                                      key={bIdx}
                                                      className="rounded border border-slate-300 bg-white px-2.5 py-0.5 text-[12px] font-bold text-slate-900"
                                                    >
                                                      {badge}
                                                    </span>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        {ga.cardActionNote && (
                                          <div className="text-[12px] font-bold text-indigo-950 bg-indigo-100/70 border border-indigo-300 rounded px-3 py-1.5">
                                            {ga.cardActionNote}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* 📋 GM進行ガイド・注意事項 */}
                              {ph.gmGuides && ph.gmGuides.length > 0 && (
                                <div className="rounded border border-slate-300 bg-slate-50 p-3 space-y-1">
                                  {ph.gmGuides.map((guide, gIdx) => (
                                    <div
                                      key={gIdx}
                                      className="text-[12px] leading-relaxed text-slate-800 font-medium"
                                    >
                                      ・{guide}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* ✅ GM進行チェックポイント */}
                    <div className="rounded-md border border-slate-300 p-4 bg-white shadow-sm">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[12px] font-bold text-slate-900">
                          <CheckSquare className="h-4 w-4 text-indigo-600" />
                          {activeTimelineStep.dayNumber === 0
                            ? "ゲーム開始前"
                            : `Day ${activeTimelineStep.dayNumber}`}{" "}
                          GM進行チェックリスト
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {(activeGmNote.gmCheckpoints || []).map((chk, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-[12px] text-slate-800">
                            <span className="mt-1 inline-block h-3.5 w-3.5 rounded border border-slate-500 bg-white shrink-0" />
                            <span>{chk}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* ================================================================
                ⑤ GM事前準備（全体掲示用・Day別目的シート A4横置き全10枚 ＆ 首下げネームタグ中紙シート A4・8面配置）
               ================================================================ */}
            {category === "gm_prep" && (
              gmPrepTool === "goal_boards" ? (
                <div className="space-y-6">
                  {/* 画面上部見出し ＆ 右上印刷ボタン行 */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM事前準備（全体掲示用・Day別目的シート / A4横置き・全10枚）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        全体掲示用・Day別目的シート（A4横置き・超特大文字・全10枚）
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintGmGoalBoards(selectedGoalBoardId)}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-100 transition"
                      >
                        <Printer className="h-3.5 w-3.5 text-indigo-600" />
                        選択中の1枚のみ印刷
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintGmGoalBoards()}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        全10枚をA4横置きで一括印刷 / PDF保存
                      </button>
                    </div>
                  </div>

                  {/* 案内ボックス */}
                  <div className="no-print rounded-lg border border-indigo-200 bg-indigo-50/80 p-4 text-xs text-indigo-950 space-y-1.5 leading-relaxed">
                    <div className="font-bold flex items-center gap-1.5 text-sm text-indigo-900">
                      🎯 全体掲示用・Day別目的シートの活用方法（A4横置き）
                    </div>
                    <div>
                      ・各Dayや途中フェーズの開始時に、<strong>会場のホワイトボードや中央テーブルなど全員から見える位置</strong>に掲示してください。
                    </div>
                    <div>
                      ・制限時間タイマーと合わせて掲示することで、「今この時間内に誰が何を答えればいいのか」が全員に一目で共有され、朝潮（PC1）の手元で指令書が止まる問題が解消されます。
                    </div>
                  </div>

                  {/* 全10枚プレビュー一覧（A4横置き比率カード） */}
                  <div className="space-y-8">
                    {GM_GOAL_BOARDS.map((board) => {
                      const isSelected = selectedGoalBoardId === board.id;
                      const hasTwoLines = Boolean(board.line2);
                      const fontSize1 = getGoalBoardLineFontSizeClass();
                      const fontSize2 = getGoalBoardLineFontSizeClass();

                      return (
                        <div
                          key={board.id}
                          data-goal-board-id={board.id}
                          onClick={() => setSelectedGoalBoardId(board.id)}
                          className="space-y-2 cursor-pointer"
                        >
                          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded bg-slate-800 px-3.5 py-2 text-xs font-bold text-white">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-indigo-500 px-2 py-0.5 text-[11px] font-black text-white">
                                シート #{String(board.sheetNumber).padStart(2, "0")}
                              </span>
                              <span>{board.sidebarTitle}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-[11px] font-normal text-slate-300">
                                ⏱️ {board.timingNote}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePrintGmGoalBoards(board.id);
                                }}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 transition"
                              >
                                この1枚をA4横印刷
                              </button>
                            </div>
                          </div>

                          {/* A4横置き（297:210）プレビュー枠 */}
                          <div
                            className={`aspect-[297/210] w-full rounded-lg border-4 border-slate-900 bg-white p-6 sm:p-8 flex flex-col justify-between shadow-md transition ${
                              isSelected ? "ring-4 ring-indigo-500/70" : ""
                            }`}
                          >
                            {/* 上部ヘッダー帯 */}
                            <div className="flex items-center justify-between border-b-4 border-slate-900 pb-3">
                              <div className="flex items-center gap-3">
                                <span className="rounded-lg bg-slate-900 px-5 py-1.5 text-xl sm:text-2xl font-black tracking-widest text-white">
                                  {board.phaseBadge}
                                </span>
                                <span className="text-xl sm:text-2xl font-black tracking-widest text-slate-900">
                                  全体目的・達成ミッション
                                </span>
                              </div>
                              <span className="font-mono text-xs font-bold text-slate-400">
                                {project.title} / SHEET {String(board.sheetNumber).padStart(2, "0")}
                              </span>
                            </div>

                            {/* 中央・超特大目的テキスト領域 */}
                            <div className="my-auto py-6 flex flex-col items-center justify-center text-center px-2">
                              <div
                                className={`w-full font-black tracking-tight text-slate-950 leading-tight ${fontSize1}`}
                              >
                                {renderGoalBoardLine(board.line1)}
                              </div>

                              {board.line2 && (
                                <>
                                  <div className="my-5 sm:my-7 w-4/5 border-t-4 border-dashed border-slate-300" />
                                  <div
                                    className={`w-full font-black tracking-tight text-slate-950 leading-tight ${fontSize2}`}
                                  >
                                    {renderGoalBoardLine(board.line2)}
                                  </div>
                                </>
                              )}
                            </div>

                            {/* 下部フッター余白バランス用 */}
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 pt-2 border-t border-slate-200">
                              <span>掲示タイミング：{board.timingNote}</span>
                              <span>A4 LANDSCAPE / MISSION BOARD</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : gmPrepTool === "coin_tokens" ? (
                <div className="space-y-6">
                  {/* 画面上部見出し ＆ 右上印刷ボタン行 */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM事前準備（海図用コイントークン印刷シート / 直径2.49cmコイン対応）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        海図用コイントークン印刷シート（コイン直径2.49cm対応・外径2.62cm・全19個＋予備8個）
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrintGmCoinTokens}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        コイントークンをA4印刷 / PDF保存
                      </button>
                    </div>
                  </div>

                  {/* ✂️ 印刷・貼り付けガイド */}
                  <div className="no-print rounded-lg border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 space-y-1.5 leading-relaxed">
                    <div className="font-bold flex items-center gap-1.5 text-sm text-emerald-900">
                      <Scissors className="h-4 w-4" />
                      海図用コイントークンの印刷・工作ガイド（直径2.49cmコイン用）
                    </div>
                    <div>
                      ・<strong>コイン実寸（直径2.49cm ＝ 24.9mm）</strong>に対し、多少大きめに切っても余白が出ないよう<strong>外側破線円を直径2.62cm（26.2mm）</strong>、内側の太色枠を直径2.49cmで設計しています。
                    </div>
                    <div>
                      ・「コイントークンをA4印刷 / PDF保存」から<strong>倍率100%（等倍）</strong>でA4用紙（またはA4シール用紙）に印刷し、丸く切り抜いてコインへ貼り付けてください。
                    </div>
                    <div>
                      ・<strong>Day 1（遭難船1・巡視船1・暗礁2）</strong>、<strong>Day 3（ソノブイ3）</strong>、<strong>Day 2〜7（火山噴火／海底噴火6・火山性微動6）</strong>の計19個に加え、下段に予備8個を収録しています。
                    </div>
                  </div>

                  {/* トークン一覧プレビューシート */}
                  <div className="space-y-5 rounded-lg border border-slate-300 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-900 pb-2.5">
                      <div>
                        <div className="text-base font-black text-slate-900">
                          {project.title} ― 海図用コイントークン印刷シート
                        </div>
                        <div className="text-xs font-bold text-slate-600">
                          ✂ 外側破線円：直径2.62cm（26.2mm） ／ 内側太枠円：コイン実寸 直径2.49cm（24.9mm）
                        </div>
                      </div>
                      <span className="rounded bg-slate-900 px-3 py-1 text-xs font-extrabold text-white">
                        A4 等倍（100%）印刷用
                      </span>
                    </div>

                    <div className="space-y-4">
                      {GM_COIN_TOKEN_SECTIONS.map((sec) => (
                        <div
                          key={sec.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 space-y-3"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dashed border-slate-300 pb-1.5">
                            <span className="text-xs font-black text-slate-900">
                              {sec.sectionTitle}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {sec.usageNote}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 sm:gap-5 pt-1">
                            {sec.tokens.map((tok) => {
                              const svgHtml = getCoinTokenSvgString(tok.kind, tok.rimHex);
                              const isTwoLine = Boolean(tok.mainLine2);
                              return (
                                <div
                                  key={tok.id}
                                  className="flex flex-col items-center"
                                >
                                  {/* 外側切り抜き円（直径2.62cm相当プレビュー） */}
                                  <div
                                    className="rounded-full border-2 border-dashed flex items-center justify-center shadow-sm"
                                    style={{
                                      width: "26.2mm",
                                      height: "26.2mm",
                                      backgroundColor: tok.bgHex,
                                      borderColor: tok.rimHex,
                                    }}
                                  >
                                    {/* 内側コイン実寸リング（直径2.49cm相当） */}
                                    <div
                                      className="rounded-full flex flex-col items-center justify-center text-center overflow-hidden"
                                      style={{
                                        width: "24.9mm",
                                        height: "24.9mm",
                                        borderWidth: "1.7mm",
                                        borderStyle: "solid",
                                        borderColor: tok.rimHex,
                                        padding: "0.8mm",
                                      }}
                                    >
                                      <div
                                        className="leading-none mb-0.5 flex items-center justify-center"
                                        dangerouslySetInnerHTML={{ __html: svgHtml }}
                                      />
                                      {isTwoLine ? (
                                        <div
                                          className="flex flex-col items-center justify-center font-black leading-[1.08] tracking-tight whitespace-nowrap"
                                          style={{
                                            color: tok.textHex,
                                            fontSize: "9.6pt",
                                          }}
                                        >
                                          <span>{tok.mainLine1}</span>
                                          <span
                                            className="my-0.5 rounded"
                                            style={{
                                              width: "14mm",
                                              height: "0.45mm",
                                              backgroundColor: tok.rimHex,
                                              opacity: 0.65,
                                            }}
                                          />
                                          <span>{tok.mainLine2}</span>
                                        </div>
                                      ) : (
                                        <>
                                          <div
                                            className="font-black leading-[1.05] tracking-tight whitespace-nowrap"
                                            style={{
                                              color: tok.textHex,
                                              fontSize: "11.5pt",
                                            }}
                                          >
                                            {tok.mainLine1}
                                          </div>
                                          {tok.bottomBadge && (
                                            <div
                                              className="mt-0.5 rounded font-black text-white leading-tight"
                                              style={{
                                                backgroundColor: tok.rimHex,
                                                fontSize: "6.5pt",
                                                padding: "0.2mm 2mm",
                                              }}
                                            >
                                              {tok.bottomBadge}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </div>
                                  <span className="mt-1 font-mono text-[10px] font-bold text-slate-500">
                                    {tok.topSubLabel}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : gmPrepTool === "whale_cards" ? (
                <div className="space-y-6">
                  {/* 画面上部見出し ＆ 右上印刷ボタン行 */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM事前準備（クリック音28枚 ＋ 日本語29枚 ＋ 狂気の深淵1枚 ＋ Day 7専用8枚 / MTG横長サイズ 88mm×63mm）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        クジラクリック音・日本語 ＆ 狂気の深淵（MTG横長サイズ：横88mm × 縦63mm / A4横・9面配置）
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintWhaleMtgCards(whaleMtgFilter)}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        {whaleMtgFilter === "click_sound"
                          ? "クジラクリック音（28枚）をA4横印刷 / PDF保存"
                          : whaleMtgFilter === "japanese_meaning"
                          ? "あてはめる日本語（29枚）をA4横印刷 / PDF保存"
                          : whaleMtgFilter === "abyss_only"
                          ? "狂気の深淵（1枚）をA4横印刷 / PDF保存"
                          : whaleMtgFilter === "day7_only"
                          ? "Day 7 専用シート（8枚・1頁）をA4横印刷 / PDF保存"
                          : "全66枚（Day 6用［深淵含む］＋Day 7専用別シート）をA4横印刷 / PDF保存"}
                      </button>
                    </div>
                  </div>

                  {/* ✂️ 印刷・使用ガイド */}
                  <div className="no-print rounded-lg border border-indigo-200 bg-indigo-50/80 p-4 text-xs text-indigo-950 space-y-1.5 leading-relaxed">
                    <div className="font-bold flex items-center gap-1.5 text-sm text-indigo-900">
                      <Scissors className="h-4 w-4" />
                      MTG横長サイズ（横88mm × 縦63mm）の印刷・使用方法
                    </div>
                    <div>
                      ・<strong>1枚 横88mm × 縦63mm（横8.8cm × 縦6.3cm）</strong>のMTG横長サイズで、A4横置き用紙1枚に<strong>3列 × 3行 ＝ 9枚</strong>ずつ配置されています。
                    </div>
                    <div>
                      ・<strong>倍率100%（実際のサイズ）</strong>で印刷して破線に沿って切り分けると、市販のMTGレギュラーサイズ用スリーブにそのまま入れてご使用いただけます。
                    </div>
                    <div>
                      ・横長レイアウトにより統一文字サイズを大幅に拡大（印刷時 `19.5pt` 太字）しており、テーブル上で一覧として並べた際の視認性が抜群です。
                    </div>
                  </div>

                  {/* 一覧プレビュー（3列グリッド・横長 88:63 比率） */}
                  <div className="space-y-8">
                    {(whaleMtgFilter === "all" || whaleMtgFilter === "click_sound") && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded bg-sky-900 px-3.5 py-2 text-xs font-bold text-white">
                          <span>🌊 【クジラクリック音】一覧（全{WHALE_CLICK_MTG_CARDS.length}枚 / 音 #01 〜 音 #28）</span>
                          <span className="font-mono text-[11px] text-sky-200">MTG LANDSCAPE SIZE: 88mm × 63mm (A4横・4シート)</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-100/70 p-4 rounded-lg border border-slate-200">
                          {WHALE_CLICK_MTG_CARDS.map((card) => {
                            return (
                              <div
                                key={card.id}
                                className="aspect-[88/63] w-full rounded-md border border-dashed border-slate-400 bg-sky-50 p-2.5 flex shadow-sm"
                              >
                                <div className="w-full h-full rounded-lg border-[3px] border-sky-600 bg-white p-3 flex flex-col justify-between">
                                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                                    <span className="rounded bg-sky-700 px-2 py-0.5 text-[10px] font-black text-white">
                                      クジラクリック音
                                    </span>
                                    <span className="font-mono text-xs font-black text-sky-800">
                                      {card.codeLabel}
                                    </span>
                                  </div>

                                  <div className="my-auto py-1 flex items-center justify-center text-center">
                                    <div className="font-black text-sky-950 leading-snug whitespace-pre-line text-xl sm:text-2xl">
                                      {card.mainText}
                                    </div>
                                  </div>

                                  <div className="border-t border-dashed border-sky-400 pt-1.5 flex items-center justify-center min-h-[22px]">
                                    {card.lockedBadge ? (
                                      <span className="rounded bg-sky-700 px-2 py-0.5 text-[10px] font-black text-white">
                                        🔒 {card.lockedBadge}
                                      </span>
                                    ) : (
                                      <span className="font-mono text-[9px] font-extrabold text-sky-700/75 tracking-wider">
                                        CLICK SOUND
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(whaleMtgFilter === "all" || whaleMtgFilter === "japanese_meaning") && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded bg-amber-900 px-3.5 py-2 text-xs font-bold text-white">
                          <span>🏷️ 【あてはめる日本語】一覧（全{WHALE_JAPANESE_MTG_CARDS.length}枚 / 補足ヒントなし）</span>
                          <span className="font-mono text-[11px] text-amber-200">MTG LANDSCAPE SIZE: 88mm × 63mm (A4横・4シート)</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-100/70 p-4 rounded-lg border border-slate-200">
                          {WHALE_JAPANESE_MTG_CARDS.map((card) => {
                            return (
                              <div
                                key={card.id}
                                className="aspect-[88/63] w-full rounded-md border border-dashed border-slate-400 bg-amber-50 p-2.5 flex shadow-sm"
                              >
                                <div className="w-full h-full rounded-lg border-[3px] border-amber-600 bg-white p-3 flex flex-col justify-between">
                                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                                    <span className="rounded bg-amber-700 px-2 py-0.5 text-[10px] font-black text-white">
                                      あてはめる日本語
                                    </span>
                                    <span className="font-mono text-xs font-black text-amber-800">
                                      {card.codeLabel}
                                    </span>
                                  </div>

                                  <div className="my-auto py-1 flex items-center justify-center text-center">
                                    <div className="font-black text-amber-950 leading-snug whitespace-pre-line text-xl sm:text-2xl">
                                      {card.mainRuby ? (
                                        <ruby>
                                          {card.mainText}
                                          <rt className="text-[11px] font-extrabold tracking-widest text-amber-900">
                                            {card.mainRuby}
                                          </rt>
                                        </ruby>
                                      ) : (
                                        card.mainText
                                      )}
                                    </div>
                                  </div>

                                  <div className="border-t border-dashed border-amber-400 pt-1.5 flex items-center justify-center min-h-[22px]">
                                    {card.lockedBadge ? (
                                      <span className="rounded bg-amber-700 px-2 py-0.5 text-[10px] font-black text-white">
                                        🔒 {card.lockedBadge}
                                      </span>
                                    ) : (
                                      <span className="font-mono text-[9px] font-extrabold text-amber-700/75 tracking-wider">
                                        JAPANESE MEANING
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(whaleMtgFilter === "all" || whaleMtgFilter === "abyss_only") && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded bg-gradient-to-r from-black via-red-950 to-black border border-red-800 px-3.5 py-2 text-xs font-bold text-red-100">
                          <span>👁️ 【Day 6 アナログ用】狂気の深淵（1枚・赤×黒 禁忌デザイン）</span>
                          <span className="font-mono text-[11px] text-red-300">MTG LANDSCAPE SIZE: 88mm × 63mm</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-950/90 p-4 rounded-lg border border-red-950">
                          <div className="aspect-[88/63] w-full rounded-md border border-dashed border-red-700 bg-[#090204] p-2 flex shadow-xl">
                            <div
                              className="relative w-full h-full rounded-lg border-[3px] border-red-600 p-3 flex flex-col justify-between overflow-hidden"
                              style={{
                                background:
                                  "radial-gradient(circle at 50% 48%, #4a060e 0%, #1d0206 54%, #060103 100%)",
                                boxShadow: "inset 0 0 28px rgba(185, 28, 28, 0.55)",
                              }}
                            >
                              <div
                                className="pointer-events-none absolute inset-4 flex items-center justify-center opacity-45"
                                dangerouslySetInnerHTML={{ __html: ABYSS_EYE_WATERMARK_SVG }}
                              />
                              <div className="pointer-events-none absolute top-1.5 left-1.5 h-3 w-3 border-t-2 border-l-2 border-red-500" />
                              <div className="pointer-events-none absolute top-1.5 right-1.5 h-3 w-3 border-t-2 border-r-2 border-red-500" />
                              <div className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b-2 border-l-2 border-red-500" />
                              <div className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b-2 border-r-2 border-red-500" />

                              <div className="relative z-10 flex items-center justify-between border-b border-red-600/60 pb-1">
                                <span className="rounded border border-red-400/70 bg-red-900 px-2 py-0.5 text-[10px] font-black tracking-wider text-red-50">
                                  👁 禁忌アクション
                                </span>
                                <span className="font-mono text-[10px] font-black tracking-wider text-red-300">
                                  {WHALE_ABYSS_MTG_CARD.codeLabel}
                                </span>
                              </div>

                              <div className="relative z-10 my-auto py-1 flex flex-col items-center justify-center text-center gap-1.5">
                                <div
                                  className="font-serif font-black tracking-wider text-rose-50 leading-tight whitespace-nowrap text-xl sm:text-2xl"
                                  style={{
                                    textShadow:
                                      "0 0 10px rgba(220,38,38,0.95), 0 0 20px rgba(127,29,29,0.9), 0 2px 2px #000",
                                  }}
                                >
                                  {WHALE_ABYSS_MTG_CARD.mainText}
                                </div>
                                <div className="text-[10.5px] font-extrabold text-red-200 leading-snug whitespace-pre-line drop-shadow">
                                  {WHALE_ABYSS_MTG_CARD.subText}
                                </div>
                              </div>

                              <div className="relative z-10 border-t border-dashed border-red-600/70 pt-1.5 flex items-center justify-center">
                                <span className="rounded border border-red-500/80 bg-red-950/90 px-2 py-0.5 text-[10px] font-black tracking-wider text-red-100">
                                  ⚠ {WHALE_ABYSS_MTG_CARD.lockedBadge}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {(whaleMtgFilter === "all" || whaleMtgFilter === "day7_only") && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded bg-indigo-900 px-3.5 py-2 text-xs font-bold text-white">
                          <span>🐋 【Day 7 専用】クジラクリック音（4枚）＆ あてはめる日本語（4枚）別シート（全{WHALE_DAY7_ALL_MTG_CARDS.length}枚）</span>
                          <span className="font-mono text-[11px] text-indigo-200">MTG LANDSCAPE SIZE: 88mm × 63mm (A4横・別シート1頁)</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-100/70 p-4 rounded-lg border border-slate-200">
                          {WHALE_DAY7_ALL_MTG_CARDS.map((card) => {
                            const isClick = card.kind === "click_sound";
                            return (
                              <div
                                key={card.id}
                                className={`aspect-[88/63] w-full rounded-md border border-dashed border-slate-400 ${
                                  isClick ? "bg-sky-50" : "bg-amber-50"
                                } p-2.5 flex shadow-sm`}
                              >
                                <div
                                  className={`w-full h-full rounded-lg border-[3px] ${
                                    isClick ? "border-sky-600" : "border-amber-600"
                                  } bg-white p-3 flex flex-col justify-between`}
                                >
                                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                                    <span
                                      className={`rounded ${
                                        isClick ? "bg-sky-700" : "bg-amber-700"
                                      } px-2 py-0.5 text-[10px] font-black text-white`}
                                    >
                                      {isClick ? "クジラのクリック音" : "あてはめる日本語"}
                                    </span>
                                    <span
                                      className={`font-mono text-xs font-black ${
                                        isClick ? "text-sky-800" : "text-amber-800"
                                      }`}
                                    >
                                      {card.codeLabel}
                                    </span>
                                  </div>

                                  <div className="my-auto py-1 flex items-center justify-center text-center">
                                    <div
                                      className={`font-black ${
                                        isClick ? "text-sky-950" : "text-amber-950"
                                      } leading-snug whitespace-pre-line text-xl sm:text-2xl`}
                                    >
                                      {card.mainText}
                                    </div>
                                  </div>

                                  <div
                                    className={`border-t border-dashed ${
                                      isClick ? "border-sky-400" : "border-amber-400"
                                    } pt-1.5 flex items-center justify-center min-h-[22px]`}
                                  >
                                    <span
                                      className={`rounded ${
                                        isClick ? "bg-sky-700" : "bg-amber-700"
                                      } px-2 py-0.5 text-[10px] font-black text-white`}
                                    >
                                      {card.lockedBadge}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : gmPrepTool === "whale_judge_sheet" ? (
                <div className="space-y-6">
                  {/* 画面上部見出し ＆ 右上印刷ボタン行 */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM事前準備（アナログ対応用・クジラ言語判定カンペ / A4縦・全3頁）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        GM用 クジラ言語 アナログ判定早見表（全35パターン ＋ 全28音正解表）
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrintWhaleJudgeSheet}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        判定早見表（A4縦・3頁）を印刷 / PDF保存
                      </button>
                    </div>
                  </div>

                  {/* 基本ルール案内 */}
                  <div className="rounded-lg border-2 border-slate-700 bg-slate-50 p-4 text-xs text-slate-900 space-y-1.5 leading-relaxed">
                    <div className="font-black text-sm text-slate-900">
                      📌 アナログ判定の基本ルール（最大8枚まで・先頭から2枚1組のペアで順番に判定）
                    </div>
                    <div>
                      ・<strong>1枚のみ</strong>：<code>#28 カッ（了解した）</code> のみ成立 → <strong>「クジラから『カッ（了解した）』というクリック音が返ってきた」</strong>。それ以外の1枚単独は「クジラは反応していない（『了解した』以外は2語の組み合わせと正しい順番が必要）」。
                    </div>
                    <div>
                      ・<strong>2枚以上</strong>：<code>[1・2枚目] [3・4枚目] [5・6枚目] [7・8枚目]</code> に区切って判定し、成立したペアの行動を<strong>並んだ順番通りにすべて</strong>伝えます（奇数枚の余り1枚は無視）。基本は「カッ」と返り行動開始（①挨拶・盟約の2組のみ専用コーダ応答）。
                    </div>
                    <div>
                      ・<strong>0組成立時</strong>：どれか1組でも語順が逆 → <strong>「クジラは反応していない（語順が逆のようだ）」</strong> ／ 該当なし → <strong>「クリック音は海へ反響したが、クジラは反応していない」</strong>。
                    </div>
                  </div>

                  {/* 1頁目相当：全35パターン行動一覧 */}
                  <div className="space-y-4">
                    {WHALE_JUDGE_CATEGORY_GROUPS.map((group) => (
                      <div key={group.id} className="rounded-lg border border-slate-300 overflow-hidden shadow-sm">
                        <div
                          className="px-3.5 py-2 text-xs font-black text-white"
                          style={{ backgroundColor: group.accentHex }}
                        >
                          {group.title}
                        </div>
                        <div className="overflow-x-auto bg-white">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                <th className="py-1.5 px-2.5 text-left font-extrabold w-[42%]">並べる順番（1枚目 ＋ 2枚目）</th>
                                <th className="py-1.5 px-2.5 text-left font-extrabold w-[24%]">日本語の意味</th>
                                <th className="py-1.5 px-2.5 text-left font-extrabold w-[34%]">GMが伝えるクジラの行動・返答</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="border-b border-slate-200 odd:bg-white even:bg-slate-50/70">
                                  <td className="py-1.5 px-2.5 whitespace-nowrap font-bold">
                                    <span className="inline-block rounded border border-sky-300 bg-sky-50 px-1.5 py-0.5 text-[11px] font-extrabold text-sky-900">
                                      {row.w1Code} {row.w1Sound}
                                    </span>
                                    <span className="mx-1.5 text-slate-400 font-black">＋</span>
                                    <span className="inline-block rounded border border-sky-300 bg-sky-50 px-1.5 py-0.5 text-[11px] font-extrabold text-sky-900">
                                      {row.w2Code} {row.w2Sound}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-2.5 font-bold text-slate-700">{row.meaningPair}</td>
                                  <td
                                    className={`py-1.5 px-2.5 font-extrabold ${
                                      row.isSpecialEcho ? "text-purple-800 bg-purple-50/60" : "text-slate-900"
                                    }`}
                                  >
                                    {row.outcome}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 2頁目相当：全28音 正解対応表 ＆ アナログ運用メモ */}
                  <div className="space-y-4 pt-2 border-t-2 border-dashed border-slate-300">
                    <div className="rounded-lg border border-slate-300 overflow-hidden shadow-sm">
                      <div className="bg-slate-900 px-3.5 py-2 text-xs font-black text-white">
                        📖 全28音（#01〜#28）正解対応表（狂気の深淵使用時にも即参照可能）
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-white text-xs">
                        {[
                          WHALE_WORD_ORDERED_LIST.slice(0, Math.ceil(WHALE_WORD_ORDERED_LIST.length / 2)),
                          WHALE_WORD_ORDERED_LIST.slice(Math.ceil(WHALE_WORD_ORDERED_LIST.length / 2)),
                        ].map((col, cIdx) => (
                          <table key={cIdx} className="w-full border-collapse">
                            <tbody>
                              {col.map((item) => (
                                <tr key={item.id} className="border-b border-slate-200 odd:bg-white even:bg-slate-50/60">
                                  <td className="py-1.5 px-2 font-mono font-black text-sky-800 w-12 text-center">
                                    {item.code}
                                  </td>
                                  <td className="py-1.5 px-2 font-extrabold text-slate-900">
                                    {item.onomatopoeia}
                                  </td>
                                  <td className="py-1.5 px-2 font-bold text-slate-700">
                                    {item.meaning}
                                    {item.isLockedInitial && (
                                      <span className="ml-1.5 rounded bg-sky-700 px-1.5 py-0.5 text-[10px] font-black text-white">
                                        初期確定
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                      <div className="rounded-lg border border-sky-300 bg-sky-50/60 p-3.5 space-y-1.5">
                        <div className="font-black text-sky-900 border-b border-sky-200 pb-1">
                          💡 アナログ運用時の注意点 ＆ 完成例
                        </div>
                        <div>・<strong>2語成語に使われない音（2枚）</strong>：<code>#14 ゴポ・ポポポ</code>（［大人］自分の場所はここだ）、<code>#23 カッカッ</code>（人間 ※「人間とクジラ＋約束」の返答読解ヒント）。</div>
                        <div>・<strong>ダミー日本語（1枚）</strong>：<code>日本語 #14「南」</code> に対応するクリック音はありません。</div>
                        <div className="pt-1">
                          <strong>✅ 代表的な8語完成例</strong>：<code>[#17＋#08]</code> 人間とクジラ＋約束 ／ <code>[#01＋#15]</code> 海の下の火山＋探せ ／ <code>[#16＋#03]</code> 北＋集まれ ／ <code>[#22＋#26]</code> 大きい・たくさんの餌＋攻撃せよ
                        </div>
                      </div>

                      <div className="rounded-lg border border-red-300 bg-red-50/70 p-3.5 space-y-1.5">
                        <div className="font-black text-red-900 border-b border-red-200 pb-1">
                          👁 「狂気の深淵」使用時のGM処理
                        </div>
                        <div>・宣言があったら、上表の全28音と日本語の対応をすべて開示します。</div>
                        <div>・<strong>5分後（＋5分猶予）</strong>に覗いたPCの<strong>心臓発作・心停止</strong>を宣言し、数分以内に<strong>①坂凪または初瀬の救命処置宣言（東京班は遠隔指示）＋ ②名前を呼び「戻ってこい」「まだ死ぬな」の声かけ宣言</strong>で蘇生します。</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 画面上部見出し ＆ 右上印刷ボタン行（他タブと完全統一） */}
                  <div className="no-print border-b-2 border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold tracking-widest text-slate-500 block">
                        {project.title} ― GM事前準備（首下げネームタグ中紙シート）
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                        首下げネームタグ中紙（全7名 ＋ GM用 / A4・8面一括印刷）
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrintDesignedSheet}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        ネームタグをA4印刷 / PDF保存
                      </button>
                    </div>
                  </div>

                  {/* ✂️ 印刷・切り分けガイド（画面表示のみ） */}
                  <div className="no-print rounded-lg border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 space-y-1.5 leading-relaxed">
                    <div className="font-bold flex items-center gap-1.5 text-sm text-emerald-900">
                      <Scissors className="h-4 w-4" />
                      首下げ名札ホルダー用 中紙の印刷・使用方法
                    </div>
                    <div>
                      ・<strong>A4用紙1枚</strong>にプレイヤー7名分とGM専用キャラクター（舟越）用の計8枠が配置されています。「ネームタグをA4印刷 / PDF保存」からそのまま等倍（100%）で印刷してください。
                    </div>
                    <div>
                      ・印刷後、各名札の**外側の破線（切り取り線）**に沿ってハサミやカッターで切り分け、市販の首下げ名札ケース（名刺サイズ〜イベント用ケース）に入れてご使用ください。
                    </div>
                    <div>
                      ・<strong>中央セーフエリア配置：</strong>名札ホルダーの縁や圧着部で四辺が数ミリ隠れても、名前・ルビ・所属が隠れないようゆったり中央寄りに配置しています。
                    </div>
                  </div>

                  {/* ネームタグ A4印刷シート本体（2列 × 4行 = 8枚） */}
                  <div className="nametag-print-sheet mx-auto bg-white p-3 sm:p-5 print:p-0 rounded border border-slate-200 print:border-0 shadow-sm print:shadow-none">
                    {/* シート最上部の微小ガイド（印刷時のみ・用紙上端） */}
                    <div className="hidden print:flex items-center justify-between text-[8px] text-slate-400 pb-1 border-b border-slate-200 mb-2">
                      <span>【合同対策本部 公式ネームタグ中紙】 A4判・8面（メンバー7名 ＋ GM 舟越）</span>
                      <span>✂ 破線に沿って切り離して市販の首下げ名札ケースへ入れてください</span>
                    </div>

                    <div className="nametag-grid-print grid grid-cols-1 md:grid-cols-2 gap-3.5 print:grid-cols-2 print:gap-[4mm]">
                      {NAMETAG_ITEMS.map((item) => (
                        <div
                          key={item.id}
                          className="nametag-card-print relative rounded-md border border-dashed border-slate-400 bg-white p-3.5 sm:p-4 flex flex-col justify-center items-center min-h-[190px] sm:min-h-[200px] print:min-h-0 shadow-sm print:shadow-none text-center"
                        >
                          {/* 切り取り線の角マーカーガイド */}
                          <div className="absolute -top-1.5 -left-1.5 text-[8px] text-slate-400 font-mono no-print">✂</div>

                          {/* ① 所属・役職（肩書き：所属と役職の間で意味区切り改行し、テーブル越しにも一目でわかるよう大きく太字で配置） */}
                          <div className="w-full px-2">
                            <p className="text-[16px] sm:text-[17px] font-black text-slate-900 tracking-wide leading-snug whitespace-pre-line">
                              {item.profession}
                            </p>
                          </div>

                          {/* 区切りライン（視覚的な安定感の演出） */}
                          <div className="my-2.5 sm:my-3 w-12 border-b-2 border-slate-300 mx-auto" />

                          {/* ② メイン氏名エリア（大きなルビ ＆ どっしりとした堂々たる氏名・完全中央配置） */}
                          <div className="w-full space-y-1">
                            {/* ふりがな（ルビ） */}
                            <div className="text-[13px] sm:text-[14px] font-bold tracking-[0.25em] text-slate-600 pl-[0.25em]">
                              {item.ruby}
                            </div>
                            {/* 氏名 */}
                            <div className="text-3xl sm:text-[34px] font-black tracking-[0.18em] text-slate-950 pl-[0.18em] leading-tight">
                              {item.name}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* シート最下部の微小ガイド（印刷時のみ・用紙下端） */}
                    <div className="hidden print:flex items-center justify-between text-[8px] text-slate-400 pt-1.5 border-t border-slate-200 mt-2">
                      <span>※四辺に十分な余白（セーフゾーン）を設けているため、ホルダーの枠で端が隠れても文字は隠れません</span>
                      <span>1/1 頁（全8枠）</span>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
