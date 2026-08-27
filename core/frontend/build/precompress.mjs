/**
 * Precompress build output so the server can serve .br/.gz siblings instead of
 * compressing on the fly. Runs after `rsbuild build`.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { brotliCompress, gzip, constants } from 'node:zlib'
import { promisify } from 'node:util'

const brotliAsync = promisify(brotliCompress)
const gzipAsync = promisify(gzip)

const DIST = path.resolve(import.meta.dirname, '..', 'dist')
const COMPRESSIBLE = new Set(['.js', '.css', '.html', '.svg', '.json', '.txt', '.xml', '.ico'])
const MIN_SIZE = 1024

async function* walk(dir) {
	for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name)
		if (entry.isDirectory()) yield* walk(full)
		else yield full
	}
}

let files = 0
let saved = 0
for await (const file of walk(DIST)) {
	const ext = path.extname(file)
	if (!COMPRESSIBLE.has(ext)) continue
	const source = await fs.readFile(file)
	if (source.length < MIN_SIZE) continue
	const [br, gz] = await Promise.all([
		brotliAsync(source, {
			params: {
				[constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
				[constants.BROTLI_PARAM_SIZE_HINT]: source.length,
			},
		}),
		gzipAsync(source, { level: constants.Z_BEST_COMPRESSION }),
	])
	// Only keep siblings that are actually smaller than the original.
	if (br.length < source.length) await fs.writeFile(file + '.br', br)
	if (gz.length < source.length) await fs.writeFile(file + '.gz', gz)
	files++
	saved += source.length - Math.min(br.length, gz.length, source.length)
}
console.log(`precompress: ${files} files, ${(saved / 1024).toFixed(0)} KB saved at best encoding`)
