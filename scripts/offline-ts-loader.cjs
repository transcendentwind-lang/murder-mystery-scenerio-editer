const { transformSync } = require("next/dist/build/swc");

module.exports = function offlineTsLoader(source) {
  const isTsx = this.resourcePath.endsWith(".tsx");
  const result = transformSync(source, {
    filename: this.resourcePath,
    jsc: {
      parser: {
        syntax: "typescript",
        tsx: isTsx,
      },
      transform: {
        react: {
          runtime: "automatic",
          development: false,
        },
      },
      target: "es2020",
    },
    module: {
      type: "es6",
    },
  });
  return result.code;
};
