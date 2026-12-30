package server

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Raeume verwaltet viele Runden auf einem Server. Jede Runde ist eine eigene Welt und hat einen kurzen Code.
// Wer den Code kennt, darf mitspielen.
type Raeume struct {
	e     Einstellungen
	mux   *http.ServeMux
	mu    sync.Mutex
	offen map[string]*raum
	alt   string // Code der Welt, die es vor den Runden auf diesem Server gab
	fehl  bremse // falsche Codes
	bau   bremse // neue Runden
	gast  map[string]int
	alle  int
	stopp chan struct{}
}
type raum struct {
	s     *Server
	gaste int
	leer  time.Time
}

const (
	zeichen   = "ABCDEFGHJKMNPQRSTUVWXYZ23456789" // ohne 0, O, 1, I und L
	maxRunden = 3000
	reserve   = 3 << 30 // so viel Platz bleibt auf der Platte frei, damit bestehende Welten weiter speichern koennen
)

// NeuRaeume oeffnet einen Server fuer viele Runden.
func NeuRaeume(e Einstellungen) (*Raeume, error) {
	if e.Max < 1 {
		e.Max = 8
	}
	if e.Log == nil {
		e.Log = func(string) {}
	}
	if err := os.MkdirAll(filepath.Join(e.Ordner, "runden"), 0o700); err != nil {
		return nil, err
	}
	seite, err := seiten(e.Dateien)
	if err != nil {
		return nil, err
	}
	r := &Raeume{e: e, mux: http.NewServeMux(), offen: map[string]*raum{}, gast: map[string]int{}, stopp: make(chan struct{}),
		fehl: bremse{max: 15, dauer: 10 * time.Minute}, bau: bremse{max: 12, dauer: time.Hour}}
	if _, err := os.Stat(filepath.Join(e.Ordner, "welt.json")); err == nil {
		if p, err := os.ReadFile(filepath.Join(e.Ordner, "passwort.txt")); err == nil {
			r.alt = glatt(string(p))
		}
	}
	r.mux.HandleFunc("/ws", r.verbinden)
	r.mux.HandleFunc("/runde", r.runde)
	r.mux.HandleFunc("/status", r.status)
	r.mux.Handle("/", seite)
	go r.takt()
	return r, nil
}

func (r *Raeume) ServeHTTP(w http.ResponseWriter, q *http.Request) { r.mux.ServeHTTP(w, q) }

// glatt macht aus "k7m 4px" oder "K7M-4PX" immer "K7M4PX".
func glatt(c string) string {
	return strings.Map(func(z rune) rune {
		if z >= 'A' && z <= 'Z' || z >= '0' && z <= '9' {
			return z
		}
		return -1
	}, strings.ToUpper(c))
}

// ort nennt den Ordner einer Runde, wenn es sie gibt.
func (r *Raeume) ort(code string) (string, bool) {
	if code == "" || len(code) > 40 {
		return "", false
	}
	if code == r.alt {
		return r.e.Ordner, true
	}
	d := filepath.Join(r.e.Ordner, "runden", code)
	i, err := os.Stat(d)
	return d, err == nil && i.IsDir()
}

func (r *Raeume) neueRunde(art *lobbyart) (string, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	l, err := os.ReadDir(filepath.Join(r.e.Ordner, "runden"))
	if err != nil {
		return "", err
	}
	if len(l) >= maxRunden {
		return "", errors.New("voll")
	}
	if p := frei(r.e.Ordner); p >= 0 && p < reserve {
		return "", errors.New("zu wenig Platz auf der Platte")
	}
	for {
		b := make([]byte, 6)
		_, _ = rand.Read(b)
		for i := range b {
			b[i] = zeichen[int(b[i])%len(zeichen)]
		}
		c := string(b)
		if _, da := r.ort(c); da {
			continue
		}
		d := filepath.Join(r.e.Ordner, "runden", c)
		if err := os.Mkdir(d, 0o700); err != nil || art == nil {
			return c, err
		}
		return c, art.sichere(d)
	}
}

// kopie legt eine neue Runde mit der Welt einer anderen an. Der Host der alten merkt davon nichts, Host der neuen wird, wer sie zuerst oeffnet.
func (r *Raeume) kopie(von, ich string) (string, error) {
	d, da := r.ort(von)
	if !da {
		return "", errKein
	}
	r.mu.Lock()
	a := r.offen[von]
	r.mu.Unlock()
	if a != nil {
		if err := a.s.speichern(); err != nil {
			return "", err
		}
	}
	b, err := os.ReadFile(filepath.Join(d, "welt.json"))
	if err != nil {
		return "", errKein
	}
	var w ablage
	if err := json.Unmarshal(b, &w); err != nil {
		return "", err
	}
	// Bei Spielen aus der Liste kennt jeder den Code. Kopieren darf sie nur, wer schon mitgespielt hat.
	if l, err := liesArt(d); err != nil {
		return "", err
	} else if l.Art != "" || l.gesperrt(ich) {
		var m map[string]json.RawMessage
		_ = json.Unmarshal(w.Leute, &m)
		if ich == "" || l.gesperrt(ich) || ich != w.Wirt && m[ich] == nil {
			return "", errKein
		}
	}
	w.Wirt = ""
	if b, err = json.Marshal(w); err != nil {
		return "", err
	}
	c, err := r.neueRunde(nil)
	if err != nil {
		return "", err
	}
	return c, schreibe(filepath.Join(r.e.Ordner, "runden", c, "welt.json"), b)
}

var errKein = errors.New("diesen Code gibt es nicht")

// runde legt eine neue Runde an (POST, mit ?kopie= aus einer anderen) oder sagt, ob es einen Code gibt (GET ?code=).
func (r *Raeume) runde(w http.ResponseWriter, q *http.Request) {
	ip := herkunft(q)
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	sag := func(n int, m map[string]string) { w.WriteHeader(n); _ = json.NewEncoder(w).Encode(m) }
	if g := r.darf(ip, passwortAus(q)); g != "" {
		sag(http.StatusForbidden, map[string]string{"fehler": g})
		return
	}
	switch q.Method {
	case http.MethodPost:
		if q.Header.Get("X-Demiurge") == "" { // fremde Webseiten koennen diese Zeile nicht mitschicken
			sag(http.StatusForbidden, map[string]string{"fehler": "fremd"})
			return
		}
		if r.bau.zu(ip) {
			sag(http.StatusTooManyRequests, map[string]string{"fehler": "warten"})
			return
		}
		var c string
		var err error
		if von := q.URL.Query().Get("kopie"); von != "" {
			if r.fehl.zu(ip) {
				sag(http.StatusTooManyRequests, map[string]string{"fehler": "warten"})
				return
			}
			if c, err = r.kopie(glatt(von), kurz(q.Header.Get("X-Demiurge-Ich"), 64)); errors.Is(err, errKein) {
				r.fehl.mehr(ip)
				sag(http.StatusNotFound, map[string]string{"fehler": "falsch"})
				return
			}
		} else {
			var f struct{ Art, Name, Pass string }
			var l *lobbyart
			if json.NewDecoder(http.MaxBytesReader(w, q.Body, 4096)).Decode(&f) == nil && f.Art != "" {
				if l = new(lobbyart); !l.setze(f.Art, f.Name, f.Pass) {
					sag(http.StatusBadRequest, map[string]string{"fehler": "lpasswort"})
					return
				}
			}
			c, err = r.neueRunde(l)
		}
		if err != nil {
			r.e.Log("Neue Runde ging nicht: " + err.Error())
			sag(http.StatusServiceUnavailable, map[string]string{"fehler": "voll"})
			return
		}
		r.bau.mehr(ip)
		r.e.Log("Neue Runde angelegt")
		sag(http.StatusOK, map[string]string{"code": c})
	case http.MethodGet:
		c := glatt(q.URL.Query().Get("code"))
		if r.fehl.zu(ip) {
			sag(http.StatusTooManyRequests, map[string]string{"fehler": "warten"})
			return
		}
		d, da := r.ort(c)
		if !da {
			r.fehl.mehr(ip)
			sag(http.StatusNotFound, map[string]string{"fehler": "falsch"})
			return
		}
		m := map[string]string{"code": c}
		if l, _ := liesArt(d); l.Art == "p" {
			m["privat"] = "1"
		}
		sag(http.StatusOK, m)
	default:
		sag(http.StatusMethodNotAllowed, map[string]string{"fehler": "falsch"})
	}
}

func (r *Raeume) verbinden(w http.ResponseWriter, q *http.Request) {
	ip := herkunft(q)
	r.mu.Lock()
	if r.alle >= 600 || r.gast[ip] >= 24 {
		r.mu.Unlock()
		http.Error(w, "zu viele Verbindungen", http.StatusServiceUnavailable)
		return
	}
	r.alle++
	r.gast[ip]++
	r.mu.Unlock()
	defer func() {
		r.mu.Lock()
		r.alle--
		if r.gast[ip]--; r.gast[ip] < 1 {
			delete(r.gast, ip)
		}
		r.mu.Unlock()
	}()
	empfange(w, q, true, func(ip string, b *botschaft) (*Server, func(), string) {
		if r.fehl.zu(ip) {
			return nil, nil, "warten"
		}
		if g := r.darf(ip, b.SPass); g != "" {
			return nil, nil, g
		}
		c := glatt(b.Pass)
		if c == "" {
			return nil, nil, "passwort"
		}
		r.mu.Lock()
		defer r.mu.Unlock()
		a := r.offen[c]
		if a == nil {
			d, da := r.ort(c)
			if !da {
				r.fehl.mehr(ip)
				return nil, nil, "falsch"
			}
			s, err := Neu(Einstellungen{Dateien: r.e.Dateien, Ordner: d, Max: r.e.Max, Log: r.e.Log, Code: c})
			if err != nil {
				r.e.Log("Runde laesst sich nicht oeffnen: " + err.Error())
				return nil, nil, "kaputt"
			}
			a = &raum{s: s}
			r.offen[c] = a
		}
		switch g := a.s.einlass(b.Ich, ip, b.LPass); g {
		case "":
		case "lfalsch":
			r.fehl.mehr(ip)
			fallthrough
		default:
			return nil, nil, g
		}
		a.gaste++
		return a.s, func() {
			r.mu.Lock()
			a.gaste--
			a.leer = time.Now()
			r.mu.Unlock()
		}, ""
	})
}

func (r *Raeume) takt() {
	t := time.NewTicker(30 * time.Second)
	defer t.Stop()
	for {
		select {
		case <-r.stopp:
			return
		case <-t.C:
			r.raeumAuf(2*time.Minute, 24*time.Hour)
		}
	}
}

// raeumAuf schliesst Runden, in denen niemand mehr ist, und entfernt angelegte Runden, in denen nie eine Welt entstand.
func (r *Raeume) raeumAuf(ruhe, unbenutzt time.Duration) {
	r.fehl.putze()
	r.bau.putze()
	r.mu.Lock()
	defer r.mu.Unlock()
	for c, a := range r.offen {
		if a.gaste == 0 && time.Since(a.leer) > ruhe {
			if err := a.s.Schluss(); err != nil {
				r.e.Log("Speichern ging nicht: " + err.Error())
				continue
			}
			delete(r.offen, c)
		}
	}
	l, _ := os.ReadDir(filepath.Join(r.e.Ordner, "runden"))
	for _, e := range l {
		d := filepath.Join(r.e.Ordner, "runden", e.Name())
		if _, err := os.Stat(filepath.Join(d, "welt.json")); r.offen[e.Name()] != nil || !errors.Is(err, os.ErrNotExist) {
			continue
		}
		if i, err := e.Info(); err == nil && time.Since(i.ModTime()) > unbenutzt { // nur Ordner ohne Welt, Remove loescht nichts mit Inhalt
			_ = os.Remove(filepath.Join(d, "sicherung"))
			_ = os.Remove(filepath.Join(d, rundeDatei))
			_ = os.Remove(d)
		}
	}
}

// Schluss speichert alle Runden.
func (r *Raeume) Schluss() error {
	r.mu.Lock()
	defer r.mu.Unlock()
	select {
	case <-r.stopp:
		return nil
	default:
	}
	close(r.stopp)
	var f error
	for _, a := range r.offen {
		f = errors.Join(f, a.s.Schluss())
	}
	return f
}
