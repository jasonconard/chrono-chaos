import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import angular from "angular-eslint";
import prettier from "eslint-plugin-prettier/recommended";

const OUTSIDE = ["@angular/*", "rxjs", "rxjs/*", "three", "three/*"];

/** Du calcul pur : ni Angular, ni Three.js, ni rendu, ni navigateur. */
const pure = (folder, group, message) => ({
  files: [`src/app/${folder}/**/*.ts`],
  rules: {
    "no-restricted-imports": [
      "error",
      { patterns: [{ group: [...OUTSIDE, ...group], message }] },
    ],
    "no-restricted-globals": [
      "error",
      "window",
      "document",
      "navigator",
      "performance",
      "requestAnimationFrame",
    ],
    "no-restricted-properties": [
      "error",
      { object: "Math", property: "random", message: "Tirage à graine." },
      {
        object: "Date",
        property: "now",
        message: "Le temps vient du pas fixe.",
      },
    ],
  },
});

export default defineConfig([
  globalIgnores(["src/assets/**/*", "design/**/*", "dist/**/*"]),
  {
    files: ["**/*.ts"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      angular.configs.tsRecommended,
      prettier,
    ],
    processor: angular.processInlineTemplates,
    rules: { "@typescript-eslint/no-explicit-any": "error" },
  },
  pure("sim", ["../*"], "sim/ ne dépend que d'elle-même."),
  // (les cartes assemblées à partir de modules)
  pure("craft", ["../*", "!../sim"], "craft/ ne dépend que de sim/."),
  // (le hasard, et les cartes du jeu refaites, ont chacun leur sous-dossier)
  ...["craft/invent", "craft/copies"].map((folder) =>
    pure(folder, ["../../*", "!../../sim"], "craft/ ne dépend que de sim/."),
  ),
  {
    files: ["**/*.html"],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility,
      prettier,
    ],
    rules: { "prettier/prettier": ["error", { parser: "angular" }] },
  },
]);
