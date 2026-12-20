package main

import (
	"bufio"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

type Host struct {
	Hostname string `json:"hostname"`
	OS       string `json:"os"`
	Arch     string `json:"arch"`
}

type CPU struct {
	Brand   string    `json:"brand"`
	Cores   int       `json:"cores"`
	Load    float64   `json:"load"`
	PerCore []float64 `json:"perCore"`
}

type Mem struct {
	Total     uint64  `json:"total"`
	Used      uint64  `json:"used"`
	Free      uint64  `json:"free"`
	Available uint64  `json:"available"`
	SwapTotal uint64  `json:"swapTotal"`
	SwapUsed  uint64  `json:"swapUsed"`
	Pct       float64 `json:"pct"`
}

type Disk struct {
	Mount     string  `json:"mount"`
	FS        string  `json:"fs"`
	Type      string  `json:"type"`
	Size      uint64  `json:"size"`
	Used      uint64  `json:"used"`
	Available uint64  `json:"available"`
	Pct       float64 `json:"pct"`
}

type NetInterface struct {
	Name    string `json:"name"`
	RxBps   uint64 `json:"rxBps"`
	TxBps   uint64 `json:"txBps"`
	RxBytes uint64 `json:"rxBytes"`
	TxBytes uint64 `json:"txBytes"`
}

type Network struct {
	RxBps      uint64         `json:"rxBps"`
	TxBps      uint64         `json:"txBps"`
	RxBytes    uint64         `json:"rxBytes"`
	TxBytes    uint64         `json:"txBytes"`
	Interfaces []NetInterface `json:"interfaces"`
	Ping       []PingResult   `json:"ping"`
}

type Process struct {
	PID   int     `json:"pid"`
	PPID  int     `json:"ppid"`
	Name  string  `json:"name"`
	State string  `json:"state"`
	CPU   float64 `json:"cpu"`
	Mem   float64 `json:"mem"`
}

type ProcessCounts struct {
	All      int `json:"all"`
	Running  int `json:"running"`
	Sleeping int `json:"sleeping"`
	Blocked  int `json:"blocked"`
}

type Snapshot struct {
	TS            int64         `json:"ts"`
	Host          Host          `json:"host"`
	CPU           CPU           `json:"cpu"`
	Mem           Mem           `json:"mem"`
	LoadAvg       []float64     `json:"loadAvg"`
	UptimeSec     int64         `json:"uptimeSec"`
	Disks         []Disk        `json:"disks"`
	Network       Network       `json:"network"`
	Processes     []Process     `json:"processes"`
	ProcessCounts ProcessCounts `json:"processCounts"`
}

func round1(v float64) float64 { return math.Round(v*10) / 10 }

type cpuTicks struct {
	Total uint64
	Idle  uint64
}

type procKey struct {
	pid   int
	start uint64
}

type procSample struct {
	ticks uint64
}

type rawProc struct {
	proc      Process
	key       procKey
	ticks     uint64
	stateCode string
}

// Sampler keeps the previous /proc/stat sample so CPU% is a delta rate
// (like top/htop), instead of an average since boot.
type Sampler struct {
	mu        sync.Mutex
	prevCPU   cpuTicks
	prevCore  []cpuTicks
	prevProc  map[procKey]procSample
	prevNet   map[string][2]uint64
	prevNetAt time.Time
	hasPrev   bool
	numCPU    int
}

func NewSampler() *Sampler {
	return &Sampler{prevProc: map[procKey]procSample{}, numCPU: runtime.NumCPU()}
}

func parseCPUStat(data string) (cpuTicks, []cpuTicks, error) {
	var total cpuTicks
	var perCore []cpuTicks
	sc := bufio.NewScanner(strings.NewReader(data))
	for sc.Scan() {
		line := sc.Text()
		fields := strings.Fields(line)
		if len(fields) < 5 || !strings.HasPrefix(fields[0], "cpu") {
			continue
		}
		nums := make([]uint64, 0, len(fields)-1)
		for _, f := range fields[1:] {
			n, err := strconv.ParseUint(f, 10, 64)
			if err != nil {
				break
			}
			nums = append(nums, n)
		}
		if len(nums) < 4 {
			continue
		}
		// user nice system idle iowait irq softirq steal (guests already in user/nice)
		var t cpuTicks
		for _, n := range nums[:min(8, len(nums))] {
			t.Total += n
		}
		t.Idle = nums[3] + nums[4]
		if fields[0] == "cpu" {
			total = t
		} else {
			perCore = append(perCore, t)
		}
	}
	if total.Total == 0 {
		return total, perCore, fmt.Errorf("cpu line not found in /proc/stat")
	}
	return total, perCore, nil
}

func (s *Sampler) Snapshot() (Snapshot, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	cpuNow, coreNow, err := readCPUStat()
	if err != nil {
		return Snapshot{}, err
	}

	// First call: take a short-interval sample so CPU% is meaningful immediately.
	if !s.hasPrev {
		s.prevCPU, s.prevCore = cpuNow, coreNow
		s.primeProcesses()
		time.Sleep(120 * time.Millisecond)
		cpuNow, coreNow, err = readCPUStat()
		if err != nil {
			return Snapshot{}, err
		}
	}

	load := cpuPct(s.prevCPU, cpuNow)
	perCore := make([]float64, min(len(s.prevCore), len(coreNow)))
	for i := range perCore {
		perCore[i] = cpuPct(s.prevCore[i], coreNow[i])
	}

	raw, counts := readProcesses()
	procs := make([]Process, 0, len(raw))
	nextProc := make(map[procKey]procSample, len(raw))
	globalDelta := int64(cpuNow.Total) - int64(s.prevCPU.Total)
	memTotal := memInfoTotal()

	for _, rp := range raw {
		p := rp.proc
		nextProc[rp.key] = procSample{ticks: rp.ticks}
		if prev, ok := s.prevProc[rp.key]; ok && globalDelta > 0 {
			p.CPU = round1(float64(int64(rp.ticks)-int64(prev.ticks)) / float64(globalDelta) * float64(s.numCPU) * 100)
			if p.CPU < 0 {
				p.CPU = 0
			}
		}
		if memTotal > 0 {
			p.Mem = round1(float64(rp.proc.Mem) / float64(memTotal) * 100)
		}
		procs = append(procs, p)
	}

	s.prevCPU, s.prevCore, s.prevProc, s.hasPrev = cpuNow, coreNow, nextProc, true

	nowNet := readNetDev()
	network := networkRates(s.prevNet, nowNet, time.Since(s.prevNetAt).Seconds())
	network.Ping = currentPing()
	s.prevNet, s.prevNetAt = nowNet, time.Now()

	return Snapshot{
		TS:            time.Now().UnixMilli(),
		Host:          readHost(),
		CPU:           CPU{Brand: cpuBrand(), Cores: s.numCPU, Load: load, PerCore: perCore},
		Mem:           readMem(),
		LoadAvg:       readLoadAvg(),
		UptimeSec:     readUptime(),
		Disks:         readDisks(),
		Network:       network,
		Processes:     topProcesses(procs, 15),
		ProcessCounts: counts,
	}, nil
}

func (s *Sampler) primeProcesses() {
	raw, _ := readProcesses()
	s.prevProc = make(map[procKey]procSample, len(raw))
	for _, rp := range raw {
		s.prevProc[rp.key] = procSample{ticks: rp.ticks}
	}
}

func cpuPct(prev, now cpuTicks) float64 {
	totalDelta := int64(now.Total) - int64(prev.Total)
	if totalDelta <= 0 {
		return 0
	}
	idleDelta := int64(now.Idle) - int64(prev.Idle)
	pct := float64(totalDelta-idleDelta) / float64(totalDelta) * 100
	if pct < 0 {
		return 0
	}
	if pct > 100 {
		return 100
	}
	return round1(pct)
}

func topProcesses(list []Process, limit int) []Process {
	out := append([]Process(nil), list...)
	sort.Slice(out, func(i, j int) bool { return out[i].CPU > out[j].CPU })
	if len(out) > limit {
		out = out[:limit]
	}
	return out
}

func readCPUStat() (cpuTicks, []cpuTicks, error) {
	b, err := os.ReadFile("/proc/stat")
	if err != nil {
		return cpuTicks{}, nil, err
	}
	return parseCPUStat(string(b))
}

type procStat struct {
	pid       int
	name      string
	state     string
	ppid      int
	utime     uint64
	stime     uint64
	starttime uint64
}

func parseProcStat(data string) (procStat, error) {
	open := strings.Index(data, "(")
	closeIdx := strings.LastIndex(data, ")")
	if open < 0 || closeIdx < 0 || closeIdx < open {
		return procStat{}, fmt.Errorf("malformed stat")
	}
	pid, err := strconv.Atoi(strings.TrimSpace(data[:open]))
	if err != nil {
		return procStat{}, err
	}
	// Fields after comm start at field 3 (state).
	f := strings.Fields(data[closeIdx+1:])
	if len(f) < 20 {
		return procStat{}, fmt.Errorf("short stat")
	}
	ppid, _ := strconv.Atoi(f[1])
	utime, _ := strconv.ParseUint(f[11], 10, 64)
	stime, _ := strconv.ParseUint(f[12], 10, 64)
	start, _ := strconv.ParseUint(f[19], 10, 64)
	return procStat{pid: pid, name: data[open+1 : closeIdx], state: f[0], ppid: ppid, utime: utime, stime: stime, starttime: start}, nil
}

var stateNames = map[string]string{
	"R": "running", "S": "sleeping", "D": "blocked", "Z": "zombie",
	"T": "stopped", "t": "tracing stop", "W": "paging", "X": "dead", "I": "idle",
}

func readProcesses() ([]rawProc, ProcessCounts) {
	entries, err := os.ReadDir("/proc")
	if err != nil {
		return nil, ProcessCounts{}
	}
	page := uint64(os.Getpagesize())
	var out []rawProc
	var counts ProcessCounts

	for _, e := range entries {
		pid, err := strconv.Atoi(e.Name())
		if err != nil {
			continue
		}
		base := filepath.Join("/proc", e.Name())
		b, err := os.ReadFile(filepath.Join(base, "stat"))
		if err != nil {
			continue
		}
		st, err := parseProcStat(string(b))
		if err != nil {
			continue
		}
		var rssBytes uint64
		if sb, err := os.ReadFile(filepath.Join(base, "statm")); err == nil {
			if f := strings.Fields(string(sb)); len(f) >= 2 {
				if pages, err := strconv.ParseUint(f[1], 10, 64); err == nil {
					rssBytes = pages * page
				}
			}
		}
		state := stateNames[st.state]
		if state == "" {
			state = st.state
		}
		counts.All++
		switch st.state {
		case "R":
			counts.Running++
		case "S", "I":
			counts.Sleeping++
		case "D":
			counts.Blocked++
		}
		out = append(out, rawProc{
			key:       procKey{pid: pid, start: st.starttime},
			ticks:     st.utime + st.stime,
			stateCode: st.state,
			proc: Process{
				PID: pid, PPID: st.ppid, Name: st.name,
				State: state,
				Mem:   float64(rssBytes), // temporarily bytes; converted in Snapshot
			},
		})
	}
	return out, counts
}

func parseMemInfo(data string) map[string]uint64 {
	m := map[string]uint64{}
	sc := bufio.NewScanner(strings.NewReader(data))
	for sc.Scan() {
		f := strings.Fields(sc.Text())
		if len(f) >= 2 {
			if n, err := strconv.ParseUint(f[1], 10, 64); err == nil {
				m[strings.TrimSuffix(f[0], ":")] = n * 1024 // kB -> bytes
			}
		}
	}
	return m
}

var cachedMem map[string]uint64

func memInfo() map[string]uint64 {
	if cachedMem != nil {
		return cachedMem
	}
	b, err := os.ReadFile("/proc/meminfo")
	if err != nil {
		b = []byte{}
	}
	cachedMem = parseMemInfo(string(b))
	return cachedMem
}

func memInfoTotal() uint64 { return memInfo()["MemTotal"] }

func readMem() Mem {
	b, _ := os.ReadFile("/proc/meminfo")
	m := parseMemInfo(string(b))
	cachedMem = m
	total := m["MemTotal"]
	used := int64(total) - int64(m["MemFree"]) - int64(m["Buffers"]) - int64(m["Cached"]) - int64(m["SReclaimable"]) + int64(m["Shmem"])
	if used < 0 {
		used = 0
	}
	swapUsed := int64(m["SwapTotal"]) - int64(m["SwapFree"])
	if swapUsed < 0 {
		swapUsed = 0
	}
	mem := Mem{
		Total: total, Used: uint64(used), Free: m["MemFree"], Available: m["MemAvailable"],
		SwapTotal: m["SwapTotal"], SwapUsed: uint64(swapUsed),
	}
	if total > 0 {
		mem.Pct = round1(float64(mem.Used) / float64(total) * 100)
	}
	return mem
}

func readLoadAvg() []float64 {
	b, err := os.ReadFile("/proc/loadavg")
	if err != nil {
		return []float64{0, 0, 0}
	}
	f := strings.Fields(string(b))
	out := []float64{0, 0, 0}
	for i := 0; i < 3 && i < len(f); i++ {
		out[i], _ = strconv.ParseFloat(f[i], 64)
		out[i] = round1(out[i])
	}
	return out
}

func readUptime() int64 {
	b, err := os.ReadFile("/proc/uptime")
	if err != nil {
		return 0
	}
	f := strings.Fields(string(b))
	if len(f) == 0 {
		return 0
	}
	v, _ := strconv.ParseFloat(f[0], 64)
	return int64(v)
}

func cpuBrand() string {
	b, err := os.ReadFile("/proc/cpuinfo")
	if err != nil {
		return runtime.GOARCH
	}
	sc := bufio.NewScanner(strings.NewReader(string(b)))
	for sc.Scan() {
		line := sc.Text()
		if strings.HasPrefix(line, "model name") {
			if parts := strings.SplitN(line, ":", 2); len(parts) == 2 {
				return strings.TrimSpace(parts[1])
			}
		}
	}
	return runtime.GOARCH
}

func readHost() Host {
	hostname, _ := os.Hostname()
	osName := runtime.GOOS
	var uname syscall.Utsname
	kernel := ""
	if err := syscall.Uname(&uname); err == nil {
		kernel = utsToString(uname.Release)
	}
	if b, err := os.ReadFile("/etc/os-release"); err == nil {
		sc := bufio.NewScanner(strings.NewReader(string(b)))
		for sc.Scan() {
			line := sc.Text()
			if strings.HasPrefix(line, "PRETTY_NAME=") {
				osName = strings.Trim(strings.TrimPrefix(line, "PRETTY_NAME="), `"`)
				break
			}
		}
	}
	if kernel != "" {
		osName = strings.TrimSpace(osName + " " + kernel)
	}
	return Host{Hostname: hostname, OS: osName, Arch: runtime.GOARCH}
}

func utsToString(b [65]int8) string {
	var sb strings.Builder
	for _, c := range b {
		if c == 0 {
			break
		}
		sb.WriteByte(byte(c))
	}
	return sb.String()
}

var skipFS = map[string]bool{
	"proc": true, "sysfs": true, "devtmpfs": true, "tmpfs": true, "devpts": true,
	"mqueue": true, "cgroup": true, "cgroup2": true, "securityfs": true, "pstore": true,
	"bpf": true, "tracefs": true, "debugfs": true, "configfs": true, "fusectl": true,
	"hugetlbfs": true, "rpc_pipefs": true, "squashfs": true, "autofs": true, "binfmt_misc": true,
}

// parseNetDev parses /proc/net/dev into iface -> {rxBytes, txBytes}.
func parseNetDev(data string) map[string][2]uint64 {
	out := map[string][2]uint64{}
	sc := bufio.NewScanner(strings.NewReader(data))
	for sc.Scan() {
		line := sc.Text()
		idx := strings.Index(line, ":")
		if idx < 0 {
			continue
		}
		f := strings.Fields(line[idx+1:])
		if len(f) < 9 {
			continue
		}
		rx, err1 := strconv.ParseUint(f[0], 10, 64)
		tx, err2 := strconv.ParseUint(f[8], 10, 64)
		if err1 != nil || err2 != nil {
			continue
		}
		out[strings.TrimSpace(line[:idx])] = [2]uint64{rx, tx}
	}
	return out
}

func readNetDev() map[string][2]uint64 {
	b, _ := os.ReadFile("/proc/net/dev")
	return parseNetDev(string(b))
}

// networkRates turns byte counters into per-second rates over dt (the
// interval since the previous snapshot, like CPU%). Loopback is excluded;
// a decreased counter (reset/replug) counts as starting from zero.
func networkRates(prev, now map[string][2]uint64, dt float64) Network {
	net := Network{Interfaces: []NetInterface{}}
	delta := func(p, c uint64) uint64 {
		if c >= p {
			return c - p
		}
		return c
	}
	for name, cur := range now {
		if name == "lo" {
			continue
		}
		iface := NetInterface{Name: name, RxBytes: cur[0], TxBytes: cur[1]}
		if p, ok := prev[name]; ok && dt > 0 {
			iface.RxBps = uint64(float64(delta(p[0], cur[0])) / dt)
			iface.TxBps = uint64(float64(delta(p[1], cur[1])) / dt)
		}
		net.RxBps += iface.RxBps
		net.TxBps += iface.TxBps
		net.RxBytes += cur[0]
		net.TxBytes += cur[1]
		net.Interfaces = append(net.Interfaces, iface)
	}
	sort.Slice(net.Interfaces, func(i, j int) bool {
		ti, tj := net.Interfaces[i].RxBps+net.Interfaces[i].TxBps, net.Interfaces[j].RxBps+net.Interfaces[j].TxBps
		if ti != tj {
			return ti > tj
		}
		return net.Interfaces[i].Name < net.Interfaces[j].Name
	})
	return net
}

func readDisks() []Disk {
	b, err := os.ReadFile("/proc/mounts")
	if err != nil {
		return nil
	}
	seen := map[string]bool{}
	var disks []Disk
	sc := bufio.NewScanner(strings.NewReader(string(b)))
	for sc.Scan() {
		f := strings.Fields(sc.Text())
		if len(f) < 3 {
			continue
		}
		device, mount, fstype := f[0], unescapeMount(f[1]), f[2]
		if skipFS[fstype] || seen[mount] {
			continue
		}
		if fstype == "overlay" && mount != "/" {
			continue
		}
		if strings.HasPrefix(mount, "/snap/") {
			continue
		}
		var stat syscall.Statfs_t
		if err := syscall.Statfs(mount, &stat); err != nil {
			continue
		}
		seen[mount] = true
		bs := uint64(stat.Bsize)
		size := stat.Blocks * bs
		used := (stat.Blocks - stat.Bfree) * bs
		d := Disk{Mount: mount, FS: device, Type: fstype, Size: size, Used: used, Available: stat.Bavail * bs}
		if size > 0 {
			d.Pct = round1(float64(used) / float64(size) * 100)
		}
		disks = append(disks, d)
	}
	sort.Slice(disks, func(i, j int) bool { return disks[i].Mount < disks[j].Mount })
	return disks
}

func unescapeMount(s string) string {
	r := strings.NewReplacer(`\040`, " ", `\011`, "\t", `\012`, "\n", `\134`, `\`)
	return r.Replace(s)
}
