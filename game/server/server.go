// Package server haelt eine gemeinsame Spielwelt, liefert das Spiel aus und verteilt Aenderungen an alle Mitspieler.
//
// Gerechnet wird in den Spielen selbst: Wer etwas aendert, schickt nur die Aenderung (siehe js/netz.js). Der Server ist die
// einzige Stelle mit fester Reihenfolge. Er wendet alles nacheinander an, speichert und sagt allen das Ergebnis.
package server

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/coder/websocket"
)

// Einstellungen fuer Neu.
type Einstellungen struct {
	Dateien  fs.FS        // das Spiel (index.html, js, ...)
	Ordner   string       // hier liegen Welt und Sicherungen
	Passwort string       // leer: jeder darf rein. Bei Raeume gilt es fuer den ganzen Server, zusaetzlich zum Code der Runde
	Max      int          // hoechstens so viele Mitspieler
	Log      func(string) // Meldungen fuer den Betreiber
	Code     string       // so heisst die Runde, wenn es mehrere gibt (siehe Raeume)
}

type spieler struct {
	id, eintritt      int
	n, h, karte, ich  string
	ip                string
	sicht, da         bool
	fertig            bool // hat in der Lobby Name und Aussehen abgegeben
	lahm              bool // schwacher Rechner, soll nicht auch noch fuer die anderen rechnen
	aus               chan []byte
	schluss           context.CancelFunc
	konto             float64
	zuletzt, gemeldet time.Time
	tat               time.Time // letzte Aenderung an der Lobby
}

// Server ist ein http.Handler.
type Server struct {
	e       Einstellungen
	mux     *http.ServeMux
	mu      sync.Mutex
	welt    map[string]any
	leute   map[string]any // Eigenes je Mitspieler: Name, Aussehen, Ort, gezeigte Hilfen
	nr      int            // zaehlt Verbindungen, daraus entstehen eindeutige Kennungen im Spiel
	schritt int
	ende    time.Time // seit wann niemand mehr da ist
	da      map[int]*spieler
	leiter  int
	wirt    string    // Kennung des Hosts, nur in Runden mit Code: Ohne ihn spielt hier niemand
	wirtWeg time.Time // seit wann er fehlt, solange die anderen auf ihn warten
	art     lobbyart
	ausIP   map[string]bool // Adressen der Hinausgeworfenen, bis die Runde zugeht
	start   int             // dieser Mitspieler legt gerade die Welt an
	seit    time.Time       // seit wann
	neu     bool            // ungespeicherte Aenderungen
	fehl    bremse
	dick    bool // zu gross geworden, nimmt nichts mehr an
	stopp   chan struct{}
	datei   sync.Mutex
}
type versuch struct {
	n   int
	bis time.Time
}
type ablage struct {
	V     int             `json:"v"`
	Nr    int             `json:"nr"`
	Ende  int64           `json:"ende"`
	Welt  json.RawMessage `json:"welt"`
	Leute json.RawMessage `json:"leute"`
	Wirt  string          `json:"wirt,omitempty"`
}

// Neu laedt die Welt aus dem Ordner oder beginnt leer.
func Neu(e Einstellungen) (*Server, error) {
	if e.Max < 1 {
		e.Max = 8
	}
	if e.Log == nil {
		e.Log = func(string) {}
	}
	if err := os.MkdirAll(filepath.Join(e.Ordner, "sicherung"), 0o700); err != nil {
		return nil, err
	}
	s := &Server{e: e, mux: http.NewServeMux(), leute: map[string]any{}, da: map[int]*spieler{}, fehl: bremse{max: 8, dauer: 10 * time.Minute}, stopp: make(chan struct{})}
	if err := s.laden(); err != nil {
		return nil, err
	}
	if e.Code != "" {
		var err error
		if s.art, err = liesArt(e.Ordner); err != nil {
			return nil, err
		}
	}
	seite, err := seiten(e.Dateien)
	if err != nil {
		return nil, err
	}
	s.mux.HandleFunc("/ws", s.verbinden)
	s.mux.HandleFunc("/status", s.status)
	s.mux.Handle("/", seite)
	go s.takt()
	return s, nil
}

// seiten liefert das Spiel aus und sagt ihm dabei, dass es von einem Server kommt.
func seiten(spiel fs.FS) (http.Handler, error) {
	index, err := fs.ReadFile(spiel, "index.html")
	if err != nil {
		return nil, err
	}
	marke := []byte(`<script src="addons/liste.js">`)
	if !bytes.Contains(index, marke) {
		return nil, errors.New("index.html passt nicht zum Server")
	}
	index = bytes.Replace(index, marke, append([]byte("<script>window.MEHRSPIELER=1</script>\n"), marke...), 1)
	dateien := http.FileServerFS(spiel)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		k := w.Header()
		k.Set("Cache-Control", "no-cache")
		k.Set("X-Content-Type-Options", "nosniff")
		k.Set("Referrer-Policy", "no-referrer")
		k.Set("Content-Security-Policy", "default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'")
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "nur GET", http.StatusMethodNotAllowed)
			return
		}
		if r.URL.Path == "/" || r.URL.Path == "/index.html" {
			k.Set("Content-Type", "text/html; charset=utf-8")
			_, _ = w.Write(index)
			return
		}
		if strings.HasSuffix(r.URL.Path, "/") {
			http.NotFound(w, r)
			return
		}
		dateien.ServeHTTP(w, r)
	}), nil
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) { s.mux.ServeHTTP(w, r) }

// Schluss trennt alle und speichert ein letztes Mal.
func (s *Server) Schluss() error {
	s.mu.Lock()
	select {
	case <-s.stopp:
		s.mu.Unlock()
		return nil
	default:
	}
	close(s.stopp)
	for _, p := range s.da {
		p.schluss()
	}
	s.neu = s.neu || s.welt != nil
	if len(s.da) > 0 {
		s.ende = time.Now()
	}
	s.mu.Unlock()
	return s.speichern()
}

/* ---------- Speichern ---------- */

func (s *Server) laden() error {
	b, err := os.ReadFile(filepath.Join(s.e.Ordner, "welt.json"))
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	var a ablage
	if err = json.Unmarshal(b, &a); err == nil {
		var w, l any
		if err = errors.Join(json.Unmarshal(a.Welt, &w), json.Unmarshal(a.Leute, &l)); err == nil {
			s.welt, _ = packe(w).(map[string]any)
			if m, ok := packe(l).(map[string]any); ok {
				s.leute = m
			}
			s.nr, s.ende, s.wirt = a.Nr, time.Unix(a.Ende, 0), a.Wirt
			return nil
		}
	}
	return fmt.Errorf("welt.json ist beschaedigt (%v). Kopiere eine Datei aus dem Ordner sicherung darueber", err)
}

func (s *Server) speichern() error {
	s.datei.Lock()
	defer s.datei.Unlock()
	s.mu.Lock()
	if !s.neu || s.welt == nil {
		s.mu.Unlock()
		return nil
	}
	ende := s.ende
	if len(s.da) > 0 {
		ende = time.Now()
	}
	w, err1 := json.Marshal(s.welt)
	l, err2 := json.Marshal(s.leute)
	b, err3 := json.Marshal(ablage{1, s.nr, ende.Unix(), w, l, s.wirt})
	s.neu = false
	s.dick = len(b) > 6<<20 // eine echte Welt hat weit unter einem Megabyte
	s.mu.Unlock()
	if err := errors.Join(err1, err2, err3); err != nil {
		return err
	}
	ziel := filepath.Join(s.e.Ordner, "welt.json")
	stunde := filepath.Join(s.e.Ordner, "sicherung", "welt-"+time.Now().Format("2006-01-02-15")+".json")
	if _, err := os.Stat(stunde); err != nil {
		if alt, err := os.ReadFile(ziel); err == nil {
			_ = os.WriteFile(stunde, alt, 0o600)
			s.aufraeumen()
		}
	}
	err := schreibe(ziel, b)
	if err != nil {
		s.mu.Lock()
		s.neu = true
		s.mu.Unlock()
	}
	return err
}

// schreibe legt die Datei erst daneben ab. So bleibt nach einem Stromausfall immer eine ganze Datei uebrig.
func schreibe(ziel string, b []byte) error {
	f, err := os.OpenFile(ziel+".neu", os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	_, err = f.Write(b)
	if err = errors.Join(err, f.Sync(), f.Close()); err != nil {
		return err
	}
	return os.Rename(ziel+".neu", ziel)
}

func (s *Server) aufraeumen() {
	l, _ := filepath.Glob(filepath.Join(s.e.Ordner, "sicherung", "welt-*.json"))
	sort.Strings(l)
	for len(l) > 24 {
		_ = os.Remove(l[0])
		l = l[1:]
	}
}

func (s *Server) takt() {
	t := time.NewTicker(20 * time.Second)
	defer t.Stop()
	for {
		select {
		case <-s.stopp:
			return
		case <-t.C:
			if err := s.speichern(); err != nil {
				s.e.Log("Speichern ging nicht: " + err.Error())
			}
			s.fehl.putze()
		}
	}
}

/* ---------- Verbindungen ---------- */

type botschaft struct {
	T     string          `json:"t"`
	Pass  string          `json:"pass"`
	SPass string          `json:"spass"` // Server-Passwort, wenn es Runden mit Code gibt
	LPass string          `json:"lpass"` // Passwort einer privaten Runde
	Ich   string          `json:"ich"`
	N     json.RawMessage `json:"n"`
	H     string          `json:"h"`
	K     string          `json:"k"`
	S     string          `json:"s"`
	An    int             `json:"an"`
	V     bool            `json:"v"`
	O     [][]any         `json:"o"`
	D     json.RawMessage `json:"d"`
	Welt  json.RawMessage `json:"welt"`
	Sicht bool            `json:"sicht"`
}
type j = map[string]any

// herkunft nennt die Adresse des Besuchers.
func herkunft(r *http.Request) string {
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	if x := net.ParseIP(ip); x != nil && x.IsLoopback() { // hinter einem Webserver auf demselben Rechner nennt der die echte Adresse
		if v := strings.Split(r.Header.Get("X-Forwarded-For"), ","); strings.TrimSpace(v[len(v)-1]) != "" {
			ip = kurz(v[len(v)-1], 60)
		}
	}
	return ip
}

// bremse zaehlt Fehlversuche je Adresse. Wer zu oft daneben liegt, wartet.
type bremse struct {
	mu    sync.Mutex
	m     map[string]*versuch
	max   int
	dauer time.Duration
}

func (b *bremse) zu(ip string) bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	v := b.m[ip]
	return v != nil && v.n >= b.max && time.Now().Before(v.bis)
}

func (b *bremse) mehr(ip string) {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.m == nil {
		b.m = map[string]*versuch{}
	}
	v := b.m[ip]
	if v == nil || time.Now().After(v.bis) {
		v = &versuch{}
		b.m[ip] = v
	}
	v.n++
	v.bis = time.Now().Add(b.dauer)
}

func (b *bremse) vergiss(ip string) {
	b.mu.Lock()
	defer b.mu.Unlock()
	delete(b.m, ip)
}

func (b *bremse) putze() {
	b.mu.Lock()
	defer b.mu.Unlock()
	for k, v := range b.m {
		if time.Now().After(v.bis) {
			delete(b.m, k)
		}
	}
}

func (s *Server) verbinden(w http.ResponseWriter, r *http.Request) {
	empfange(w, r, false, func(ip string, b *botschaft) (*Server, func(), string) {
		pass := b.Pass
		if s.fehl.zu(ip) {
			return nil, nil, "warten"
		}
		if s.e.Passwort != "" && subtle.ConstantTimeCompare([]byte(pass), []byte(s.e.Passwort)) != 1 {
			if pass == "" { // die erste Anfrage ohne Passwort ist kein Rateversuch
				return nil, nil, "passwort"
			}
			s.fehl.mehr(ip)
			return nil, nil, "falsch"
		}
		s.fehl.vergiss(ip)
		return s, func() {}, ""
	})
}

// empfange nimmt eine Verbindung an, liest die Begruessung und laesst waehle entscheiden, in welche Welt sie gehoert.
func empfange(w http.ResponseWriter, r *http.Request, raum bool, waehle func(ip string, b *botschaft) (*Server, func(), string)) {
	ip := herkunft(r)
	var adr []string // wer am Rechner des Servers selbst spielt, bekommt die Adressen fuer seine Freunde genannt
	if h, port, err := net.SplitHostPort(r.Host); !raum && err == nil && (h == "localhost" || h == "127.0.0.1") {
		adr = Adressen(port)
	}
	// Der Browser nennt die Herkunft der Seite. Fremde Seiten weist die Bibliothek ab.
	c, err := websocket.Accept(w, r, &websocket.AcceptOptions{CompressionMode: websocket.CompressionContextTakeover, CompressionThreshold: 512})
	if err != nil {
		return
	}
	defer c.CloseNow()
	ctx, schluss := context.WithCancel(context.Background())
	defer schluss()
	c.SetReadLimit(4096)
	var b botschaft
	if err := lies(ctx, c, &b, 10*time.Second); err != nil || b.T != "hallo" {
		return
	}
	nein := func(grund string) {
		m, _ := json.Marshal(j{"t": "nein", "s": grund, "raum": raum})
		k, f := context.WithTimeout(ctx, 5*time.Second)
		defer f()
		_ = c.Write(k, websocket.MessageText, m)
		_ = c.Close(websocket.StatusPolicyViolation, "")
	}
	s, fertig, grund := waehle(ip, &b)
	if grund != "" {
		if grund == "falsch" || grund == "sfalsch" || grund == "lfalsch" {
			time.Sleep(700 * time.Millisecond)
		}
		nein(grund)
		return
	}
	defer fertig()
	s.spiele(ctx, schluss, c, &b, nein, adr, ip)
}

// spiele laeuft, solange ein Mitspieler da ist.
func (s *Server) spiele(ctx context.Context, schluss context.CancelFunc, c *websocket.Conn, b *botschaft, nein func(string), adr []string, ip string) {
	s.mu.Lock()
	if len(s.da) >= s.e.Max {
		s.mu.Unlock()
		nein("voll")
		return
	}
	if !schluessel(b.Ich) || len(b.Ich) < 16 {
		s.mu.Unlock()
		nein("kennung")
		return
	}
	if s.runde() && s.welt != nil {
		if s.wirt == "" { // Welten von frueher und Kopien gehoeren dem, der sie zuerst oeffnet
			s.wirt = b.Ich
		}
		if b.Ich != s.wirt && s.wirtDa() == nil && s.wirtWeg.IsZero() {
			s.mu.Unlock()
			nein("host")
			return
		}
	}
	s.nr++
	p := &spieler{id: s.nr, ich: b.Ich, ip: ip, sicht: true, aus: make(chan []byte, 1024), schluss: schluss, konto: 400, zuletzt: time.Now(), n: "?"}
	weg := 0.0
	if len(s.da) == 0 && !s.ende.IsZero() {
		weg = time.Since(s.ende).Seconds()
	}
	for _, q := range s.da { // derselbe Mensch in einem zweiten Fenster: das alte geht zu
		if q.ich == p.ich {
			q.sende(j{"t": "nein", "s": "doppelt"})
			delete(s.da, q.id)
			time.AfterFunc(time.Second, q.schluss)
		}
	}
	s.da[p.id] = p
	s.neu = true
	s.waehle()
	if p.ich == s.wirt && !s.wirtWeg.IsZero() {
		s.wirtWeg = time.Time{}
		s.alle(j{"t": "weiter"}, p.id)
	}
	var welt any
	if s.welt != nil {
		welt = s.welt
	}
	p.sende(j{"t": "will", "id": p.id, "welt": welt, "ich": s.leute[p.ich], "leute": s.liste(), "lobby": s.lobby(), "leiter": s.leiter, "weg": int(weg), "max": s.e.Max, "adr": adr, "code": s.e.Code})
	s.melde()
	s.zeigeArt()
	if !s.wirtWeg.IsZero() {
		p.sende(j{"t": "pause", "s": int((frist - time.Since(s.wirtWeg)).Seconds())})
	}
	s.mu.Unlock()
	c.SetReadLimit(8 << 20)

	go func() { // Schreiber
		t := time.NewTicker(20 * time.Second)
		defer t.Stop()
		defer schluss()
		for {
			select {
			case <-ctx.Done():
				_ = c.Close(websocket.StatusGoingAway, "")
				return
			case m := <-p.aus:
				k, f := context.WithTimeout(ctx, 15*time.Second)
				err := c.Write(k, websocket.MessageText, m)
				f()
				if err != nil {
					return
				}
			case <-t.C:
				k, f := context.WithTimeout(ctx, 20*time.Second)
				err := c.Ping(k)
				f()
				if err != nil {
					return
				}
			}
		}
	}()
	for {
		var b botschaft
		if err := lies(ctx, c, &b, 0); err != nil {
			break
		}
		s.mu.Lock()
		if s.da[p.id] != p {
			s.mu.Unlock()
			break
		}
		if !p.darf() {
			s.mu.Unlock()
			s.e.Log(p.n + " schickt zu viel und wurde getrennt")
			break
		}
		s.nimm(p, &b)
		s.mu.Unlock()
	}
	s.mu.Lock()
	if s.da[p.id] == p {
		delete(s.da, p.id)
		if s.runde() && s.wirt == p.ich && len(s.da) > 0 { // nur kurz weg? Die anderen halten an und warten
			weg := time.Now()
			s.wirtWeg = weg
			s.alle(j{"t": "pause", "s": int(frist.Seconds())}, 0)
			time.AfterFunc(frist, func() {
				s.mu.Lock()
				defer s.mu.Unlock()
				if s.wirtWeg.Equal(weg) {
					s.rauswurf()
				}
			})
		}
	}
	if len(s.da) == 0 {
		s.ende = time.Now()
	}
	s.neu = true
	s.waehle()
	s.alle(j{"t": "leute", "l": s.liste(), "lobby": s.lobby(), "leiter": s.leiter}, 0)
	s.zeigeArt()
	leer := len(s.da) == 0
	select {
	case <-s.stopp: // Schluss speichert selbst
		leer = false
	default:
	}
	s.mu.Unlock()
	if p.da {
		s.e.Log(p.n + " ist gegangen")
	}
	if leer {
		if err := s.speichern(); err != nil {
			s.e.Log("Speichern ging nicht: " + err.Error())
		}
	}
}

func lies(ctx context.Context, c *websocket.Conn, b *botschaft, frist time.Duration) error {
	if frist > 0 {
		k, f := context.WithTimeout(ctx, frist)
		defer f()
		ctx = k
	}
	a, m, err := c.Read(ctx)
	if err != nil {
		return err
	}
	if a != websocket.MessageText {
		return errors.New("nur Text")
	}
	return json.Unmarshal(m, b)
}

// darf bremst: im Schnitt 150 Nachrichten je Sekunde, kurz auch mehr.
func (p *spieler) darf() bool {
	t := time.Now()
	p.konto = min(400, p.konto+t.Sub(p.zuletzt).Seconds()*150)
	p.zuletzt = t
	p.konto--
	return p.konto > 0
}

func (p *spieler) sende(v any) {
	b, err := json.Marshal(v)
	if err == nil {
		p.roh(b, false)
	}
}

// roh stellt eine Nachricht an. Kommt jemand nicht hinterher, fallen zuerst Bewegungen weg, dann die Verbindung.
func (p *spieler) roh(b []byte, egal bool) {
	if egal && len(p.aus) > cap(p.aus)/4 {
		return
	}
	select {
	case p.aus <- b:
	default:
		p.schluss()
	}
}

func (s *Server) alle(v any, ausser int) {
	b, err := json.Marshal(v)
	if err != nil {
		return
	}
	for _, p := range s.da {
		if p.id != ausser {
			p.roh(b, false)
		}
	}
}

func (s *Server) liste() []j {
	l := []j{}
	for _, p := range s.da {
		if p.da {
			l = append(l, j{"id": p.id, "n": p.n, "h": p.h, "k": p.karte, "e": p.eintritt})
		}
	}
	sort.Slice(l, func(a, b int) bool { return l[a]["id"].(int) < l[b]["id"].(int) })
	return l
}

// waehle bestimmt, wessen Spiel die Wirtschaft rechnet: der Dienstaelteste, der das Spiel gerade sichtbar offen hat.
func (s *Server) waehle() {
	best, wert := 0, 0 // unter sonst Gleichen rechnet nie der schwache Rechner
	for _, p := range s.da {
		w := 1
		if p.da {
			w += 2
		}
		if p.sicht {
			w += 4
		}
		w *= 2
		if !p.lahm {
			w++
		}
		if w > wert || w == wert && p.id < best {
			best, wert = p.id, w
		}
	}
	s.leiter = best
}

// gastgeber ist, wer am laengsten da ist.
func (s *Server) gastgeber() int {
	g := 0
	if p := s.wirtDa(); p != nil {
		return p.id
	}
	for id := range s.da {
		if g == 0 || id < g {
			g = id
		}
	}
	return g
}

// lobby nennt alle Verbundenen, auch wer noch seine Figur aussucht.
func (s *Server) lobby() []j {
	l, g := []j{}, s.gastgeber()
	for _, p := range s.da {
		l = append(l, j{"id": p.id, "n": p.n, "h": p.h, "f": p.fertig || p.da, "da": p.da, "g": p.id == g})
	}
	sort.Slice(l, func(a, b int) bool { return l[a]["id"].(int) < l[b]["id"].(int) })
	return l
}

// frist: so lange warten alle, wenn die Verbindung des Hosts abreisst.
var frist = time.Minute

func (s *Server) runde() bool { return s.e.Code != "" }

func (s *Server) wirtDa() *spieler {
	for _, p := range s.da {
		if p.ich == s.wirt {
			return p
		}
	}
	return nil
}

// rauswurf beendet die Runde fuer alle, weil der Host gegangen ist. Die Welt bleibt gespeichert.
func (s *Server) rauswurf() {
	s.wirtWeg = time.Time{}
	for id, p := range s.da {
		p.sende(j{"t": "nein", "s": "hostweg", "raum": true})
		delete(s.da, id)
		time.AfterFunc(time.Second, p.schluss)
	}
	s.ende, s.neu = time.Now(), true
	s.e.Log("Der Host ist gegangen, die Runde ist zu")
}

func (s *Server) melde() {
	s.waehle()
	s.alle(j{"t": "leute", "l": s.liste(), "lobby": s.lobby(), "leiter": s.leiter}, 0)
}

func (s *Server) nimm(p *spieler, b *botschaft) {
	switch b.T {
	case "bereit": // Lobby: Name und Aussehen abgegeben (v) oder wieder in Arbeit
		if p.da {
			return
		}
		var n string
		_ = json.Unmarshal(b.N, &n)
		if p.fertig = b.V; b.V {
			if p.n, p.h = kurz(n, 16), kurz(b.H, 80); p.n == "" {
				p.n = "?"
			}
		}
		s.melde()
	case "los": // der Gastgeber beginnt, sobald alle bereit sind
		if s.welt != nil || p.id != s.gastgeber() || s.start != 0 && time.Since(s.seit) < 15*time.Second && s.da[s.start] != nil {
			return
		}
		for _, q := range s.da {
			if !q.fertig {
				s.melde()
				return
			}
		}
		s.start, s.seit = p.id, time.Now()
		p.sende(j{"t": "los"})
	case "neu": // die erste Welt auf diesem Server
		if s.welt != nil {
			p.sende(j{"t": "will", "id": p.id, "welt": s.welt, "ich": s.leute[p.ich], "leute": s.liste(), "lobby": s.lobby(), "leiter": s.leiter, "weg": 0, "max": s.e.Max, "code": s.e.Code})
			return
		}
		if s.start != p.id { // erst wenn alle bereit sind, siehe "los"
			return
		}
		var v any
		if json.Unmarshal(b.Welt, &v) != nil {
			return
		}
		w, ok := rein(v, 0)
		m, ist := w.(map[string]any)
		if !ok || !ist || m["b"] == nil || m["cit"] == nil {
			p.sende(j{"t": "nein", "s": "welt"})
			return
		}
		s.welt, s.neu, s.start = packe(m).(map[string]any), true, 0
		if s.runde() {
			s.wirt = p.ich
		}
		s.e.Log("Eine neue Welt beginnt")
		p.sende(j{"t": "angelegt"})
		for _, q := range s.da {
			if q != p {
				q.sende(j{"t": "will", "id": q.id, "welt": s.welt, "ich": s.leute[q.ich], "leute": s.liste(), "lobby": s.lobby(), "leiter": s.leiter, "weg": 0, "max": s.e.Max, "code": s.e.Code, "start": q.fertig, "film": b.V})
			}
		}
	case "da": // Name und Aussehen, danach gehoert man dazu
		var n string
		_ = json.Unmarshal(b.N, &n)
		if n = kurz(n, 16); n == "" {
			n = "?"
		}
		erst := !p.da
		p.n, p.h, p.da = n, kurz(b.H, 80), true
		if b.K != "" {
			s.ort(p, b.K)
		}
		s.melde()
		if erst {
			s.e.Log(p.n + " ist da")
			s.alle(j{"t": "kommt", "n": p.n, "id": p.id}, p.id)
		}
	case "karte":
		s.ort(p, b.K)
		s.melde()
	case "tschuess": // geht mit Absicht
		if s.runde() && (p.ich == s.wirt || s.welt == nil && p.id == s.gastgeber()) {
			p.sende(j{"t": "ade"})
			delete(s.da, p.id)
			time.AfterFunc(time.Second, p.schluss)
			s.rauswurf()
			return
		}
		p.schluss()
	case "lahm":
		if p.lahm != b.V {
			p.lahm = b.V
			s.melde()
		}
	case "sicht":
		p.sicht = b.V
		s.melde()
	case "op":
		if s.welt == nil || !p.da || s.dick || len(b.O) > 20000 {
			return
		}
		aus := make([][]any, 0, len(b.O))
		for _, o := range b.O {
			if r := s.op(o); r != nil {
				aus = append(aus, r)
			}
		}
		s.schritt++
		s.neu = true
		s.alle(j{"t": "op", "von": p.id, "n": b.N, "o": aus}, 0)
	case "pos", "ev": // Bewegung und Ereignisse reicht der Server nur weiter
		if !p.da {
			return
		}
		var d any
		if json.Unmarshal(b.D, &d) != nil {
			return
		}
		d, ok := rein(d, 0)
		if !ok {
			return
		}
		m, err := json.Marshal(j{"t": b.T, "von": p.id, "d": d})
		if err != nil {
			return
		}
		for _, q := range s.da {
			if q != p && q.da && (b.An == 0 || b.An == q.id) && (b.K == "" || b.K == q.karte) {
				q.roh(m, b.T == "pos")
			}
		}
	case "ich":
		var v any
		if len(b.D) > 64<<10 || s.dick || json.Unmarshal(b.D, &v) != nil {
			return
		}
		if w, ok := rein(v, 0); ok && (s.leute[p.ich] != nil || len(s.leute) < 200) {
			s.leute[p.ich], s.neu = packe(w), true
		}
	case "art", "raus", "rein":
		s.gastgeberTat(p, b)
	case "chat":
		if t := kurz(b.S, 200); t != "" && p.da && time.Since(p.gemeldet) > 300*time.Millisecond {
			p.gemeldet = time.Now()
			s.alle(j{"t": "chat", "von": p.id, "n": p.n, "s": t}, 0)
		}
	}
}

func (s *Server) ort(p *spieler, k string) {
	if k = kurz(k, 60); k != p.karte {
		s.schritt++
		p.karte, p.eintritt = k, s.schritt
	}
}

// Wuerfel liefert ein gut lesbares Zufallspasswort.
func Wuerfel() string {
	const z = "abcdefghkmnpqrstuvwxyz23456789"
	b := make([]byte, 10)
	_, _ = rand.Read(b)
	for i := range b {
		b[i] = z[int(b[i])%len(z)]
	}
	return string(b[:5]) + "-" + string(b[5:])
}

// Gemerkt liest das Passwort aus dem Ordner oder erfindet beim ersten Mal eins.
func Gemerkt(ordner string) (string, error) {
	p := filepath.Join(ordner, "passwort.txt")
	if b, err := os.ReadFile(p); err == nil && len(bytes.TrimSpace(b)) > 0 {
		return string(bytes.TrimSpace(b)), nil
	}
	if err := os.MkdirAll(ordner, 0o700); err != nil {
		return "", err
	}
	w := Wuerfel()
	return w, os.WriteFile(p, []byte(w+"\n"), 0o600)
}

// Adressen nennt alle Adressen dieses Rechners, unter denen Mitspieler ihn finden koennten.
func Adressen(port string) []string {
	l := []string{}
	a, _ := net.InterfaceAddrs()
	for _, x := range a {
		if n, ok := x.(*net.IPNet); ok && n.IP.To4() != nil && !n.IP.IsLoopback() && !n.IP.IsLinkLocalUnicast() {
			l = append(l, "http://"+n.IP.String()+":"+port)
		}
	}
	return l
}
