import js from '@eslint/js';
import ts from 'typescript-eslint';
export default ts.config(
  {ignores:['dist/**','artifacts/**','node_modules/**']},
  js.configs.recommended,
  ...ts.configs.recommended,
  {files:['**/*.{mjs,ts,js}'],languageOptions:{globals:{process:'readonly',URL:'readonly',console:'readonly',setTimeout:'readonly',window:'readonly',document:'readonly',performance:'readonly',location:'readonly',localStorage:'readonly',requestAnimationFrame:'readonly',HTMLCanvasElement:'readonly',navigator:'readonly',crypto:'readonly',Event:'readonly',dispatchEvent:'readonly'}},rules:{'no-empty':['error',{allowEmptyCatch:true}],'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_'}]}}
);
