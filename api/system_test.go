package main

import "testing"

func TestParseProcStat(t *testing.T) {
	// comm with spaces/parens: fields are counted after the last ')'
	line := "123 (my (proc) name) S 1 123 123 0 -1 4194304 100 0 0 0 25 5 0 0 20 0 3 0 98765 1000000 500 0 0 0 0 0 0 0 0 0 17 0 0 0 0 0 0"
	st, err := parseProcStat(line)
	if err != nil {
		t.Fatal(err)
	}
	if st.pid != 123 || st.name != "my (proc) name" || st.state != "S" || st.ppid != 1 {
		t.Fatalf("unexpected stat: %+v", st)
	}
	if st.utime != 25 || st.stime != 5 || st.starttime != 98765 {
		t.Fatalf("unexpected ticks: %+v", st)
	}
}

func TestTopProcesses(t *testing.T) {
	in := []Process{{PID: 1, CPU: 1.24}, {PID: 2, CPU: 9.96}, {PID: 3, CPU: 5.5}}
	out := topProcesses(in, 2)
	if len(out) != 2 || out[0].PID != 2 || out[1].PID != 3 {
		t.Fatalf("unexpected order: %+v", out)
	}
}

func TestParseMemInfo(t *testing.T) {
	m := parseMemInfo("MemTotal:       1000 kB\nMemFree:         100 kB\nBuffers:          50 kB\nCached:          200 kB\nSwapTotal:       500 kB\n")
	if m["MemTotal"] != 1000*1024 || m["SwapTotal"] != 500*1024 {
		t.Fatalf("unexpected meminfo: %+v", m)
	}
}

func TestParseCPUStat(t *testing.T) {
	data := "cpu  100 0 100 800 0 0 0 0 0 0\ncpu0 50 0 50 400 0 0 0 0 0 0\ncpu1 50 0 50 400 0 0 0 0 0 0\n"
	total, cores, err := parseCPUStat(data)
	if err != nil {
		t.Fatal(err)
	}
	if total.Total != 1000 || total.Idle != 800 || len(cores) != 2 {
		t.Fatalf("unexpected cpu stat: %+v cores=%+v", total, cores)
	}
	if got := cpuPct(cpuTicks{Total: 1000, Idle: 800}, cpuTicks{Total: 2000, Idle: 1500}); got != 30 {
		t.Fatalf("cpuPct = %v, want 30", got)
	}
}
