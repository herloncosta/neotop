package main

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"syscall"
	"time"
)

// DirUsage is the disk usage (allocated blocks) of one top-level folder.
type DirUsage struct {
	Path string `json:"path"`
	Size uint64 `json:"size"`
}

// DirsResponse lists the largest top-level folders under Root, biggest first.
// Scanning runs in the background (it can take minutes): while a scan is in
// flight Scanning is true and Dirs holds the previous result, if any.
type DirsResponse struct {
	Root      string     `json:"root"`
	Total     uint64     `json:"total"`
	ScannedAt int64      `json:"scannedAt"`
	Scanning  bool       `json:"scanning"`
	Error     string     `json:"error,omitempty"`
	Dirs      []DirUsage `json:"dirs"`
}

// Pseudo-filesystems under / have no meaningful disk usage; never walk them.
var skipTopDirs = map[string]bool{"proc": true, "sys": true, "dev": true, "run": true}

const dirsCacheTTL = 10 * time.Minute

var dirsCache struct {
	mu          sync.Mutex
	at          time.Time
	root        string
	resp        DirsResponse
	scanningFor string // root currently being scanned in the background, "" if idle
}

// allowedRoot restricts ?root= to /, $HOME and the working directory, so the
// (unauthenticated, LAN-only) API cannot be used to probe arbitrary paths.
func allowedRoot(r string) (string, bool) {
	r = filepath.Clean(r)
	if r == "/" {
		return r, true
	}
	if home, err := os.UserHomeDir(); err == nil && r == home {
		return r, true
	}
	if cwd, err := os.Getwd(); err == nil && r == cwd {
		return r, true
	}
	return "", false
}

// getDirs never blocks on a scan: it returns the cached result (stale while
// rescanning) and kicks off a background scan when missing, stale or forced.
func getDirs(root string, force bool) DirsResponse {
	dirsCache.mu.Lock()
	defer dirsCache.mu.Unlock()

	cached := dirsCache.resp
	if dirsCache.root != root {
		cached = DirsResponse{Root: root, Dirs: []DirUsage{}}
	}
	if dirsCache.scanningFor == root {
		cached.Scanning = true
		return cached
	}
	if !force && dirsCache.root == root && time.Since(dirsCache.at) < dirsCacheTTL && cached.Dirs != nil {
		cached.Scanning = false
		return cached
	}
	dirsCache.scanningFor = root
	go scanAndStore(root)
	cached.Scanning = true
	return cached
}

func scanAndStore(root string) {
	resp, err := scanTopDirs(root, 12)
	if err != nil {
		resp = DirsResponse{Root: root, Dirs: []DirUsage{}, Error: err.Error()}
	}
	dirsCache.mu.Lock()
	dirsCache.scanningFor = ""
	dirsCache.at, dirsCache.root, dirsCache.resp = time.Now(), root, resp
	dirsCache.mu.Unlock()
}

func scanTopDirs(root string, limit int) (DirsResponse, error) {
	info, err := os.Stat(root)
	if err != nil {
		return DirsResponse{}, err
	}
	if !info.IsDir() {
		return DirsResponse{}, fmt.Errorf("%s nao e diretorio", root)
	}

	sizes := map[string]uint64{}
	isDir := map[string]bool{}
	var total uint64
	seenInode := map[[2]uint64]bool{}

	err = filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			if d != nil && d.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		rel, rerr := filepath.Rel(root, path)
		if rerr != nil || rel == "." {
			return nil
		}
		top := strings.Split(rel, string(os.PathSeparator))[0]
		if root == "/" && skipTopDirs[top] {
			if d.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		if !strings.Contains(rel, string(os.PathSeparator)) {
			isDir[top] = d.IsDir()
		}
		fi, ierr := d.Info()
		if ierr != nil {
			return nil
		}
		size := diskUsage(fi, seenInode)
		total += size
		if size > 0 {
			sizes[top] += size
		}
		return nil
	})
	if err != nil {
		return DirsResponse{}, err
	}

	dirs := make([]DirUsage, 0, len(sizes))
	for top, size := range sizes {
		if isDir[top] {
			dirs = append(dirs, DirUsage{Path: filepath.Join(root, top), Size: size})
		}
	}
	sort.Slice(dirs, func(i, j int) bool {
		if dirs[i].Size != dirs[j].Size {
			return dirs[i].Size > dirs[j].Size
		}
		return dirs[i].Path < dirs[j].Path
	})
	if len(dirs) > limit {
		dirs = dirs[:limit]
	}
	return DirsResponse{Root: root, Total: total, ScannedAt: time.Now().UnixMilli(), Dirs: dirs}, nil
}

// diskUsage returns allocated bytes (blocks*512, like du), falling back to the
// apparent size when blocks are not reported (e.g. tmpfs). Hard links are
// counted once, tracked via seen.
func diskUsage(info fs.FileInfo, seen map[[2]uint64]bool) uint64 {
	if st, ok := info.Sys().(*syscall.Stat_t); ok {
		if st.Nlink > 1 && info.Mode().IsRegular() {
			key := [2]uint64{uint64(st.Dev), st.Ino}
			if seen[key] {
				return 0
			}
			seen[key] = true
		}
		if st.Blocks > 0 {
			return uint64(st.Blocks) * 512
		}
	}
	return uint64(info.Size())
}
