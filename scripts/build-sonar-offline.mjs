import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const rootDir = path.resolve(import.meta.dirname, "..");
const tmpDir = path.join(rootDir, ".offline-build-tmp");
const outFile = path.join(
  rootDir,
  "assets/scenarios/project-deep-sea/releases/apps/whale-sonar-offline.html"
);
const manifestPath = path.join(
  rootDir,
  "assets/scenarios/project-deep-sea/manifest.json"
);

async function buildCss() {
  const postcss = require("postcss");
  const tailwindcss = require("tailwindcss");
  const autoprefixer = require("autoprefixer");
  const tailwindConfig = require(path.join(rootDir, "tailwind.config.js"));

  const cssInput = await readFile(path.join(rootDir, "src/app/globals.css"), "utf8");
  const result = await postcss([
    tailwindcss({
      ...tailwindConfig,
      content: [
        path.join(rootDir, "src/app/sonar/page.tsx"),
        path.join(rootDir, "src/app/layout.tsx"),
        path.join(rootDir, "src/components/WhaleSonarMobileApp.tsx"),
      ],
    }),
    autoprefixer(),
  ]).process(cssInput, { from: path.join(rootDir, "src/app/globals.css") });

  return result.css;
}

async function buildJs() {
  const webpackBundle = require("next/dist/compiled/webpack/bundle5")();
  const webpack = webpackBundle.webpack;

  await rm(tmpDir, { recursive: true, force: true });
  await mkdir(tmpDir, { recursive: true });

  const compiler = webpack({
    mode: "production",
    context: rootDir,
    entry: path.join(rootDir, "scripts/sonar-offline-entry.tsx"),
    output: {
      path: tmpDir,
      filename: "bundle.js",
      iife: true,
    },
    resolve: {
      extensions: [".tsx", ".ts", ".jsx", ".js", ".json"],
      alias: {
        "@": path.join(rootDir, "src"),
      },
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: [
            {
              loader: path.join(rootDir, "scripts/offline-ts-loader.cjs"),
            },
          ],
        },
      ],
    },
    optimization: {
      minimize: false,
      splitChunks: false,
      runtimeChunk: false,
    },
    plugins: [
      new webpack.DefinePlugin({
        "process.env.NODE_ENV": JSON.stringify("production"),
        "process.env.NEXT_PUBLIC_STATIC_EXPORT": JSON.stringify("1"),
      }),
    ],
    performance: {
      hints: false,
    },
  });

  await new Promise((resolve, reject) => {
    compiler.run((err, stats) => {
      compiler.close(() => {
        if (err) return reject(err);
        if (stats.hasErrors()) {
          return reject(new Error(stats.toString({ colors: false, errors: true })));
        }
        resolve();
      });
    });
  });

  const rawJs = await readFile(path.join(tmpDir, "bundle.js"), "utf8");
  await rm(tmpDir, { recursive: true, force: true });
  const { minify } = require("next/dist/build/swc");
  const minified = await minify(rawJs, {
    compress: true,
    mangle: true,
  });
  return minified.code;
}

async function updateManifest(htmlBuffer) {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const relPath = "releases/apps/whale-sonar-offline.html";
  const bytes = htmlBuffer.length;
  const sha256 = createHash("sha256").update(htmlBuffer).digest("hex");

  const entry = {
    id: "material-54",
    path: relPath,
    title: "クジラ音響解読・発信端末（オフライン専用単体HTML版・GMバックアップ用）",
    kind: "release",
    format: "html",
    participantApp: false,
    legacyUrl: null,
    bytes,
    sha256,
  };

  const existingIdx = manifest.files.findIndex((f) => f.path === relPath);
  if (existingIdx >= 0) {
    manifest.files[existingIdx] = {
      ...manifest.files[existingIdx],
      bytes,
      sha256,
    };
  } else {
    // Insert right before manifest.json (material-index) if present
    const indexPos = manifest.files.findIndex((f) => f.path === "manifest.json");
    if (indexPos >= 0) {
      manifest.files.splice(indexPos, 0, entry);
    } else {
      manifest.files.push(entry);
    }
  }

  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return { bytes, sha256 };
}

async function main() {
  console.log("オフライン単体HTML版をビルド中...");
  const [css, js] = await Promise.all([buildCss(), buildJs()]);
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  const safeJs = js.replace(/<\/script/gi, "<\\/script");

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>マッコウクジラ音響言語解析システム（オフライン版）</title>
  <style>${safeCss}</style>
</head>
<body class="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
  <div id="root"></div>
  <script>${safeJs}</script>
</body>
</html>
`;

  await mkdir(path.dirname(outFile), { recursive: true });
  const htmlBuffer = Buffer.from(html, "utf8");
  await writeFile(outFile, htmlBuffer);
  const { bytes, sha256 } = await updateManifest(htmlBuffer);
  console.log(`生成完了: ${path.relative(rootDir, outFile)} (${(bytes / 1024).toFixed(1)} KB, sha256=${sha256.slice(0, 12)}...)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
