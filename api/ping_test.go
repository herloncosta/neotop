package main

import "testing"

func TestPingStats(t *testing.T) {
	mean, jitter := pingStats([]float64{10, 20, 30})
	if mean != 20 {
		t.Fatalf("mean = %v, want 20", mean)
	}
	if want := 8.16515138991168; jitter < want-0.001 || jitter > want+0.001 {
		t.Fatalf("jitter = %v, want ~%v", jitter, want)
	}
	if m, j := pingStats(nil); m != 0 || j != 0 {
		t.Fatalf("empty stats = %v/%v, want 0/0", m, j)
	}
	if m, j := pingStats([]float64{7}); m != 7 || j != 0 {
		t.Fatalf("single sample = %v/%v, want 7/0", m, j)
	}
}
