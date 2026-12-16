import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  ...nextCoreWebVitals,
  globalIgnores(['.next/**', '.open-next/**', 'out/**', 'build/**', 'coverage/**', 'public/**', 'docs-site/**', 'mcp-server/**', 'packages/**', 'plugins/**', 'next-env.d.ts']),
])
