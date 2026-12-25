import type {
  Character,
  EvidenceItem,
  NagatsuPhaseCard,
  SpecialCharacterCard,
} from "@/types/schema";
import type { DailyCommanderBriefing } from "./data";
import {
  CHARACTER_COMPACT_RUBIES,
  CHARACTER_NAME_RUBIES,
} from "@/utils/scriptGenerator";
import type { ZipEntry } from "@/utils/zipBuilder";

// 厳密なPostScriptポイント換算 (1mm = 72/25.4 pt)
const MM = 72.0 / 25.4;
const FONT_SANS = "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'YuGothic', sans-serif";
const FONT_SERIF = "'Hiragino Mincho ProN', 'YuMincho', serif";

const KIN_HEAD = new Set(
  "。、．，・：；！？）」』】〕〉》ー〜っゃゅょッャュョ".split("")
);

export interface SvgNametagItem {
  id: string;
  pcCode: string;
  name: string;
  ruby: string;
  profession: string;
  location: string;
  locationBadge: string;
  accentColor: string;
  borderHex: string;
}

export interface SvgGoalBoardItem {
  id: string;
  sheetNumber: number;
  phaseBadge: string;
  sidebarTitle: string;
  timingNote: string;
  line1: string;
  line2?: string;
}

export interface SvgWhaleCardItem {
  id: string;
  kind: "click_sound" | "japanese_meaning" | "abyss";
  codeLabel: string;
  mainText: string;
  subText?: string;
  mainRuby?: string;
  lockedBadge?: string;
}

export interface SvgCoinTokenItem {
  id: string;
  kind: "sonobuoy" | "distressed_ship" | "patrol_ship" | "reef" | "eruption" | "tremor";
  topSubLabel: string;
  mainLine1: string;
  mainLine2?: string;
  bottomBadge?: string;
  rimHex: string;
  bgHex: string;
  textHex: string;
  subTextHex: string;
}

export interface SvgCoinTokenSection {
  id: string;
  sectionTitle: string;
  usageNote: string;
  tokens: SvgCoinTokenItem[];
}

export interface AllMaterialsSvgExportInput {
  projectTitle: string;
  characters: Character[];
  specialCards: SpecialCharacterCard[];
  briefings: DailyCommanderBriefing[];
  nagatsuMemos: NagatsuPhaseCard[];
  evidences: EvidenceItem[];
  goalBoards: SvgGoalBoardItem[];
  nametags: SvgNametagItem[];
  whaleClickCards: SvgWhaleCardItem[];
  whaleJapaneseCards: SvgWhaleCardItem[];
  whaleAbyssCard: SvgWhaleCardItem;
  whaleDay7Cards: SvgWhaleCardItem[];
  coinTokenSections: SvgCoinTokenSection[];
}

// ============================================================
// 共通テキスト・ルビ・折り返しヘルパー
// ============================================================

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|\r\n]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 48);
}

function cleanCharacterName(name: string): string {
  return (name || "").replace(/[（(][^）)]*[）)]/g, "").trim();
}

function stripEmojiForIllustrator(text: string): string {
  // Illustratorで豆腐化しやすい絵文字を除去して整形
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/^\s+/, (m) => (m.includes("　") ? "　" : ""));
}

function charWidthEm(ch: string, isBold = false): number {
  if (ch === " ") return 0.36;
  if (ch === "　") return 1.0;
  const code = ch.charCodeAt(0);
  if (code <= 0x7f) {
    const boldAscii = isBold ? 1.06 : 1.0;
    if ("ilI.,:;|!()[]'`".includes(ch)) return 0.40 * boldAscii;
    if ("mwMW".includes(ch)) return 0.82 * boldAscii;
    if (code >= 0x41 && code <= 0x5a) return 0.68 * boldAscii; // A-Z
    if (code >= 0x30 && code <= 0x39) return 0.60 * boldAscii; // 0-9
    return 0.55 * boldAscii;
  }
  if (code >= 0xff61 && code <= 0xff9f) return 0.55;
  // 日本語全角文字（ヒラギノ角ゴ）は通常・太字ともに等幅 1.00em
  return 1.0;
}

function measureTextPt(
  text: string,
  fontSize: number,
  letterSpacing = 0,
  isBold = false
): number {
  let w = 0;
  for (const ch of text) {
    w += charWidthEm(ch, isBold) * fontSize + letterSpacing;
  }
  return w;
}

type RunStyle = "normal" | "highlight" | "quote";

interface InlineAtom {
  text: string;
  ruby?: string;
  style: RunStyle;
  isBreak?: boolean;
}

interface WrappedLine {
  atoms: InlineAtom[];
  widthPt: number;
  hasRuby: boolean;
}

/**
 * <br>, <ruby>親<rt>かな</rt></ruby>, 【強調】, 『引用』 をパースして折り返し可能なアトム列にする
 */
function parseRichTextToAtoms(raw: string, enableColorHighlight: boolean): InlineAtom[] {
  const normalized = (raw || "")
    .replace(/\r\n/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n");

  const atoms: InlineAtom[] = [];
  let inHighlight = false;
  let inQuote = false;

  const pushPlainChars = (chunk: string) => {
    let i = 0;
    while (i < chunk.length) {
      const ch = chunk[i];
      if (ch === "\n") {
        atoms.push({ text: "", style: "normal", isBreak: true });
        i += 1;
        continue;
      }
      if (enableColorHighlight && ch === "【") {
        inHighlight = true;
      } else if (enableColorHighlight && ch === "『" && !inHighlight) {
        inQuote = true;
      }
      const style: RunStyle = inHighlight
        ? "highlight"
        : inQuote
        ? "quote"
        : "normal";

      // 英数字の単語（SOFAR, AED, 10,000km 等）は途中で改行されない1アトムにまとめる
      if (/[A-Za-z0-9]/.test(ch)) {
        let j = i + 1;
        while (j < chunk.length && /[A-Za-z0-9.,%+-]/.test(chunk[j]) && j - i < 14) {
          j += 1;
        }
        // 末尾のピリオド・カンマは単独句読点として残す
        while (j > i + 1 && /[.,]/.test(chunk[j - 1])) {
          j -= 1;
        }
        atoms.push({ text: chunk.slice(i, j), style });
        i = j;
        continue;
      }

      atoms.push({ text: ch, style });
      if (enableColorHighlight && ch === "】") {
        inHighlight = false;
      } else if (enableColorHighlight && ch === "』") {
        inQuote = false;
      }
      i += 1;
    }
  };

  const rubyRegex = /<ruby>([\s\S]*?)<rt>([\s\S]*?)<\/rt><\/ruby>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = rubyRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      pushPlainChars(normalized.slice(lastIndex, match.index));
    }
    const baseText = match[1].replace(/<[^>]+>/g, "");
    const rtText = match[2].replace(/<[^>]+>/g, "");
    const style: RunStyle = inHighlight
      ? "highlight"
      : inQuote
      ? "quote"
      : "normal";
    // ルビ付き語句は途中で改行されない1アトムとして扱う（ルール9）
    atoms.push({ text: baseText, ruby: rtText, style });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < normalized.length) {
    pushPlainChars(normalized.slice(lastIndex));
  }
  return atoms;
}

function isBoldWeight(weight: string): boolean {
  const n = Number(weight);
  return (!Number.isNaN(n) && n >= 700) || weight === "bold";
}

function wrapAtoms(
  atoms: InlineAtom[],
  maxWidthPt: number,
  fontSize: number,
  letterSpacing = 0,
  defaultBold = false
): WrappedLine[] {
  const lines: WrappedLine[] = [];
  let curAtoms: InlineAtom[] = [];
  let curW = 0;
  let curHasRuby = false;

  const flush = () => {
    lines.push({ atoms: curAtoms, widthPt: curW, hasRuby: curHasRuby });
    curAtoms = [];
    curW = 0;
    curHasRuby = false;
  };

  // ぶら下げ句読点を含めても右枠へ触れないよう、通常行の折り返し上限に0.5文字分の余白を確保
  const wrapLimitPt = Math.max(fontSize * 4, maxWidthPt - fontSize * 0.5);

  for (const atom of atoms) {
    if (atom.isBreak) {
      flush();
      continue;
    }
    const atomBold = defaultBold || atom.style === "highlight" || atom.style === "quote";
    const w = measureTextPt(atom.text, fontSize, letterSpacing, atomBold);
    if (curAtoms.length > 0 && curW + w > wrapLimitPt) {
      // 行頭禁則処理：句読点・閉じ括弧は前行末へ収める（行頭孤立の防止）
      if (
        !atom.ruby &&
        atom.text.length === 1 &&
        KIN_HEAD.has(atom.text) &&
        curW + w <= maxWidthPt + fontSize * 0.65
      ) {
        curAtoms.push(atom);
        curW += w;
        flush();
        continue;
      }
      flush();
    }
    curAtoms.push(atom);
    curW += w;
    if (atom.ruby) curHasRuby = true;
  }
  if (curAtoms.length > 0 || lines.length === 0) {
    flush();
  }
  return lines;
}

function formatJapaneseParagraphsPlain(text: string): string {
  if (!text) return "";
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      if (
        trimmed.startsWith("「") ||
        trimmed.startsWith("『") ||
        trimmed.startsWith("（") ||
        trimmed.startsWith("【") ||
        trimmed.startsWith("・") ||
        trimmed.startsWith("-") ||
        trimmed.startsWith("―") ||
        trimmed.startsWith("①") ||
        trimmed.startsWith("②") ||
        trimmed.startsWith("③") ||
        trimmed.startsWith("※")
      ) {
        return trimmed;
      }
      if (line.startsWith("　")) return line;
      return `　${trimmed}`;
    })
    .join("\n");
}

interface RenderRichBlockOptions {
  x: number;
  yStartBaseline: number;
  maxWidthPt: number;
  fontSize: number;
  lineHeight: number;
  rubyLineExtra?: number;
  defaultFill?: string;
  defaultWeight?: string;
  fontFamily?: string;
  enableColorHighlight?: boolean;
  align?: "left" | "center";
}

interface RenderRichBlockResult {
  svg: string;
  heightPt: number;
  lineCount: number;
}

/**
 * リッチテキスト（ルビ・カラー強調対応）をIllustrator編集可能な <text>/<tspan> へ描画
 */
function renderRichTextBlock(
  rawText: string,
  opts: RenderRichBlockOptions
): RenderRichBlockResult {
  const {
    x,
    yStartBaseline,
    maxWidthPt,
    fontSize,
    lineHeight,
    rubyLineExtra = 3.2,
    defaultFill = "#1e293b",
    defaultWeight = "400",
    fontFamily = FONT_SANS,
    enableColorHighlight = false,
    align = "left",
  } = opts;

  const defaultBold = isBoldWeight(defaultWeight);
  const atoms = parseRichTextToAtoms(rawText, enableColorHighlight);
  const lines = wrapAtoms(atoms, maxWidthPt, fontSize, 0, defaultBold);

  const svgParts: string[] = [];
  const rubyParts: string[] = [];
  const rubyFontSize = Math.max(4.8, fontSize * 0.50);

  let curY = yStartBaseline;

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) {
      curY += lineHeight + (line.hasRuby ? rubyLineExtra : 0);
    } else if (line.hasRuby) {
      curY += rubyLineExtra * 0.5;
    }

    if (line.atoms.length === 0) {
      return;
    }

    const lineStartX = align === "center" ? x - line.widthPt / 2 : x;

    // 同一スタイルの連続アトムを1つのtspanに結合（編集しやすいまとまりにする）
    const runs: { text: string; style: RunStyle }[] = [];
    let cursorX = lineStartX;
    let lastRubyRightX = -Infinity;

    for (const atom of line.atoms) {
      const atomBold = defaultBold || atom.style === "highlight" || atom.style === "quote";
      const atomW = measureTextPt(atom.text, fontSize, 0, atomBold);
      if (atom.ruby) {
        let thisRubyFs = rubyFontSize;
        let rubyW = measureTextPt(atom.ruby, thisRubyFs, 0, false);
        // 親文字より大幅に長いルビが隣接する場合は、わずかに縮小＋最小1.5ptの間隔を確保して重なりを防ぐ
        if (rubyW > atomW * 1.35) {
          thisRubyFs = Math.max(4.4, rubyFontSize * 0.88);
          rubyW = measureTextPt(atom.ruby, thisRubyFs, 0, false);
        }
        let rubyCx = cursorX + atomW / 2;
        if (rubyCx - rubyW / 2 < lastRubyRightX + 1.5) {
          rubyCx = lastRubyRightX + 1.5 + rubyW / 2;
        }
        lastRubyRightX = rubyCx + rubyW / 2;
        const rubyY = curY - fontSize * 0.96;
        rubyParts.push(
          `<text x="${rubyCx.toFixed(2)}" y="${rubyY.toFixed(2)}" text-anchor="middle" font-family="${fontFamily}" font-size="${thisRubyFs.toFixed(2)}" font-weight="600" fill="#475569">${escXml(atom.ruby)}</text>`
        );
      }
      cursorX += atomW;

      const prev = runs[runs.length - 1];
      if (prev && prev.style === atom.style) {
        prev.text += atom.text;
      } else {
        runs.push({ text: atom.text, style: atom.style });
      }
    }

    if (runs.length === 1 && runs[0].style === "normal") {
      svgParts.push(
        `<text x="${lineStartX.toFixed(2)}" y="${curY.toFixed(2)}" font-family="${fontFamily}" font-size="${fontSize.toFixed(2)}" font-weight="${defaultWeight}" fill="${defaultFill}">${escXml(runs[0].text)}</text>`
      );
    } else {
      const tspans = runs
        .map((r) => {
          if (r.style === "highlight") {
            return `<tspan fill="#b91c1c" font-weight="700">${escXml(r.text)}</tspan>`;
          }
          if (r.style === "quote") {
            return `<tspan fill="#1e3a8a" font-weight="700">${escXml(r.text)}</tspan>`;
          }
          return `<tspan fill="${defaultFill}" font-weight="${defaultWeight}">${escXml(r.text)}</tspan>`;
        })
        .join("");
      svgParts.push(
        `<text x="${lineStartX.toFixed(2)}" y="${curY.toFixed(2)}" font-family="${fontFamily}" font-size="${fontSize.toFixed(2)}">${tspans}</text>`
      );
    }
  });

  const totalHeight = curY - yStartBaseline + fontSize * 0.35;
  const combined = [
    ...svgParts,
    ...(rubyParts.length > 0
      ? [`<g id="Ruby_Annotations">`, ...rubyParts.map((r) => `  ${r}`), `</g>`]
      : []),
  ].join("\n      ");

  return {
    svg: combined,
    heightPt: Math.max(fontSize, totalHeight),
    lineCount: lines.length,
  };
}

function measureRichTextHeight(
  rawText: string,
  maxWidthPt: number,
  fontSize: number,
  lineHeight: number,
  rubyLineExtra = 3.2,
  enableColorHighlight = false
): number {
  const atoms = parseRichTextToAtoms(rawText, enableColorHighlight);
  const lines = wrapAtoms(atoms, maxWidthPt, fontSize);
  let h = 0;
  lines.forEach((line, idx) => {
    if (idx === 0) {
      h += line.hasRuby ? rubyLineExtra * 0.5 : 0;
    } else {
      h += lineHeight + (line.hasRuby ? rubyLineExtra : 0);
    }
  });
  return h + fontSize * 0.45;
}

function svgDocOpen(widthMm: number, heightMm: number, title: string, bg = "#ffffff"): string {
  const w = widthMm * MM;
  const h = heightMm * MM;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     width="${widthMm}mm" height="${heightMm}mm"
     viewBox="0 0 ${w.toFixed(3)} ${h.toFixed(3)}"
     version="1.1">
  <title>${escXml(title)}</title>
  <g id="Layer_Background">
    <rect x="0" y="0" width="${w.toFixed(3)}" height="${h.toFixed(3)}" fill="${bg}"/>
  </g>`;
}

// ============================================================
// 1. 個人ハンドアウト（JIS B5: 182mm × 257mm・全3頁）
// ============================================================

function buildHandoutFooterSvg(w: number, h: number, mx: number, my: number, pageLabel: string): string {
  const fy = h - my - 14;
  return `  <g id="Layer_Footer">
    <line x1="${mx.toFixed(2)}" y1="${fy.toFixed(2)}" x2="${(w - mx).toFixed(2)}" y2="${fy.toFixed(2)}" stroke="#cbd5e1" stroke-width="0.75"/>
    <text x="${mx.toFixed(2)}" y="${(fy + 11).toFixed(2)}" font-family="${FONT_SANS}" font-size="7.5" fill="#64748b">合同対策本部 記録 // JIS B5 規格ハンドアウト</text>
    <text x="${(w - mx).toFixed(2)}" y="${(fy + 11).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">${escXml(pageLabel)}</text>
  </g>
</svg>`;
}

function buildHandoutPage1Svg(c: Character, projectTitle: string): string {
  const w = 182 * MM;
  const h = 257 * MM;
  const mx = 9 * MM;
  const my = 8 * MM;
  const cleanName = cleanCharacterName(c.name);
  const ruby = CHARACTER_NAME_RUBIES[c.id] || "";
  const locText = c.location === "headquarters" ? "海上保安庁東京本部" : "小笠原・現地救難隊";
  const cx = w / 2;
  const cardW = 390;
  const cardH = 330;
  const cardX = (w - cardW) / 2;
  const cardY = 195;

  return `${svgDocOpen(182, 257, `${projectTitle} - B5ハンドアウト 1/3 表紙（${cleanName}）`)}
  <g id="Layer_Header">
    <line x1="${mx.toFixed(2)}" y1="${(my + 34).toFixed(2)}" x2="${(w - mx).toFixed(2)}" y2="${(my + 34).toFixed(2)}" stroke="#0f172a" stroke-width="1.8"/>
    <text x="${mx.toFixed(2)}" y="${(my + 10).toFixed(2)}" font-family="${FONT_SANS}" font-size="8" font-weight="700" letter-spacing="1.2" fill="#475569">合同対策本部 公式記録資料</text>
    <text x="${mx.toFixed(2)}" y="${(my + 27).toFixed(2)}" font-family="${FONT_SANS}" font-size="14" font-weight="900" fill="#0f172a">『${escXml(projectTitle)}』</text>
    <rect x="${(w - mx - 146).toFixed(2)}" y="${(my + 8).toFixed(2)}" width="146" height="20" rx="3" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.8"/>
    <text x="${(w - mx - 73).toFixed(2)}" y="${(my + 21).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.5" font-weight="700" fill="#1e293b">拠点：${escXml(locText)}</text>
  </g>
  <g id="Layer_Cover_Frame">
    <rect x="${cardX.toFixed(2)}" y="${cardY.toFixed(2)}" width="${cardW}" height="${cardH}" rx="6" fill="#ffffff" stroke="#0f172a" stroke-width="2.2"/>
    <rect x="${(cardX + 7).toFixed(2)}" y="${(cardY + 7).toFixed(2)}" width="${cardW - 14}" height="${cardH - 14}" rx="3" fill="none" stroke="#94a3b8" stroke-width="0.9"/>
    <rect x="${(cx - 88).toFixed(2)}" y="${(cardY + 44).toFixed(2)}" width="176" height="22" rx="11" fill="#f1f5f9" stroke="#94a3b8" stroke-width="0.9"/>
    <line x1="${(cx - 115).toFixed(2)}" y1="${(cardY + 242).toFixed(2)}" x2="${(cx + 115).toFixed(2)}" y2="${(cardY + 242).toFixed(2)}" stroke="#cbd5e1" stroke-width="1"/>
  </g>
  <g id="Layer_Cover_Texts">
    <text x="${cx.toFixed(2)}" y="${(cardY + 58.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9.5" font-weight="700" fill="#334155">${escXml(locText)}</text>
    <text x="${cx.toFixed(2)}" y="${(cardY + 106).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" fill="#1e293b">${escXml(c.profession)}</text>
    ${ruby ? `<text x="${cx.toFixed(2)}" y="${(cardY + 152).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11.5" font-weight="700" letter-spacing="3.5" fill="#475569">${escXml(ruby)}</text>` : ""}
    <text x="${cx.toFixed(2)}" y="${(cardY + 206).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="40" font-weight="900" letter-spacing="8" fill="#0f172a">${escXml(cleanName)}</text>
    <text x="${cx.toFixed(2)}" y="${(cardY + 272).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9" font-weight="700" letter-spacing="0.8" fill="#475569">合同対策本部 構成員 // 『${escXml(projectTitle)}』</text>
  </g>
${buildHandoutFooterSvg(w, h, mx, my, "B5 1/3 頁（表紙）")}`;
}

function buildHandoutPage2Svg(c: Character, allCharacters: Character[], projectTitle: string): string {
  const w = 182 * MM;
  const h = 257 * MM;
  const mx = 9 * MM;
  const my = 8 * MM;
  const cw = w - 2 * mx;
  const cleanSelf = cleanCharacterName(c.name);
  const gy = my + 42;

  const frames: string[] = [`  <g id="Layer_Member_Frames">`];
  const texts: string[] = [`  <g id="Layer_Member_Texts">`];

  let curY = gy + 26;
  const badgeColW = 64;
  const textX = mx + badgeColW + 12;
  const textW = cw - badgeColW - 20;
  const profileFs = 8.8;
  const profileLh = 12.8;

  for (const m of allCharacters) {
    const isSelf = m.id === c.id;
    const mName = cleanCharacterName(m.name);
    const mRuby = CHARACTER_COMPACT_RUBIES[m.id] || "";
    const mLoc = m.location === "headquarters" ? "東京本部" : "小笠原現地";
    const profileText = (m.handout?.publicProfile || "").replace(/\n/g, " ");
    const profRes = renderRichTextBlock(profileText, {
      x: textX,
      yStartBaseline: curY + 46,
      maxWidthPt: textW,
      fontSize: profileFs,
      lineHeight: profileLh,
      defaultFill: "#1e293b",
    });

    const cardH = Math.max(54, 46 + profRes.heightPt + 8);
    const bg = isSelf ? "#e2e8f0" : "#ffffff";
    const border = isSelf ? "#475569" : "#cbd5e1";
    const bw = isSelf ? "1.5" : "0.9";
    const locBg = mLoc === "東京本部" ? "#1e3a8a" : "#0f766e";

    frames.push(
      `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${cw.toFixed(2)}" height="${cardH.toFixed(2)}" rx="4" fill="${bg}" stroke="${border}" stroke-width="${bw}"/>`
    );
    frames.push(
      `    <line x1="${(mx + badgeColW + 4).toFixed(2)}" y1="${(curY + 7).toFixed(2)}" x2="${(mx + badgeColW + 4).toFixed(2)}" y2="${(curY + cardH - 7).toFixed(2)}" stroke="#cbd5e1" stroke-width="0.7"/>`
    );

    const pillX = mx + 8;
    const pillY = curY + 10;
    const pillW = 50;
    frames.push(
      `    <rect x="${pillX.toFixed(2)}" y="${pillY.toFixed(2)}" width="${pillW}" height="15" rx="2.5" fill="${locBg}"/>`
    );
    texts.push(
      `    <text x="${(pillX + pillW / 2).toFixed(2)}" y="${(pillY + 10.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#ffffff">${escXml(mLoc)}</text>`
    );

    if (isSelf) {
      frames.push(
        `    <rect x="${pillX.toFixed(2)}" y="${(pillY + 19).toFixed(2)}" width="${pillW}" height="14" rx="2.5" fill="#0f172a"/>`
      );
      texts.push(
        `    <text x="${(pillX + pillW / 2).toFixed(2)}" y="${(pillY + 29).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#ffffff">あなた</text>`
      );
    }

    const nameW = mName.length * 12.5;
    const nameCx = textX + nameW / 2;
    if (mRuby) {
      texts.push(
        `    <text x="${nameCx.toFixed(2)}" y="${(curY + 14.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="6.2" font-weight="600" fill="#64748b">${escXml(mRuby)}</text>`
      );
    }
    texts.push(
      `    <text x="${nameCx.toFixed(2)}" y="${(curY + 28.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="12.5" font-weight="900" fill="#0f172a">${escXml(mName)}</text>`
    );

    const profX = textX + Math.max(42, nameW + 12);
    texts.push(
      `    <text x="${profX.toFixed(2)}" y="${(curY + 27.5).toFixed(2)}" font-family="${FONT_SANS}" font-size="9.5" font-weight="700" fill="#334155">${escXml(m.profession)}</text>`
    );

    frames.push(
      `    <line x1="${textX.toFixed(2)}" y1="${(curY + 34).toFixed(2)}" x2="${(w - mx - 10).toFixed(2)}" y2="${(curY + 34).toFixed(2)}" stroke="#cbd5e1" stroke-width="0.6" stroke-dasharray="2,2"/>`
    );

    texts.push(`    ${profRes.svg}`);
    curY += cardH + 7;
  }

  frames.push(`  </g>`);
  texts.push(`  </g>`);

  return `${svgDocOpen(182, 257, `${projectTitle} - B5ハンドアウト 2/3 メンバー紹介（${cleanSelf}）`)}
  <g id="Layer_Header">
    <line x1="${mx.toFixed(2)}" y1="${(my + 34).toFixed(2)}" x2="${(w - mx).toFixed(2)}" y2="${(my + 34).toFixed(2)}" stroke="#0f172a" stroke-width="1.8"/>
    <text x="${mx.toFixed(2)}" y="${(my + 10).toFixed(2)}" font-family="${FONT_SANS}" font-size="8" font-weight="700" letter-spacing="1.2" fill="#475569">合同対策本部 チーム編成</text>
    <text x="${mx.toFixed(2)}" y="${(my + 27).toFixed(2)}" font-family="${FONT_SANS}" font-size="14" font-weight="900" fill="#0f172a">『${escXml(projectTitle)}』</text>
    <rect x="${(w - mx - 210).toFixed(2)}" y="${(my + 8).toFixed(2)}" width="210" height="20" rx="3" fill="#eff6ff" stroke="#93c5fd" stroke-width="0.9"/>
    <text x="${(w - mx - 105).toFixed(2)}" y="${(my + 21).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.2" font-weight="700" fill="#1e40af">【公開情報】対策本部 参加メンバー一覧（全${allCharacters.length}名）</text>
  </g>
  <g id="Layer_GuideBar">
    <rect x="${mx.toFixed(2)}" y="${gy.toFixed(2)}" width="${cw.toFixed(2)}" height="18" rx="3" fill="#f8fafc" stroke="#e2e8f0" stroke-width="0.75"/>
    <text x="${(mx + 7).toFixed(2)}" y="${(gy + 12).toFixed(2)}" font-family="${FONT_SANS}" font-size="7.3" fill="#475569">※自己紹介フェーズや議論の際、各PCの役職や公開プロフィールを手元で確認できる一覧シートです</text>
    <text x="${(w - mx - 7).toFixed(2)}" y="${(gy + 12).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="7.3" font-weight="700" fill="#334155">（※灰色の枠は【あなた】です）</text>
  </g>
${frames.join("\n")}
${texts.join("\n")}
${buildHandoutFooterSvg(w, h, mx, my, "B5 2/3 頁（メンバー紹介）")}`;
}

function buildHandoutPage3Svg(c: Character, projectTitle: string): string {
  const w = 182 * MM;
  const h = 257 * MM;
  const mx = 9 * MM;
  const my = 8 * MM;
  const cw = w - 2 * mx;
  const cleanName = cleanCharacterName(c.name);
  const locText = c.location === "headquarters" ? "海上保安庁東京本部" : "小笠原・現地救難隊";

  const prideText = formatJapaneseParagraphsPlain(c.handout?.internalDrama?.pride || "");
  const lossText = formatJapaneseParagraphsPlain(c.handout?.internalDrama?.loss || "");
  const memoryText = formatJapaneseParagraphsPlain(
    [c.introduction, c.handout?.backgroundTimeline].filter(Boolean).join("\n")
  );
  const introText = formatJapaneseParagraphsPlain(c.handout?.handoutBody || "");

  // 1ページ（B5有効高）に確実に収まる行間を算出（フォントサイズは統一し、長文キャラのみ行間を微調整）
  const maxBottomY = h - my - 22;
  const colGap = 10;
  const colW = (cw - colGap) / 2;

  const presets = [
    { bodyFs: 10.0, bodyLh: 14.6, smallFs: 9.4, smallLh: 13.6, gap: 10 },
    { bodyFs: 9.6, bodyLh: 13.6, smallFs: 9.0, smallLh: 12.8, gap: 8 },
    { bodyFs: 9.2, bodyLh: 12.8, smallFs: 8.8, smallLh: 12.2, gap: 7 },
    { bodyFs: 8.8, bodyLh: 12.2, smallFs: 8.4, smallLh: 11.6, gap: 6 },
  ];

  let chosen = presets[presets.length - 1];
  for (const p of presets) {
    const prideH = measureRichTextHeight(prideText, colW - 18, p.smallFs, p.smallLh);
    const lossH = measureRichTextHeight(lossText, colW - 18, p.smallFs, p.smallLh);
    const dramaH = 26 + Math.max(prideH, lossH) + 12;
    const memH = 28 + measureRichTextHeight(memoryText, cw - 22, p.bodyFs, p.bodyLh) + 14;
    const introH = 28 + measureRichTextHeight(introText, cw - 32, p.bodyFs, p.bodyLh) + 14;
    const endY = my + 56 + 15 + dramaH + p.gap + memH + p.gap + introH;
    if (endY <= maxBottomY) {
      chosen = p;
      break;
    }
  }

  const frames: string[] = [`  <g id="Layer_Content_Frames">`];
  const texts: string[] = [`  <g id="Layer_Content_Texts">`];

  let curY = my + 56;
  texts.push(
    `    <text x="${mx.toFixed(2)}" y="${(curY + 10).toFixed(2)}" font-family="${FONT_SANS}" font-size="9.5" font-weight="900" fill="#0f172a">■ あなたの内面・行動指針</text>`
  );
  curY += 15;

  const prideRes = renderRichTextBlock(prideText, {
    x: mx + 9,
    yStartBaseline: curY + 33,
    maxWidthPt: colW - 18,
    fontSize: chosen.smallFs,
    lineHeight: chosen.smallLh,
  });
  const rx = mx + colW + colGap;
  const lossRes = renderRichTextBlock(lossText, {
    x: rx + 9,
    yStartBaseline: curY + 33,
    maxWidthPt: colW - 18,
    fontSize: chosen.smallFs,
    lineHeight: chosen.smallLh,
  });
  const dramaH = 33 + Math.max(prideRes.heightPt, lossRes.heightPt) + 9;

  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${colW.toFixed(2)}" height="${dramaH.toFixed(2)}" rx="4" fill="#fffbeb" stroke="#fcd34d" stroke-width="1"/>`
  );
  frames.push(
    `    <line x1="${(mx + 9).toFixed(2)}" y1="${(curY + 21).toFixed(2)}" x2="${(mx + colW - 9).toFixed(2)}" y2="${(curY + 21).toFixed(2)}" stroke="#fde68a" stroke-width="0.8"/>`
  );
  texts.push(
    `    <text x="${(mx + 9).toFixed(2)}" y="${(curY + 15).toFixed(2)}" font-family="${FONT_SANS}" font-size="8.6" font-weight="900" fill="#78350f">✦ 誇り・信条・行動指針</text>`
  );
  texts.push(`    ${prideRes.svg}`);

  frames.push(
    `    <rect x="${rx.toFixed(2)}" y="${curY.toFixed(2)}" width="${colW.toFixed(2)}" height="${dramaH.toFixed(2)}" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`
  );
  frames.push(
    `    <line x1="${(rx + 9).toFixed(2)}" y1="${(curY + 21).toFixed(2)}" x2="${(rx + colW - 9).toFixed(2)}" y2="${(curY + 21).toFixed(2)}" stroke="#e2e8f0" stroke-width="0.8"/>`
  );
  texts.push(
    `    <text x="${(rx + 9).toFixed(2)}" y="${(curY + 15).toFixed(2)}" font-family="${FONT_SANS}" font-size="8.6" font-weight="900" fill="#1e293b">✦ 過去の喪失・悔恨</text>`
  );
  texts.push(`    ${lossRes.svg}`);

  curY += dramaH + chosen.gap;

  // ② あなたの記憶
  const memRes = renderRichTextBlock(memoryText, {
    x: mx + 11,
    yStartBaseline: curY + 36,
    maxWidthPt: cw - 22,
    fontSize: chosen.bodyFs,
    lineHeight: chosen.bodyLh,
  });
  const memH = 36 + memRes.heightPt + 10;

  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${cw.toFixed(2)}" height="${memH.toFixed(2)}" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>`
  );
  frames.push(
    `    <line x1="${(mx + 11).toFixed(2)}" y1="${(curY + 22).toFixed(2)}" x2="${(w - mx - 11).toFixed(2)}" y2="${(curY + 22).toFixed(2)}" stroke="#e2e8f0" stroke-width="0.9"/>`
  );
  texts.push(
    `    <text x="${(mx + 11).toFixed(2)}" y="${(curY + 15.5).toFixed(2)}" font-family="${FONT_SANS}" font-size="9" font-weight="900" fill="#0f172a">■ あなたの記憶（当日の状況・背景情報）</text>`
  );
  texts.push(`    ${memRes.svg}`);

  curY += memH + chosen.gap;

  // ③ 自己紹介
  const introRes = renderRichTextBlock(introText, {
    x: mx + 22,
    yStartBaseline: curY + 37,
    maxWidthPt: cw - 32,
    fontSize: chosen.bodyFs,
    lineHeight: chosen.bodyLh,
    defaultFill: "#0f172a",
    defaultWeight: "500",
  });
  const introH = 37 + introRes.heightPt + 10;

  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${cw.toFixed(2)}" height="${introH.toFixed(2)}" rx="4" fill="#eef2ff" stroke="#c7d2fe" stroke-width="1"/>`
  );
  frames.push(
    `    <line x1="${(mx + 11).toFixed(2)}" y1="${(curY + 22).toFixed(2)}" x2="${(w - mx - 11).toFixed(2)}" y2="${(curY + 22).toFixed(2)}" stroke="#c7d2fe" stroke-width="0.9"/>`
  );
  frames.push(
    `    <rect x="${(mx + 12).toFixed(2)}" y="${(curY + 28).toFixed(2)}" width="3" height="${(introRes.heightPt + 6).toFixed(2)}" rx="1.5" fill="#6366f1"/>`
  );
  texts.push(
    `    <text x="${(mx + 11).toFixed(2)}" y="${(curY + 15.5).toFixed(2)}" font-family="${FONT_SANS}" font-size="9" font-weight="900" fill="#1e1b4b">◆ 自己紹介（開始時ロールプレイ台詞）</text>`
  );
  texts.push(
    `    <text x="${(w - mx - 11).toFixed(2)}" y="${(curY + 15).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="7.2" font-weight="700" fill="#4f46e5">※ゲーム開始の自己紹介フェーズでそのまま音読してください</text>`
  );
  texts.push(`    ${introRes.svg}`);

  frames.push(`  </g>`);
  texts.push(`  </g>`);

  return `${svgDocOpen(182, 257, `${projectTitle} - B5ハンドアウト 3/3 個人記録（${cleanName}）`)}
  <g id="Layer_Header">
    <text x="${mx.toFixed(2)}" y="${(my + 9).toFixed(2)}" font-family="${FONT_SANS}" font-size="8" font-weight="700" letter-spacing="1.2" fill="#475569">合同対策本部</text>
    <text x="${mx.toFixed(2)}" y="${(my + 26.5).toFixed(2)}" font-family="${FONT_SANS}" font-size="14.5" font-weight="900" fill="#0f172a">個人記録　${escXml(cleanName)}</text>
    <rect x="${(w - mx - 146).toFixed(2)}" y="${(my + 10).toFixed(2)}" width="146" height="19" rx="3" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.8"/>
    <text x="${(w - mx - 73).toFixed(2)}" y="${(my + 22.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.2" font-weight="700" fill="#1e293b">拠点：${escXml(locText)}</text>
    <rect x="${mx.toFixed(2)}" y="${(my + 33).toFixed(2)}" width="${cw.toFixed(2)}" height="17" rx="3" fill="#fef2f2" stroke="#fca5a5" stroke-width="0.9"/>
    <text x="${(w / 2).toFixed(2)}" y="${(my + 44.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.5" font-weight="900" fill="#b91c1c">【非公開情報】他のプレイヤーには見せないでください</text>
  </g>
${frames.join("\n")}
${texts.join("\n")}
${buildHandoutFooterSvg(w, h, mx, my, "B5 3/3 頁（個人秘匿シート）")}`;
}

// ============================================================
// 2. 汎用カード（92mm × 133mm）：個別資料・長津メモ・証拠資料の表裏
// ============================================================

interface CardVisualTheme {
  borderHex: string;
  frontBgHex: string;
  backBgHex: string;
  badgeBgHex: string;
  dayBgHex: string;
  dayBorderHex: string;
  dayTextHex: string;
  headerTextHex: string;
  dividerHex: string;
  titleTextHex: string;
}

function buildStandardCardFrontSvg(params: {
  title: string;
  frontTitleHtml?: string;
  timingBadge: string;
  categoryBadge: string;
  codeText: string;
  theme: CardVisualTheme;
  orientation?: "portrait" | "landscape";
}): string {
  const isLandscape = params.orientation === "landscape";
  const wMm = isLandscape ? 133 : 92;
  const hMm = isLandscape ? 92 : 133;
  const w = wMm * MM;
  const h = hMm * MM;
  const pad = 12;
  const cx = w / 2;
  const { theme } = params;

  const timingW = Math.max(54, measureTextPt(params.timingBadge, 8.2) + 14);
  const catW = Math.max(66, measureTextPt(params.categoryBadge, 8.2) + 14);

  const rawTitle = params.frontTitleHtml || params.title;
  const titleFontSize = 14.5;
  const titleLh = 20.5;
  const titleRes = renderRichTextBlock(rawTitle, {
    x: cx,
    yStartBaseline: 0, // 後で上下中央位置を計算して再描画
    maxWidthPt: w - pad * 2 - 14,
    fontSize: titleFontSize,
    lineHeight: titleLh,
    rubyLineExtra: 4.5,
    defaultFill: "#0f172a",
    defaultWeight: "900",
    align: "center",
  });

  const blockH = 18 + titleRes.heightPt + 24;
  const blockTopY = (h - blockH) / 2;
  const titlePlaced = renderRichTextBlock(rawTitle, {
    x: cx,
    yStartBaseline: blockTopY + 26,
    maxWidthPt: w - pad * 2 - 14,
    fontSize: titleFontSize,
    lineHeight: titleLh,
    rubyLineExtra: 4.5,
    defaultFill: "#0f172a",
    defaultWeight: "900",
    align: "center",
  });
  const dividerY = blockTopY + 26 + titlePlaced.heightPt + 10;

  return `${svgDocOpen(wMm, hMm, `${params.codeText} ${params.title}（表面）`, theme.frontBgHex)}
  <g id="Layer_Card_Frame">
    <rect x="2" y="2" width="${(w - 4).toFixed(2)}" height="${(h - 4).toFixed(2)}" rx="5" fill="${theme.frontBgHex}" stroke="${theme.borderHex}" stroke-width="2"/>
    <rect x="${pad}" y="${pad}" width="${timingW.toFixed(2)}" height="17" rx="3" fill="${theme.dayBgHex}" stroke="${theme.dayBorderHex}" stroke-width="0.9"/>
    <rect x="${(w - pad - catW).toFixed(2)}" y="${pad}" width="${catW.toFixed(2)}" height="17" rx="3" fill="${theme.badgeBgHex}"/>
    <line x1="${(w * (isLandscape ? 0.2 : 0.12)).toFixed(2)}" y1="${dividerY.toFixed(2)}" x2="${(w * (isLandscape ? 0.8 : 0.88)).toFixed(2)}" y2="${dividerY.toFixed(2)}" stroke="${theme.dividerHex}" stroke-width="1.5"/>
    <line x1="${pad}" y1="${(h - 28).toFixed(2)}" x2="${(w - pad).toFixed(2)}" y2="${(h - 28).toFixed(2)}" stroke="${theme.dayBorderHex}" stroke-width="0.8" stroke-dasharray="3,2"/>
  </g>
  <g id="Layer_Card_Texts">
    <text x="${(pad + timingW / 2).toFixed(2)}" y="${(pad + 11.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.2" font-weight="700" fill="${theme.dayTextHex}">${escXml(params.timingBadge)}</text>
    <text x="${(w - pad - catW / 2).toFixed(2)}" y="${(pad + 11.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.2" font-weight="700" fill="#ffffff">${escXml(params.categoryBadge)}</text>
    <text x="${cx.toFixed(2)}" y="${(blockTopY + 4).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8" font-weight="700" letter-spacing="1.2" fill="${theme.headerTextHex}">海上保安庁・合同対策本部</text>
    ${titlePlaced.svg}
    <text x="${cx.toFixed(2)}" y="${(dividerY + 16).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="${theme.headerTextHex}">${escXml(params.categoryBadge)}</text>
    <text x="${(w - pad).toFixed(2)}" y="${(h - 13).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="8.5" font-weight="700" fill="${theme.headerTextHex}">${escXml(params.codeText)}</text>
  </g>
</svg>`;
}

function buildStandardCardBackSvg(params: {
  title: string;
  bodyText: string;
  glossaryNote?: string;
  timingBadge: string;
  categoryBadge: string;
  codeText: string;
  theme: CardVisualTheme;
  enableColorHighlight?: boolean;
  orientation?: "portrait" | "landscape";
}): string {
  const isLandscape = params.orientation === "landscape";
  const wMm = isLandscape ? 133 : 92;
  const hMm = isLandscape ? 92 : 133;
  const w = wMm * MM;
  const h = hMm * MM;
  const pad = 11;
  const innerW = w - pad * 2;
  const { theme } = params;

  const catW = Math.max(60, measureTextPt(params.categoryBadge, 7.6, 0, true) + 12);
  const timingW = Math.max(46, measureTextPt(params.timingBadge, 7.4, 0, true) + 12);
  const codeW = measureTextPt(params.codeText, 7.2, 0, true) + 6;

  // タイトル（1〜2行対応）
  const titleRes = renderRichTextBlock(params.title, {
    x: pad,
    yStartBaseline: pad + 31,
    maxWidthPt: innerW,
    fontSize: 10.5,
    lineHeight: 13.5,
    defaultFill: theme.titleTextHex,
    defaultWeight: "900",
  });
  const titleLineY = pad + 31 + titleRes.heightPt + 3;

  // 用語解説ボックス高さの事前計算
  const hasGlossary = Boolean(params.glossaryNote && params.glossaryNote.trim());
  const glossaryFs = 7.4;
  const glossaryLh = 10.2;
  let glossaryH = 0;
  let glossarySvg = "";
  let glossaryBoxSvg = "";
  if (hasGlossary) {
    const gText = params.glossaryNote!.trim();
    const gMeasure = measureRichTextHeight(gText, innerW - 12, glossaryFs, glossaryLh);
    glossaryH = gMeasure + 12;
    const gTop = h - pad - glossaryH;
    const gRes = renderRichTextBlock(gText, {
      x: pad + 6,
      yStartBaseline: gTop + 11,
      maxWidthPt: innerW - 12,
      fontSize: glossaryFs,
      lineHeight: glossaryLh,
      defaultFill: "#0c4a6e",
    });
    glossaryBoxSvg = `    <rect x="${pad}" y="${gTop.toFixed(2)}" width="${innerW.toFixed(2)}" height="${glossaryH.toFixed(2)}" rx="3" fill="#f0f9ff" stroke="#7dd3fc" stroke-width="0.8"/>`;
    glossarySvg = `    ${gRes.svg}`;
  }

  // 本文エリアに収まるようサイズ・行間を選択（標準10.0pt＝印刷13.3〜14px相当、極端な長文のみ段階フィット）
  const bodyTop = titleLineY + 13;
  const availH = h - pad - (hasGlossary ? glossaryH + 6 : 2) - bodyTop;

  const bodyPresets = [
    { fs: 9.6, lh: 14.0, rubyEx: 3.0 },
    { fs: 9.2, lh: 13.0, rubyEx: 2.8 },
    { fs: 8.8, lh: 12.2, rubyEx: 2.5 },
    { fs: 8.4, lh: 11.4, rubyEx: 2.2 },
    { fs: 8.0, lh: 10.8, rubyEx: 2.0 },
    { fs: 7.6, lh: 10.2, rubyEx: 1.8 },
    { fs: 7.2, lh: 9.6, rubyEx: 1.6 },
  ];
  let chosen = bodyPresets[bodyPresets.length - 1];
  for (const p of bodyPresets) {
    const needed = measureRichTextHeight(
      params.bodyText,
      innerW,
      p.fs,
      p.lh,
      p.rubyEx,
      params.enableColorHighlight
    );
    if (needed <= availH) {
      chosen = p;
      break;
    }
  }

  const bodyRes = renderRichTextBlock(params.bodyText, {
    x: pad,
    yStartBaseline: bodyTop,
    maxWidthPt: innerW,
    fontSize: chosen.fs,
    lineHeight: chosen.lh,
    rubyLineExtra: chosen.rubyEx,
    defaultFill: "#1e293b",
    enableColorHighlight: params.enableColorHighlight,
  });

  const timingX = w - pad - codeW - 5 - timingW;

  return `${svgDocOpen(wMm, hMm, `${params.codeText} ${params.title}（裏面）`, theme.backBgHex)}
  <g id="Layer_Card_Frame">
    <rect x="2" y="2" width="${(w - 4).toFixed(2)}" height="${(h - 4).toFixed(2)}" rx="5" fill="${theme.backBgHex}" stroke="${theme.borderHex}" stroke-width="2"/>
    <rect x="${pad}" y="${pad}" width="${catW.toFixed(2)}" height="15" rx="2.5" fill="${theme.badgeBgHex}"/>
    <rect x="${timingX.toFixed(2)}" y="${pad}" width="${timingW.toFixed(2)}" height="15" rx="2.5" fill="${theme.dayBgHex}" stroke="${theme.dayBorderHex}" stroke-width="0.8"/>
    <line x1="${pad}" y1="${titleLineY.toFixed(2)}" x2="${(w - pad).toFixed(2)}" y2="${titleLineY.toFixed(2)}" stroke="${theme.borderHex}" stroke-width="1.5"/>
${glossaryBoxSvg}
  </g>
  <g id="Layer_Card_Texts">
    <text x="${(pad + catW / 2).toFixed(2)}" y="${(pad + 10.3).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="7.6" font-weight="700" fill="#ffffff">${escXml(params.categoryBadge)}</text>
    <text x="${(timingX + timingW / 2).toFixed(2)}" y="${(pad + 10.2).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="7.4" font-weight="700" fill="${theme.dayTextHex}">${escXml(params.timingBadge)}</text>
    <text x="${(w - pad).toFixed(2)}" y="${(pad + 10.2).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="7.2" font-weight="700" fill="${theme.headerTextHex}">${escXml(params.codeText)}</text>
    ${titleRes.svg}
    ${bodyRes.svg}
${glossarySvg}
  </g>
</svg>`;
}

function getSpecialCardTheme(card: SpecialCharacterCard): CardVisualTheme {
  const isDay7 = card.revealDayNumber === 7;
  if (isDay7) {
    if (card.accentHex === "#7e22ce") {
      return {
        borderHex: "#7e22ce",
        frontBgHex: "#faf5ff",
        backBgHex: "#fdfaff",
        badgeBgHex: "#7e22ce",
        dayBgHex: "#f3e8ff",
        dayBorderHex: "#c084fc",
        dayTextHex: "#581c87",
        headerTextHex: "#7e22ce",
        dividerHex: "#7e22ce",
        titleTextHex: "#581c87",
      };
    }
    if (card.accentHex === "#dc2626") {
      return {
        borderHex: "#dc2626",
        frontBgHex: "#fef2f2",
        backBgHex: "#fffafa",
        badgeBgHex: "#dc2626",
        dayBgHex: "#fee2e2",
        dayBorderHex: "#f87171",
        dayTextHex: "#991b1b",
        headerTextHex: "#dc2626",
        dividerHex: "#dc2626",
        titleTextHex: "#991b1b",
      };
    }
    return {
      borderHex: "#1d4ed8",
      frontBgHex: "#eff6ff",
      backBgHex: "#f8fbff",
      badgeBgHex: "#1d4ed8",
      dayBgHex: "#dbeafe",
      dayBorderHex: "#60a5fa",
      dayTextHex: "#1e3a8a",
      headerTextHex: "#1d4ed8",
      dividerHex: "#1d4ed8",
      titleTextHex: "#1e3a8a",
    };
  }
  return {
    borderHex: card.accentHex,
    frontBgHex: "#f8fafc",
    backBgHex: "#ffffff",
    badgeBgHex: card.accentHex,
    dayBgHex: "#eff6ff",
    dayBorderHex: "#93c5fd",
    dayTextHex: "#1e40af",
    headerTextHex: card.accentHex,
    dividerHex: card.accentHex,
    titleTextHex: "#0f172a",
  };
}

function getNagatsuOrangeTheme(): CardVisualTheme {
  return {
    borderHex: "#ea580c",
    frontBgHex: "#fff7ed",
    backBgHex: "#ffffff",
    badgeBgHex: "#ea580c",
    dayBgHex: "#ffedd5",
    dayBorderHex: "#fdba74",
    dayTextHex: "#9a3412",
    headerTextHex: "#ea580c",
    dividerHex: "#ea580c",
    titleTextHex: "#0f172a",
  };
}

function getEvidenceTheme(ownerId: string): CardVisualTheme {
  const isTokyo =
    ownerId === "pc-1" ||
    ownerId === "pc-2" ||
    ownerId === "pc-7" ||
    ownerId === "char-asashio" ||
    ownerId === "char-kaihama" ||
    ownerId === "char-nagatsu";
  if (isTokyo) {
    return {
      borderHex: "#065f46",
      frontBgHex: "#f0fdf4",
      backBgHex: "#ffffff",
      badgeBgHex: "#047857",
      dayBgHex: "#ecfdf5",
      dayBorderHex: "#6ee7b7",
      dayTextHex: "#065f46",
      headerTextHex: "#047857",
      dividerHex: "#34d399",
      titleTextHex: "#0f172a",
    };
  }
  return {
    borderHex: "#1e40af",
    frontBgHex: "#eff6ff",
    backBgHex: "#ffffff",
    badgeBgHex: "#1d4ed8",
    dayBgHex: "#eff6ff",
    dayBorderHex: "#93c5fd",
    dayTextHex: "#1e40af",
    headerTextHex: "#1d4ed8",
    dividerHex: "#60a5fa",
    titleTextHex: "#0f172a",
  };
}

// ============================================================
// 3. Day別指令書（A4縦: 210mm × 297mm）
// ============================================================

function buildDailyBriefingSvg(b: DailyCommanderBriefing, projectTitle: string): string {
  const w = 210 * MM; // 595.276 pt
  const h = 297 * MM; // 841.890 pt
  const mx = 12 * MM;
  const my = 12 * MM;
  const cw = w - 2 * mx;

  const primaryColor = b.isMidDayAddition ? "#3730a3" : "#0f172a";
  const boxBg = b.isMidDayAddition ? "#f5f7ff" : "#f8fafc";
  const boxBorder = b.isMidDayAddition ? "#c7d2fe" : "#cbd5e1";

  const frames: string[] = [`  <g id="Layer_Briefing_Frames">`];
  const texts: string[] = [`  <g id="Layer_Briefing_Texts">`];

  // 外枠
  let curY = my;
  const badgeW = Math.max(82, measureTextPt(b.badgeLabel, 10) + 18);

  // ヘッダー
  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${badgeW.toFixed(2)}" height="20" rx="3" fill="${primaryColor}"/>`
  );
  texts.push(
    `    <text x="${(mx + badgeW / 2).toFixed(2)}" y="${(curY + 13.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10" font-weight="900" fill="#ffffff">${escXml(b.badgeLabel)}</text>`
  );

  // 指令書タイトル（1行に収まらない長文タイトルは意味の切れ目で明示改行し、途中改行を防ぐ）
  let displayTitle = b.title;
  if (!displayTitle.includes("\n") && measureTextPt(displayTitle, 13.5, 0, true) > cw - 13.5 * 0.5) {
    const parenIdx = displayTitle.indexOf("（");
    if (parenIdx >= 8 && parenIdx <= displayTitle.length - 6) {
      displayTitle = `${displayTitle.slice(0, parenIdx)}\n${displayTitle.slice(parenIdx)}`;
    } else {
      const dotIdx = displayTitle.lastIndexOf("・", Math.floor(displayTitle.length * 0.65));
      if (dotIdx >= 6) {
        displayTitle = `${displayTitle.slice(0, dotIdx + 1)}\n${displayTitle.slice(dotIdx + 1)}`;
      }
    }
  }
  const titleRes = renderRichTextBlock(displayTitle, {
    x: mx,
    yStartBaseline: curY + 38,
    maxWidthPt: cw,
    fontSize: 13.5,
    lineHeight: 18,
    defaultFill: "#0f172a",
    defaultWeight: "900",
  });
  texts.push(`    ${titleRes.svg}`);

  const headerLineY = curY + 38 + titleRes.heightPt + 6;
  frames.push(
    `    <line x1="${mx.toFixed(2)}" y1="${headerLineY.toFixed(2)}" x2="${(w - mx).toFixed(2)}" y2="${headerLineY.toFixed(2)}" stroke="${primaryColor}" stroke-width="2"/>`
  );

  curY = headerLineY + 14;

  // 上段：緊急通信ブリーフィング
  const briefingHeading = stripEmojiForIllustrator(b.nagatsuBriefingTitle);
  const briefingContent = b.nagatsuBriefingRubyHtml || b.nagatsuBriefingText;
  const briefRes = renderRichTextBlock(briefingContent, {
    x: mx + 14,
    yStartBaseline: curY + 42,
    maxWidthPt: cw - 28,
    fontSize: 10.5,
    lineHeight: 16.5,
    rubyLineExtra: 3.8,
    defaultFill: "#1e293b",
    defaultWeight: "500",
    enableColorHighlight: true,
  });
  const briefH = 42 + briefRes.heightPt + 16;

  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${cw.toFixed(2)}" height="${briefH.toFixed(2)}" rx="5" fill="${boxBg}" stroke="${boxBorder}" stroke-width="1.2"/>`
  );
  texts.push(
    `    <text x="${(mx + 14).toFixed(2)}" y="${(curY + 19).toFixed(2)}" font-family="${FONT_SANS}" font-size="10.5" font-weight="900" fill="${primaryColor}">■ ${escXml(briefingHeading)}</text>`
  );
  frames.push(
    `    <line x1="${(mx + 14).toFixed(2)}" y1="${(curY + 26).toFixed(2)}" x2="${(w - mx - 14).toFixed(2)}" y2="${(curY + 26).toFixed(2)}" stroke="${boxBorder}" stroke-width="0.8"/>`
  );
  texts.push(`    ${briefRes.svg}`);

  curY += briefH + 14;

  // 上段後半：長津からの追加アナウンス（Day 5 開始時など・長津メモ連動）
  if (b.secondaryBriefingTitle && b.secondaryBriefingText) {
    const secHeading = stripEmojiForIllustrator(b.secondaryBriefingTitle);
    const secContent = b.secondaryBriefingRubyHtml || b.secondaryBriefingText;
    const secRes = renderRichTextBlock(secContent, {
      x: mx + 14,
      yStartBaseline: curY + 42,
      maxWidthPt: cw - 28,
      fontSize: 10.5,
      lineHeight: 16.5,
      rubyLineExtra: 3.8,
      defaultFill: "#1e293b",
      defaultWeight: "500",
      enableColorHighlight: true,
    });
    const secH = 42 + secRes.heightPt + 16;

    frames.push(
      `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${cw.toFixed(2)}" height="${secH.toFixed(2)}" rx="5" fill="#fff7ed" stroke="#fdba74" stroke-width="1.2"/>`
    );
    texts.push(
      `    <text x="${(mx + 14).toFixed(2)}" y="${(curY + 19).toFixed(2)}" font-family="${FONT_SANS}" font-size="10.5" font-weight="900" fill="#9a3412">■ ${escXml(secHeading)}</text>`
    );
    frames.push(
      `    <line x1="${(mx + 14).toFixed(2)}" y1="${(curY + 26).toFixed(2)}" x2="${(w - mx - 14).toFixed(2)}" y2="${(curY + 26).toFixed(2)}" stroke="#fdba74" stroke-width="0.8"/>`
    );
    texts.push(`    ${secRes.svg}`);

    curY += secH + 14;
  }

  // 下段：危機管理官 朝潮の指揮ミッション
  const missionHeading = b.isMidDayAddition
    ? "◆ 危機管理官 朝潮がこの局面で指揮・達成すべき追加ミッション"
    : `◆ 危機管理官 朝潮がDay${b.dayNumber}で指揮・達成すべきミッション`;

  const missionItemsSvg: string[] = [];
  const missionBoxesSvg: string[] = [];
  let mY = curY + 38;
  if (b.missionLeadText) {
    const leadRes = renderRichTextBlock(b.missionLeadText, {
      x: mx + 14,
      yStartBaseline: mY,
      maxWidthPt: cw - 28,
      fontSize: 10.2,
      lineHeight: 15.6,
      rubyLineExtra: 3.5,
      defaultFill: "#1e293b",
      defaultWeight: "700",
      enableColorHighlight: true,
    });
    missionItemsSvg.push(`    ${leadRes.svg}`);
    mY += leadRes.heightPt + 16;
  }
  for (const m of b.asashioMissions) {
    missionBoxesSvg.push(
      `    <rect x="${(mx + 14).toFixed(2)}" y="${(mY - 9).toFixed(2)}" width="11" height="11" rx="2" fill="#ffffff" stroke="#475569" stroke-width="1.1"/>`
    );
    const mRes = renderRichTextBlock(m, {
      x: mx + 32,
      yStartBaseline: mY,
      maxWidthPt: cw - 46,
      fontSize: 10.2,
      lineHeight: 15.6,
      rubyLineExtra: 3.5,
      defaultFill: "#1e293b",
      enableColorHighlight: true,
    });
    missionItemsSvg.push(`    ${mRes.svg}`);
    mY += mRes.heightPt + 18;
  }
  const missionH = mY - curY + 4;

  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" width="${cw.toFixed(2)}" height="${missionH.toFixed(2)}" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>`
  );
  frames.push(
    `    <line x1="${(mx + 14).toFixed(2)}" y1="${(curY + 25).toFixed(2)}" x2="${(w - mx - 14).toFixed(2)}" y2="${(curY + 25).toFixed(2)}" stroke="#e2e8f0" stroke-width="0.9"/>`
  );
  frames.push(...missionBoxesSvg);
  texts.push(
    `    <text x="${(mx + 14).toFixed(2)}" y="${(curY + 18.5).toFixed(2)}" font-family="${FONT_SANS}" font-size="10.5" font-weight="900" fill="${b.isMidDayAddition ? "#1e3a8a" : "#0f172a"}">${escXml(missionHeading)}</text>`
  );
  texts.push(...missionItemsSvg);

  frames.push(`  </g>`);
  texts.push(`  </g>`);

  const footerY = h - my - 12;
  return `${svgDocOpen(210, 297, `${projectTitle} - ${b.badgeLabel} ${b.title}`)}
${frames.join("\n")}
${texts.join("\n")}
  <g id="Layer_Footer">
    <line x1="${mx.toFixed(2)}" y1="${footerY.toFixed(2)}" x2="${(w - mx).toFixed(2)}" y2="${footerY.toFixed(2)}" stroke="#cbd5e1" stroke-width="0.8" stroke-dasharray="3,2"/>
    <text x="${mx.toFixed(2)}" y="${(footerY + 11).toFixed(2)}" font-family="${FONT_SANS}" font-size="8" fill="#64748b">『${escXml(projectTitle)}』 合同対策本部 日次ブリーフィング指令書</text>
    <text x="${(w - mx).toFixed(2)}" y="${(footerY + 11).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="8" font-weight="700" fill="#475569">${escXml(b.sheetCode)}</text>
  </g>
</svg>`;
}

// ============================================================
// 4. GM事前準備：目的シート（A4横: 297mm × 210mm）
// ============================================================

function buildGoalBoardSvg(board: SvgGoalBoardItem, projectTitle: string): string {
  const w = 297 * MM; // 841.890 pt
  const h = 210 * MM; // 595.276 pt
  const mx = 14 * MM;
  const my = 12 * MM;
  const cx = w / 2;

  const lines1 = board.line1.split("\n");
  const lines2 = board.line2 ? board.line2.split("\n") : [];
  const totalLines = lines1.length + lines2.length;

  // 行数と最大文字数に応じて特大サイズを自動設定（溢れゼロ）
  const maxChars = Math.max(...[...lines1, ...lines2].map((l) => l.length));
  const fs = Math.min(44, Math.floor((w - mx * 2 - 40) / Math.max(12, maxChars * 1.05)));
  const lh = fs * 1.48;

  const frames: string[] = [`  <g id="Layer_Board_Frame">`];
  const texts: string[] = [`  <g id="Layer_Board_Texts">`];

  // 外枠
  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${my.toFixed(2)}" width="${(w - mx * 2).toFixed(2)}" height="${(h - my * 2).toFixed(2)}" rx="10" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>`
  );
  // 上部DAY帯
  frames.push(
    `    <rect x="${mx.toFixed(2)}" y="${my.toFixed(2)}" width="${(w - mx * 2).toFixed(2)}" height="62" rx="8" fill="#0f172a"/>`
  );
  texts.push(
    `    <text x="${(mx + 22).toFixed(2)}" y="${(my + 42).toFixed(2)}" font-family="${FONT_SANS}" font-size="28" font-weight="900" letter-spacing="3" fill="#ffffff">${escXml(board.phaseBadge)}</text>`
  );
  texts.push(
    `    <text x="${(w - mx - 22).toFixed(2)}" y="${(my + 39).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="14" font-weight="700" letter-spacing="1.5" fill="#cbd5e1">合同対策本部　フェーズ目的</text>`
  );

  // 中央エリア上下中央配置
  const areaTop = my + 78;
  const areaBottom = h - my - 26;
  const areaH = areaBottom - areaTop;
  const dividerGap = lines2.length > 0 ? 34 : 0;
  const contentH = totalLines * lh + dividerGap;
  let curY = areaTop + (areaH - contentH) / 2 + fs * 0.88;

  for (const line of lines1) {
    texts.push(
      `    <text x="${cx.toFixed(2)}" y="${curY.toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${fs}" font-weight="900" fill="#0f172a">${escXml(line)}</text>`
    );
    curY += lh;
  }

  if (lines2.length > 0) {
    const line1Bottom = curY - lh + fs * 0.12;
    const line2Top = curY + dividerGap - fs * 0.88;
    const divY = (line1Bottom + line2Top) / 2;
    frames.push(
      `    <line x1="${(mx + 50).toFixed(2)}" y1="${divY.toFixed(2)}" x2="${(w - mx - 50).toFixed(2)}" y2="${divY.toFixed(2)}" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="8,6"/>`
    );
    curY += dividerGap;
    for (const line of lines2) {
      texts.push(
        `    <text x="${cx.toFixed(2)}" y="${curY.toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${fs}" font-weight="900" fill="#0f172a">${escXml(line)}</text>`
      );
      curY += lh;
    }
  }

  texts.push(
    `    <text x="${(w - mx - 18).toFixed(2)}" y="${(h - my - 10).toFixed(2)}" text-anchor="end" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="#64748b">『${escXml(projectTitle)}』 目的シート ${board.sheetNumber}/10</text>`
  );

  frames.push(`  </g>`);
  texts.push(`  </g>`);

  return `${svgDocOpen(297, 210, `${projectTitle} - 目的シート ${board.phaseBadge}`)}
${frames.join("\n")}
${texts.join("\n")}
</svg>`;
}

// ============================================================
// 5. GM事前準備：首下げネームタグ中紙（A4縦: 210mm × 297mm・8面）
// ============================================================

function buildNametagsSheetSvg(nametags: SvgNametagItem[], projectTitle: string): string {
  const w = 210 * MM;
  const h = 297 * MM;
  const mx = 10 * MM;
  const my = 12 * MM;
  const cardW = 93 * MM;
  const cardH = 64 * MM;
  const gapX = 4 * MM;
  const gapY = 4 * MM;

  const frames: string[] = [`  <g id="Layer_Nametag_Frames">`];
  const texts: string[] = [`  <g id="Layer_Nametag_Texts">`];

  texts.push(
    `    <text x="${mx.toFixed(2)}" y="${(my - 4).toFixed(2)}" font-family="${FONT_SANS}" font-size="7" fill="#94a3b8">【合同対策本部 公式ネームタグ中紙】 A4判・8面（破線に沿って切り離して市販の首下げ名札ケースへ入れてください）</text>`
  );

  nametags.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = mx + col * (cardW + gapX);
    const y = my + row * (cardH + gapY);
    const cx = x + cardW / 2;

    frames.push(
      `    <rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cardW.toFixed(2)}" height="${cardH.toFixed(2)}" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="4,3"/>`
    );

    const profLines = item.profession.split("\n");
    const profBaseY = profLines.length > 1 ? y + 48 : y + 58;
    profLines.forEach((line, lIdx) => {
      texts.push(
        `    <text x="${cx.toFixed(2)}" y="${(profBaseY + lIdx * 18).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="13" font-weight="900" letter-spacing="0.6" fill="#0f172a">${escXml(line)}</text>`
      );
    });

    const divY = y + 83;
    frames.push(
      `    <line x1="${(cx - 22).toFixed(2)}" y1="${divY.toFixed(2)}" x2="${(cx + 22).toFixed(2)}" y2="${divY.toFixed(2)}" stroke="#cbd5e1" stroke-width="1.5"/>`
    );

    texts.push(
      `    <text x="${cx.toFixed(2)}" y="${(y + 106).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" letter-spacing="2.2" fill="#475569">${escXml(item.ruby)}</text>`
    );
    texts.push(
      `    <text x="${cx.toFixed(2)}" y="${(y + 142).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="26" font-weight="900" letter-spacing="4" fill="#020617">${escXml(item.name)}</text>`
    );
  });

  frames.push(`  </g>`);
  texts.push(`  </g>`);

  return `${svgDocOpen(210, 297, `${projectTitle} - 首下げネームタグ中紙（A4・8面）`)}
${frames.join("\n")}
${texts.join("\n")}
</svg>`;
}

// ============================================================
// 6. GM事前準備：クジラクリック音・日本語・狂気の深淵（MTG横長: 88mm × 63mm）
// ============================================================

function buildWhaleMtgSvg(card: SvgWhaleCardItem): string {
  const w = 88 * MM; // 249.449 pt
  const h = 63 * MM; // 178.583 pt
  const cx = w / 2;

  if (card.kind === "abyss") {
    const subLines = (card.subText || "").split("\n");
    return `${svgDocOpen(88, 63, `狂気の深淵`, "#090204")}
  <defs>
    <radialGradient id="abyssBg" cx="50%" cy="48%" r="60%">
      <stop offset="0%" stop-color="#4a060e"/>
      <stop offset="55%" stop-color="#1d0206"/>
      <stop offset="100%" stop-color="#060103"/>
    </radialGradient>
  </defs>
  <g id="Layer_Abyss_Frame">
    <rect x="3" y="3" width="${(w - 6).toFixed(2)}" height="${(h - 6).toFixed(2)}" rx="5" fill="url(#abyssBg)" stroke="#dc2626" stroke-width="2.4"/>
    <ellipse cx="${cx.toFixed(2)}" cy="${(h / 2).toFixed(2)}" rx="64" ry="30" fill="none" stroke="#991b1b" stroke-width="1.2" opacity="0.45"/>
    <circle cx="${cx.toFixed(2)}" cy="${(h / 2).toFixed(2)}" r="15" fill="none" stroke="#dc2626" stroke-width="1.2" opacity="0.45"/>
    <rect x="12" y="11" width="66" height="15" rx="2.5" fill="#7f1d1d" stroke="#f87171" stroke-width="0.8"/>
    <line x1="12" y1="31" x2="${(w - 12).toFixed(2)}" y2="31" stroke="#dc2626" stroke-width="0.8" opacity="0.6"/>
    <line x1="12" y1="${(h - 32).toFixed(2)}" x2="${(w - 12).toFixed(2)}" y2="${(h - 32).toFixed(2)}" stroke="#dc2626" stroke-width="0.8" stroke-dasharray="3,2" opacity="0.7"/>
    <rect x="${(cx - 64).toFixed(2)}" y="${(h - 26).toFixed(2)}" width="128" height="16" rx="2.5" fill="#450a0a" stroke="#ef4444" stroke-width="0.8"/>
  </g>
  <g id="Layer_Abyss_Texts">
    <text x="45" y="21.5" text-anchor="middle" font-family="${FONT_SANS}" font-size="8" font-weight="900" fill="#fef2f2">禁忌アクション</text>
    <text x="${(w - 12).toFixed(2)}" y="21.5" text-anchor="end" font-family="${FONT_SANS}" font-size="8" font-weight="900" fill="#fca5a5">${escXml(card.codeLabel)}</text>
    <text x="${cx.toFixed(2)}" y="86" text-anchor="middle" font-family="${FONT_SERIF}" font-size="22" font-weight="900" letter-spacing="1.5" fill="#fff1f2">${escXml(card.mainText)}</text>
    ${subLines
      .map(
        (line, i) =>
          `<text x="${cx.toFixed(2)}" y="${(109 + i * 14).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9.5" font-weight="700" fill="#fecaca">${escXml(line)}</text>`
      )
      .join("\n    ")}
    <text x="${cx.toFixed(2)}" y="${(h - 15).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.2" font-weight="900" fill="#fee2e2">${escXml(card.lockedBadge || "使用する際はGMへ宣言")}</text>
  </g>
</svg>`;
  }

  const isClick = card.kind === "click_sound";
  const borderHex = isClick ? "#0284c7" : "#d97706";
  const bgHex = isClick ? "#f0f9ff" : "#fffbeb";
  const headerBg = isClick ? "#0369a1" : "#b45309";
  const textColor = isClick ? "#0c4a6e" : "#78350f";
  const deckBadge = isClick ? "クジラクリック音" : "あてはめる日本語";
  const badgeW = measureTextPt(deckBadge, 8) + 14;

  const lines = card.mainText.split("\n");
  const maxLen = Math.max(...lines.map((l) => l.length));
  const fs = Math.min(19.5, Math.floor((w - 36) / Math.max(8, maxLen * 1.02)));
  const lh = fs * 1.3;
  const startY = h / 2 - ((lines.length - 1) * lh) / 2 + fs * 0.36;

  const footerText = card.lockedBadge
    ? card.lockedBadge
    : `${isClick ? "CLICK SOUND" : "JAPANESE MEANING"}`;
  const footerBadgeW = measureTextPt(footerText, 8) + 18;

  return `${svgDocOpen(88, 63, `${card.codeLabel} ${card.mainText.replace(/\n/g, " ")}`, bgHex)}
  <g id="Layer_Whale_Frame">
    <rect x="4" y="4" width="${(w - 8).toFixed(2)}" height="${(h - 8).toFixed(2)}" rx="6" fill="#ffffff" stroke="${borderHex}" stroke-width="2.4"/>
    <rect x="13" y="12" width="${badgeW.toFixed(2)}" height="15" rx="2.5" fill="${headerBg}"/>
    <line x1="13" y1="32" x2="${(w - 13).toFixed(2)}" y2="32" stroke="#e2e8f0" stroke-width="0.9"/>
    <line x1="13" y1="${(h - 32).toFixed(2)}" x2="${(w - 13).toFixed(2)}" y2="${(h - 32).toFixed(2)}" stroke="${borderHex}" stroke-width="0.8" stroke-dasharray="3,2"/>
    ${
      card.lockedBadge
        ? `<rect x="${(cx - footerBadgeW / 2).toFixed(2)}" y="${(h - 26).toFixed(2)}" width="${footerBadgeW.toFixed(2)}" height="15" rx="2.5" fill="${headerBg}"/>`
        : ""
    }
  </g>
  <g id="Layer_Whale_Texts">
    <text x="${(13 + badgeW / 2).toFixed(2)}" y="22.3" text-anchor="middle" font-family="${FONT_SANS}" font-size="8" font-weight="900" fill="#ffffff">${escXml(deckBadge)}</text>
    <text x="${(w - 13).toFixed(2)}" y="22.5" text-anchor="end" font-family="${FONT_SANS}" font-size="9.5" font-weight="900" fill="${headerBg}">${escXml(card.codeLabel)}</text>
    ${
      card.mainRuby
        ? `<text x="${cx.toFixed(2)}" y="${(startY - fs - 3).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8.5" font-weight="700" fill="${headerBg}">${escXml(card.mainRuby)}</text>`
        : ""
    }
    ${lines
      .map(
        (line, i) =>
          `<text x="${cx.toFixed(2)}" y="${(startY + i * lh).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${fs}" font-weight="900" fill="${textColor}">${escXml(line)}</text>`
      )
      .join("\n    ")}
    <text x="${cx.toFixed(2)}" y="${(h - 15.5).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${card.lockedBadge ? "8" : "7.2"}" font-weight="900" fill="${card.lockedBadge ? "#ffffff" : headerBg}">${escXml(footerText)}</text>
  </g>
</svg>`;
}

// ============================================================
// 7. GM事前準備：コイントークンシート（A4縦: 210mm × 297mm）
// ============================================================

function buildCoinTokensSheetSvg(
  sections: SvgCoinTokenSection[],
  projectTitle: string
): string {
  const w = 210 * MM;
  const h = 297 * MM;
  const mx = 12 * MM;
  const my = 12 * MM;
  const cw = w - mx * 2;

  const frames: string[] = [`  <g id="Layer_Token_Frames">`];
  const texts: string[] = [`  <g id="Layer_Token_Texts">`];

  texts.push(
    `    <text x="${mx.toFixed(2)}" y="${(my + 11).toFixed(2)}" font-family="${FONT_SANS}" font-size="11.5" font-weight="900" fill="#0f172a">『${escXml(projectTitle)}』 海図配置用コイントークン一覧（直径25mm）</text>`
  );
  frames.push(
    `    <line x1="${mx.toFixed(2)}" y1="${(my + 18).toFixed(2)}" x2="${(w - mx).toFixed(2)}" y2="${(my + 18).toFixed(2)}" stroke="#0f172a" stroke-width="1.5"/>`
  );

  let curY = my + 32;
  const tokenR = (25 * MM) / 2; // 直径25mm
  const tokenD = 25 * MM;
  const gapX = 5 * MM;
  const maxCols = 6;

  for (const sec of sections) {
    texts.push(
      `    <text x="${mx.toFixed(2)}" y="${curY.toFixed(2)}" font-family="${FONT_SANS}" font-size="9.5" font-weight="900" fill="#0f172a">${escXml(sec.sectionTitle)}</text>`
    );
    texts.push(
      `    <text x="${mx.toFixed(2)}" y="${(curY + 11).toFixed(2)}" font-family="${FONT_SANS}" font-size="7.5" fill="#64748b">${escXml(sec.usageNote)}</text>`
    );

    const gridTop = curY + 18;
    const rows = Math.ceil(sec.tokens.length / maxCols);

    sec.tokens.forEach((tok, idx) => {
      const col = idx % maxCols;
      const row = Math.floor(idx / maxCols);
      const cx = mx + tokenR + col * (tokenD + gapX);
      const cy = gridTop + tokenR + row * (tokenD + 4 * MM);

      frames.push(
        `    <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${tokenR.toFixed(2)}" fill="${tok.bgHex}" stroke="${tok.rimHex}" stroke-width="2.2"/>`
      );
      frames.push(
        `    <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(tokenR - 3).toFixed(2)}" fill="none" stroke="${tok.rimHex}" stroke-width="0.7" stroke-dasharray="2,2"/>`
      );

      texts.push(
        `    <text x="${cx.toFixed(2)}" y="${(cy - 15).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="6.2" font-weight="700" fill="${tok.subTextHex}">${escXml(tok.topSubLabel)}</text>`
      );
      if (tok.mainLine2) {
        texts.push(
          `    <text x="${cx.toFixed(2)}" y="${(cy - 1).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="900" fill="${tok.textHex}">${escXml(tok.mainLine1)}</text>`
        );
        texts.push(
          `    <text x="${cx.toFixed(2)}" y="${(cy + 12).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="900" fill="${tok.textHex}">${escXml(tok.mainLine2)}</text>`
        );
      } else {
        texts.push(
          `    <text x="${cx.toFixed(2)}" y="${(cy + 4).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11.5" font-weight="900" fill="${tok.textHex}">${escXml(tok.mainLine1)}</text>`
        );
      }
      if (tok.bottomBadge) {
        texts.push(
          `    <text x="${cx.toFixed(2)}" y="${(cy + 20).toFixed(2)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="6.8" font-weight="700" fill="${tok.subTextHex}">${escXml(tok.bottomBadge)}</text>`
        );
      }
    });

    curY = gridTop + rows * (tokenD + 4 * MM) + 12;
  }

  frames.push(`  </g>`);
  texts.push(`  </g>`);

  const footerY = h - my - 4;
  return `${svgDocOpen(210, 297, `${projectTitle} - コイントークン（A4・直径25mm）`)}
${frames.join("\n")}
${texts.join("\n")}
  <g id="Layer_Footer">
    <line x1="${mx.toFixed(2)}" y1="${(footerY - 8).toFixed(2)}" x2="${(mx + cw).toFixed(2)}" y2="${(footerY - 8).toFixed(2)}" stroke="#cbd5e1" stroke-width="0.8"/>
    <text x="${mx.toFixed(2)}" y="${footerY.toFixed(2)}" font-family="${FONT_SANS}" font-size="7.5" fill="#64748b">※倍率100%（実際のサイズ）でA4印刷し、外周円（直径25mm）に沿って切り抜いてご使用ください</text>
  </g>
</svg>`;
}

// ============================================================
// 一括生成エントリポイント（全6カテゴリをZIPエントリ配列で返す）
// ============================================================

export function buildAllMaterialsSvgZipEntries(
  input: AllMaterialsSvgExportInput
): ZipEntry[] {
  const entries: ZipEntry[] = [];
  const { projectTitle, characters } = input;

  // 1. 個人ハンドアウト（全7名 × 3頁）
  characters.forEach((c, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const cleanName = sanitizeFileName(cleanCharacterName(c.name));
    entries.push({
      path: `01_個人ハンドアウト/${num}_${cleanName}_01_表紙.svg`,
      content: buildHandoutPage1Svg(c, projectTitle),
    });
    entries.push({
      path: `01_個人ハンドアウト/${num}_${cleanName}_02_メンバー紹介.svg`,
      content: buildHandoutPage2Svg(c, characters, projectTitle),
    });
    entries.push({
      path: `01_個人ハンドアウト/${num}_${cleanName}_03_個人記録.svg`,
      content: buildHandoutPage3Svg(c, projectTitle),
    });
  });

  // 2. 個別資料（SP-01〜SP-14 表裏）
  const spTotal = String(input.specialCards.length).padStart(2, "0");
  input.specialCards.forEach((card) => {
    const charShort = cleanCharacterName(card.characterName);
    const catLabel = card.categoryLabel || `個別資料（${charShort}）`;
    const theme = getSpecialCardTheme(card);
    const codeText = `${card.cardCode} / ${spTotal}`;
    const safeTitle = sanitizeFileName(card.title);
    const safeChar = sanitizeFileName(charShort);

    entries.push({
      path: `02_個別資料/${card.cardCode}_${safeChar}_${safeTitle}_表面.svg`,
      content: buildStandardCardFrontSvg({
        title: card.title,
        frontTitleHtml: card.frontTitleHtml,
        timingBadge: card.revealDayLabel,
        categoryBadge: catLabel,
        codeText,
        theme,
      }),
    });
    entries.push({
      path: `02_個別資料/${card.cardCode}_${safeChar}_${safeTitle}_裏面.svg`,
      content: buildStandardCardBackSvg({
        title: card.title,
        bodyText: card.rubyHtml || card.description,
        glossaryNote: card.glossaryNote,
        timingBadge: card.revealDayLabel,
        categoryBadge: catLabel,
        codeText,
        theme,
        enableColorHighlight: !card.rubyHtml,
      }),
    });
  });

  // 3. Day別指令書（全12ファイル）
  input.briefings.forEach((b, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const safeBadge = sanitizeFileName(b.badgeLabel);
    entries.push({
      path: `03_Day別指令書/${num}_${safeBadge}.svg`,
      content: buildDailyBriefingSvg(b, projectTitle),
    });
  });

  // 4. 長津メモ（NG-01〜NG-08-2 表裏・横長133mm×92mm・オレンジ統一）
  const ngTotal = String(input.nagatsuMemos.length).padStart(2, "0");
  const ngTheme = getNagatsuOrangeTheme();
  input.nagatsuMemos.forEach((nc) => {
    const codeText = `${nc.cardCode} / ${ngTotal}`;
    const safeTitle = sanitizeFileName(nc.title);
    entries.push({
      path: `04_長津メモ/${nc.cardCode}_${safeTitle}_表面.svg`,
      content: buildStandardCardFrontSvg({
        title: nc.title,
        frontTitleHtml: nc.frontTitleHtml,
        timingBadge: nc.timingBadge,
        categoryBadge: "長津メモ",
        codeText,
        theme: ngTheme,
        orientation: "landscape",
      }),
    });
    entries.push({
      path: `04_長津メモ/${nc.cardCode}_${safeTitle}_裏面.svg`,
      content: buildStandardCardBackSvg({
        title: nc.title,
        bodyText: nc.rubyHtml || nc.description,
        timingBadge: nc.timingBadge,
        categoryBadge: "長津メモ",
        codeText,
        theme: ngTheme,
        enableColorHighlight: true,
        orientation: "landscape",
      }),
    });
  });

  // 5. 証拠資料（EV-01〜EV-32 表裏）
  const evTotal = String(input.evidences.length).padStart(2, "0");
  input.evidences.forEach((ev, idx) => {
    const evCode = `EV-${String(idx + 1).padStart(2, "0")}`;
    const ownerChar = characters.find((c) => c.id === ev.ownerId);
    const ownerShort = ownerChar
      ? cleanCharacterName(ownerChar.name)
      : ev.ownerId === "pc-7"
      ? "長津"
      : "全体公開";
    const theme = getEvidenceTheme(ev.ownerId);
    const catLabel = `証拠資料（${ownerShort}）`;
    const formattedTitle =
      ev.frontTitleHtml ||
      (ev.title.includes("および") ? ev.title.replace(/および/g, "および<br>") : ev.title);
    const safeTitle = sanitizeFileName(ev.title);

    entries.push({
      path: `05_証拠資料/${evCode}_${safeTitle}_表面.svg`,
      content: buildStandardCardFrontSvg({
        title: ev.title,
        frontTitleHtml: formattedTitle,
        timingBadge: `Day ${ev.foundPhase} 開示`,
        categoryBadge: catLabel,
        codeText: `${evCode} / ${evTotal}`,
        theme,
      }),
    });
    entries.push({
      path: `05_証拠資料/${evCode}_${safeTitle}_裏面.svg`,
      content: buildStandardCardBackSvg({
        title: ev.title,
        bodyText: ev.description,
        glossaryNote: ev.glossaryNote,
        timingBadge: `Day ${ev.foundPhase} 開示`,
        categoryBadge: catLabel,
        codeText: `${evCode} / ${evTotal}`,
        theme,
        enableColorHighlight: true,
      }),
    });
  });

  // 6. GM事前準備
  // 6-1. 目的シート（全10枚）
  input.goalBoards.forEach((board) => {
    const num = String(board.sheetNumber).padStart(2, "0");
    const safeBadge = sanitizeFileName(board.phaseBadge);
    entries.push({
      path: `06_GM事前準備/01_目的シート/${num}_${safeBadge}.svg`,
      content: buildGoalBoardSvg(board, projectTitle),
    });
  });

  // 6-2. 首下げネームタグ（A4 8面 1枚）
  entries.push({
    path: `06_GM事前準備/02_ネームタグ/ネームタグ_A4_8面.svg`,
    content: buildNametagsSheetSvg(input.nametags, projectTitle),
  });

  // 6-3. クジラクリック音・日本語・狂気の深淵・Day 7専用（全66枚）
  input.whaleClickCards.forEach((card, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const safeText = sanitizeFileName(card.mainText);
    entries.push({
      path: `06_GM事前準備/03_クジラクリック音_日本語_狂気の深淵/01_クジラクリック音_${num}_${safeText}.svg`,
      content: buildWhaleMtgSvg(card),
    });
  });
  input.whaleJapaneseCards.forEach((card, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const safeText = sanitizeFileName(card.mainText);
    entries.push({
      path: `06_GM事前準備/03_クジラクリック音_日本語_狂気の深淵/02_あてはめる日本語_${num}_${safeText}.svg`,
      content: buildWhaleMtgSvg(card),
    });
  });
  entries.push({
    path: `06_GM事前準備/03_クジラクリック音_日本語_狂気の深淵/03_狂気の深淵.svg`,
    content: buildWhaleMtgSvg(input.whaleAbyssCard),
  });
  input.whaleDay7Cards.forEach((card, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const safeCode = sanitizeFileName(card.codeLabel);
    entries.push({
      path: `06_GM事前準備/03_クジラクリック音_日本語_狂気の深淵/04_Day7専用_${num}_${safeCode}.svg`,
      content: buildWhaleMtgSvg(card),
    });
  });

  // 6-4. コイントークンシート（A4 1枚）
  entries.push({
    path: `06_GM事前準備/04_コイントークン/コイントークン_A4.svg`,
    content: buildCoinTokensSheetSvg(input.coinTokenSections, projectTitle),
  });

  return entries;
}
