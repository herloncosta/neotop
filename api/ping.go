package main

import (
	"math"
	"net"
	"sync"
	"time"
)

// PingResult is one provider probe: mean TCP-connect latency ("ping") and
// its standard deviation ("jitter") over a few samples. TCP connect is used
// instead of ICMP so no privileges are needed and stdlib suffices.
type PingResult struct {
	Name     string  `json:"name"`
	Target   string  `json:"target"`
	PingMs   float64 `json:"pingMs"`
	JitterMs float64 `json:"jitterMs"`
	OK       bool    `json:"ok"`
}

var pingTargets = []struct{ name, addr string }{
	{"Google", "dns.google:443"},
	{"Cloudflare", "cloudflare-dns.com:443"},
	{"Azure", "azure.microsoft.com:443"},
	{"AWS", "aws.amazon.com:443"},
}

var pingState struct {
	mu      sync.RWMutex
	results []PingResult
}

func pingStats(samples []float64) (mean, jitter float64) {
	if len(samples) == 0 {
		return 0, 0
	}
	for _, s := range samples {
		mean += s
	}
	mean /= float64(len(samples))
	var v float64
	for _, s := range samples {
		v += (s - mean) * (s - mean)
	}
	return mean, math.Sqrt(v / float64(len(samples)))
}

func probePing() []PingResult {
	out := make([]PingResult, 0, len(pingTargets))
	dialer := net.Dialer{Timeout: 1500 * time.Millisecond}
	for _, t := range pingTargets {
		// Warm up DNS so resolution time does not pollute the first sample.
		if host, _, err := net.SplitHostPort(t.addr); err == nil {
			_, _ = net.LookupHost(host)
		}
		var samples []float64
		for i := 0; i < 3; i++ {
			start := time.Now()
			conn, err := dialer.Dial("tcp", t.addr)
			if err != nil {
				continue
			}
			samples = append(samples, float64(time.Since(start).Microseconds())/1000)
			conn.Close()
		}
		r := PingResult{Name: t.name, Target: t.addr}
		if len(samples) > 0 {
			r.PingMs, r.JitterMs = pingStats(samples)
			r.PingMs, r.JitterMs = round1(r.PingMs), round1(r.JitterMs)
			r.OK = true
		}
		out = append(out, r)
	}
	return out
}

func storePing(results []PingResult) {
	pingState.mu.Lock()
	pingState.results = results
	pingState.mu.Unlock()
}

func currentPing() []PingResult {
	pingState.mu.RLock()
	defer pingState.mu.RUnlock()
	if pingState.results == nil {
		return []PingResult{}
	}
	return append([]PingResult(nil), pingState.results...)
}

// pingLoop probes immediately and then every 10s, in the background, so the
// 1s snapshot never waits on the network.
func pingLoop() {
	for {
		storePing(probePing())
		time.Sleep(10 * time.Second)
	}
}
