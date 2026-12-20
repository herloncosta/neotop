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

func TestNetworkRates(t *testing.T) {
	data := "Inter-|   Receive                                                |  Transmit\n" +
		" face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop fifo colls carrier compressed\n" +
		"    lo: 1000 10 0 0 0 0 0 0 1000 10 0 0 0 0 0 0\n" +
		"  eth0: 3000 30 0 0 0 0 0 0 5000 50 0 0 0 0 0 0\n"
	now := parseNetDev(data)
	if now["eth0"] != [2]uint64{3000, 5000} {
		t.Fatalf("parseNetDev eth0 = %v", now["eth0"])
	}
	net := networkRates(map[string][2]uint64{"eth0": {1000, 1000}, "lo": {0, 0}}, now, 2.0)
	if len(net.Interfaces) != 1 || net.Interfaces[0].Name != "eth0" {
		t.Fatalf("interfaces = %+v, want only eth0 (lo excluded)", net.Interfaces)
	}
	if net.RxBps != 1000 || net.TxBps != 2000 {
		t.Fatalf("rates rx=%d tx=%d, want 1000/2000 B/s over 2s", net.RxBps, net.TxBps)
	}
	// Counter reset (unplug/replug): decreased counter counts from zero.
	net = networkRates(map[string][2]uint64{"eth0": {9000, 9000}}, now, 1.0)
	if net.RxBps != 3000 || net.TxBps != 5000 {
		t.Fatalf("reset rates rx=%d tx=%d, want 3000/5000", net.RxBps, net.TxBps)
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
