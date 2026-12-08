import ts from "typescript-eslint";
export default ts.config(...ts.configs.recommended, { ignores: ["**/schema.ts", "**/.next/**", "**/.expo/**", "**/node_modules/**"] });
