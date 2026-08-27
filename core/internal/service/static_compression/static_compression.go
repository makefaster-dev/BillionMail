// Package static_compression serves precompressed (.br/.gz) siblings of static
// assets when the client supports them, so large JS/CSS payloads do not travel
// uncompressed. The siblings are produced at frontend build time.
package static_compression

import (
	"mime"
	"path/filepath"
	"strings"

	"billionmail-core/internal/service/public"

	"github.com/gogf/gf/v2/net/ghttp"
)

// compressible file extensions that may have precompressed siblings on disk
var compressibleExts = map[string]bool{
	".js":   true,
	".css":  true,
	".html": true,
	".svg":  true,
	".json": true,
	".txt":  true,
	".xml":  true,
	".ico":  true,
}

// SetImmutableCacheHeaders is a BeforeServe hook: build assets carry a content
// hash in their filename, so they can be cached for a year and never
// revalidated.
func SetImmutableCacheHeaders(r *ghttp.Request) {
	if r.Method != "GET" && r.Method != "HEAD" {
		return
	}

	if strings.HasPrefix(r.URL.Path, "/static/") {
		r.Response.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	}
}

// ServePrecompressed is a BeforeServe hook: when the request targets a static
// asset and a .br or .gz sibling exists, serve the sibling with the proper
// Content-Encoding instead of letting the default file server send it raw.
func ServePrecompressed(r *ghttp.Request) {
	if r.Method != "GET" && r.Method != "HEAD" {
		return
	}

	urlPath := r.URL.Path

	if !strings.HasPrefix(urlPath, "/static/") && urlPath != "/favicon.ico" {
		return
	}

	ext := filepath.Ext(urlPath)
	if !compressibleExts[ext] {
		return
	}

	// Resolve against the SPA dist root only; reject any path escapes.
	base := public.AbsPath("public/dist")
	local := filepath.Join(base, filepath.Clean("/"+urlPath))
	if !strings.HasPrefix(local, base+string(filepath.Separator)) {
		return
	}

	acceptEncoding := r.Header.Get("Accept-Encoding")

	for _, enc := range []struct{ name, suffix string }{
		{"br", ".br"},
		{"gzip", ".gz"},
	} {
		if !strings.Contains(acceptEncoding, enc.name) {
			continue
		}

		sibling := local + enc.suffix

		if !public.FileExists(sibling) {
			continue
		}

		if ctype := mime.TypeByExtension(ext); ctype != "" {
			r.Response.Header().Set("Content-Type", ctype)
		}
		r.Response.Header().Set("Content-Encoding", enc.name)
		r.Response.Header().Set("Vary", "Accept-Encoding")
		r.Response.ServeFile(sibling)
		r.ExitAll()
		return
	}
}
