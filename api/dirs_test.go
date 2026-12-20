package main

import (
	"os"
	"path/filepath"
	"testing"
)

func writeFile(t *testing.T, path string, n int) {
	t.Helper()
	if err := os.WriteFile(path, make([]byte, n), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestScanTopDirsDescendingFoldersOnly(t *testing.T) {
	root := t.TempDir()
	for _, d := range []string{"big", "small"} {
		if err := os.MkdirAll(filepath.Join(root, d, "sub"), 0o755); err != nil {
			t.Fatal(err)
		}
	}
	writeFile(t, filepath.Join(root, "big", "sub", "a.bin"), 64*1024)
	writeFile(t, filepath.Join(root, "small", "b.bin"), 1024)
	writeFile(t, filepath.Join(root, "loose.txt"), 2048)

	resp, err := scanTopDirs(root, 12)
	if err != nil {
		t.Fatal(err)
	}
	if len(resp.Dirs) != 2 {
		t.Fatalf("dirs = %v, want only the 2 folders (loose file excluded)", resp.Dirs)
	}
	if resp.Dirs[0].Path != filepath.Join(root, "big") || resp.Dirs[1].Path != filepath.Join(root, "small") {
		t.Fatalf("order = %v, want big before small (descending)", resp.Dirs)
	}
	if !(resp.Dirs[0].Size > resp.Dirs[1].Size && resp.Dirs[1].Size > 0) {
		t.Fatalf("sizes not descending/positive: %v", resp.Dirs)
	}
	if resp.Total < resp.Dirs[0].Size {
		t.Fatalf("total %d < biggest dir %d", resp.Total, resp.Dirs[0].Size)
	}
}

func TestAllowedRoot(t *testing.T) {
	if _, ok := allowedRoot("/"); !ok {
		t.Fatal("/ should be allowed")
	}
	if _, ok := allowedRoot("/etc"); ok {
		t.Fatal("/etc should not be allowed")
	}
	home, _ := os.UserHomeDir()
	if _, ok := allowedRoot(home); !ok {
		t.Fatal("home should be allowed")
	}
}
