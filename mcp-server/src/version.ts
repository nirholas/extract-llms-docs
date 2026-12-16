import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }

export const VERSION = pkg.version
export const SERVER_NAME = 'extract-llms-docs'
export const USER_AGENT = `extract-llms-docs-mcp/${VERSION} (+https://github.com/nirholas/extract-llms-docs)`
