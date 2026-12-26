// Das Panel zur Website: Anmelden, Social-Media-Links pflegen, Leute einladen und wieder entfernen.
// Lauscht nur auf 127.0.0.1, davor steht Caddy mit https. Kommt ohne fremde Pakete aus.
package main

import (
	"context"
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"syscall"
	"time"
	"unicode/utf8"
)

//go:embed seiten
var seiten embed.FS

const (
	keks        = "__Host-panel"
	sitzung     = 7 * 24 * time.Hour
	einladFrist = 48 * time.Hour
	maxLinks    = 24
	maxLeute    = 30
)

var runden = 600_000 // PBKDF2-SHA256

type Mensch struct {
	Name string    `json:"name"`
	Salz []byte    `json:"salz"`
	Hash []byte    `json:"hash"`
	Chef bool      `json:"chef"`
	Seit time.Time `json:"seit"`
}
type Einladung struct {
	ID   string    `json:"id"`
	Hash string    `json:"hash"`
	Von  string    `json:"von"`
	Bis  time.Time `json:"bis"`
}
type Link struct {
	Art  string `json:"art"`
	Name string `json:"name"`
	URL  string `json:"url"`
}
type Eintrag struct {
	Zeit time.Time `json:"zeit"`
	Wer  string    `json:"wer"`
	Was  string    `json:"was"`
}
type Daten struct {
	Leute  []Mensch    `json:"leute"`
	Einlad []Einladung `json:"einladungen"`
	Links  []Link      `json:"links"`
	Stand  int         `json:"stand"`
	Log    []Eintrag   `json:"log"`
}
type angemeldet struct {
	name string
	bis  time.Time
}

type Panel struct {
	mu     sync.Mutex
	ordner string
	d      Daten
	da     map[string]angemeldet // Schluessel ist der Hash des Kekses
	fehl   map[string]*versuche
	rechne chan struct{} // hoechstens so viele Passwoerter gleichzeitig pruefen
	jetzt  func() time.Time
}
type versuche struct {
	n   int
	bis time.Time
}

func zufall() string {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return base64.RawURLEncoding.EncodeToString(b)
}
func fingerab(s string) string {
	h := sha256.Sum256([]byte(s))
	return base64.RawURLEncoding.EncodeToString(h[:])
}
func gleich(a, b string) bool { return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1 }

func (p *Panel) hash(pass string, salz []byte) []byte {
	p.rechne <- struct{}{}
	defer func() { <-p.rechne }()
	k, err := pbkdf2.Key(sha256.New, pass, salz, runden, 32)
	if err != nil {
		panic(err)
	}
	return k
}

func Neu(ordner string) (*Panel, error) {
	p := &Panel{ordner: ordner, da: map[string]angemeldet{}, fehl: map[string]*versuche{}, rechne: make(chan struct{}, 2), jetzt: time.Now}
	if err := os.MkdirAll(ordner, 0o700); err != nil {
		return nil, err
	}
	b, err := os.ReadFile(p.datei())
	if errors.Is(err, fs.ErrNotExist) {
		return p, nil
	}
	if err != nil {
		return nil, err
	}
	if err = json.Unmarshal(b, &p.d); err != nil {
		return nil, fmt.Errorf("%s ist beschädigt: %w", p.datei(), err)
	}
	return p, nil
}
func (p *Panel) datei() string  { return filepath.Join(p.ordner, "panel.json") }
func chefDatei(o string) string { return filepath.Join(o, "chef-einladung") }

// Erst daneben schreiben, dann umbenennen: ein Absturz hinterlaesst nie eine halbe Datei
func schreibe(ziel string, b []byte) error {
	f, err := os.CreateTemp(filepath.Dir(ziel), ".neu-*")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	if _, err = f.Write(b); err == nil {
		err = f.Sync()
	}
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	return os.Rename(f.Name(), ziel)
}

// Aendert den Bestand nur, wenn er auch gespeichert werden konnte. mu ist gehalten.
func (p *Panel) aendere(wer, was string, f func(d *Daten)) error {
	var n Daten
	b, _ := json.Marshal(p.d)
	if err := json.Unmarshal(b, &n); err != nil {
		return err
	}
	f(&n)
	n.Log = append(n.Log, Eintrag{p.jetzt().UTC().Truncate(time.Second), wer, was})
	if len(n.Log) > 100 {
		n.Log = n.Log[len(n.Log)-100:]
	}
	b, err := json.MarshalIndent(n, "", " ")
	if err != nil {
		return err
	}
	if err = schreibe(p.datei(), b); err != nil {
		log.Println("Speichern:", err)
		return err
	}
	p.d = n
	return nil
}
func (p *Panel) mensch(name string) *Mensch {
	for i := range p.d.Leute {
		if strings.EqualFold(p.d.Leute[i].Name, name) {
			return &p.d.Leute[i]
		}
	}
	return nil
}

/* ---------- Bremse gegen Passwortraten ---------- */

// Nur Caddy auf demselben Rechner spricht mit uns, deshalb darf der letzte Eintrag gelten.
func absender(r *http.Request) string {
	ip := r.RemoteAddr
	if h, _, err := net.SplitHostPort(ip); err == nil {
		ip = h
	}
	if q := net.ParseIP(ip); q != nil && q.IsLoopback() {
		if l := strings.Split(r.Header.Get("X-Forwarded-For"), ","); strings.TrimSpace(l[len(l)-1]) != "" {
			ip = strings.TrimSpace(l[len(l)-1])
		}
	}
	q := net.ParseIP(ip)
	if q == nil {
		return "?"
	}
	if q.To4() == nil { // bei IPv6 gehoert einem Anschluss ein ganzes /64
		return q.Mask(net.CIDRMask(64, 128)).String()
	}
	return q.String()
}

const maxFehl, sperre = 10, 15 * time.Minute

// Zaehlt den Versuch sofort mit, damit viele gleichzeitige Anfragen nicht durchrutschen
func (p *Panel) darf(ip string) bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	t := p.jetzt()
	for k, v := range p.fehl {
		if t.After(v.bis) {
			delete(p.fehl, k)
		}
	}
	v := p.fehl[ip]
	if v == nil {
		if len(p.fehl) > 20000 {
			return false
		}
		v = &versuche{bis: t.Add(sperre)}
		p.fehl[ip] = v
	}
	if v.n >= maxFehl {
		return false
	}
	v.n++
	return true
}
func (p *Panel) gelungen(ip string) { p.mu.Lock(); delete(p.fehl, ip); p.mu.Unlock() }

/* ---------- Eingaben pruefen ---------- */

var nameOK = regexp.MustCompile(`^[\p{L}0-9][\p{L}0-9_.-]{1,23}$`)

func passOK(name, pass string) string {
	n := utf8.RuneCountInString(pass)
	l := strings.ToLower(pass)
	switch {
	case !utf8.ValidString(pass) || len(pass) > 400:
		return "Das Passwort ist zu lang."
	case n < 12:
		return "Das Passwort braucht mindestens 12 Zeichen."
	case strings.Contains(l, strings.ToLower(name)):
		return "Das Passwort darf deinen Namen nicht enthalten."
	}
	v := map[rune]bool{}
	for _, c := range l {
		v[c] = true
	}
	if len(v) < 6 || strings.Contains(l, "12345678") || strings.Contains(l, "passwort") || strings.Contains(l, "password") {
		return "Das Passwort ist zu leicht zu erraten."
	}
	return ""
}

// Art -> erlaubte Adressen. Leer heisst: jede https-Adresse.
var arten = map[string][]string{
	"discord": {"discord.gg", "discord.com"}, "instagram": {"instagram.com"}, "youtube": {"youtube.com", "youtu.be"}, "tiktok": {"tiktok.com"},
	"twitch": {"twitch.tv"}, "github": {"github.com"}, "x": {"x.com", "twitter.com"}, "steam": {"steamcommunity.com", "store.steampowered.com", "s.team"},
	"reddit": {"reddit.com"}, "bluesky": {"bsky.app"}, "mastodon": {}, "spotify": {"spotify.com"}, "web": {},
}

func linkOK(l *Link) string {
	l.Name, l.URL = strings.TrimSpace(l.Name), strings.TrimSpace(l.URL)
	h, ok := arten[l.Art]
	if !ok {
		return "Diese Art von Link gibt es nicht."
	}
	if n := utf8.RuneCountInString(l.Name); n < 1 || n > 40 {
		return "Jeder Link braucht einen Namen mit höchstens 40 Zeichen."
	}
	for _, c := range l.Name {
		if c < 32 || c == 127 || (c >= 0x200b && c <= 0x200f) || (c >= 0x202a && c <= 0x202e) || (c >= 0x2066 && c <= 0x2069) {
			return "Im Namen ist ein unsichtbares Zeichen."
		}
	}
	if l.URL == "" {
		if l.Art == "discord" { // Discord-Namen kann man nicht verlinken, nur anzeigen
			return ""
		}
		return "Bei „" + l.Name + "“ fehlt die Adresse."
	}
	u, err := url.Parse(l.URL)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Port() != "" || len(l.URL) > 300 || strings.ContainsAny(l.URL, "\"'<>\\` \n\r\t") {
		return "Die Adresse bei „" + l.Name + "“ muss mit https:// anfangen und gültig sein."
	}
	if len(h) == 0 {
		return ""
	}
	host := strings.ToLower(u.Hostname())
	for _, x := range h {
		if host == x || strings.HasSuffix(host, "."+x) {
			return ""
		}
	}
	return "Die Adresse bei „" + l.Name + "“ gehört nicht zu " + h[0] + "."
}

/* ---------- Anfragen ---------- */

type j = map[string]any

func antwort(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(v)
}
func fehler(w http.ResponseWriter, code int, t string) { antwort(w, code, j{"fehler": t}) }

// Wer ist das? Geloeschte Leute fliegen sofort raus.
func (p *Panel) wer(r *http.Request) (Mensch, string, bool) {
	c, err := r.Cookie(keks)
	if err != nil {
		return Mensch{}, "", false
	}
	k := fingerab(c.Value)
	p.mu.Lock()
	defer p.mu.Unlock()
	a, ok := p.da[k]
	if !ok {
		return Mensch{}, "", false
	}
	m := p.mensch(a.name)
	if m == nil || p.jetzt().After(a.bis) {
		delete(p.da, k)
		return Mensch{}, "", false
	}
	return *m, k, true
}
func (p *Panel) anmelden(w http.ResponseWriter, name string) {
	t := zufall()
	p.mu.Lock()
	jetzt := p.jetzt()
	for k, a := range p.da {
		if jetzt.After(a.bis) {
			delete(p.da, k)
		}
	}
	p.da[fingerab(t)] = angemeldet{name, jetzt.Add(sitzung)}
	p.mu.Unlock()
	http.SetCookie(w, &http.Cookie{Name: keks, Value: t, Path: "/", MaxAge: int(sitzung.Seconds()), Secure: true, HttpOnly: true, SameSite: http.SameSiteStrictMode})
}
func (p *Panel) wirfRaus(name, ausser string) { // mu ist gehalten
	for k, a := range p.da {
		if strings.EqualFold(a.name, name) && k != ausser {
			delete(p.da, k)
		}
	}
}

// Nur Anfragen von unserer eigenen Seite: Herkunft muss stimmen und der Kopf X-Panel da sein
func eigene(r *http.Request) bool {
	o, err := url.Parse(r.Header.Get("Origin"))
	return err == nil && o.Host != "" && strings.EqualFold(o.Host, r.Host) && r.Header.Get("X-Panel") == "1" && strings.HasPrefix(r.Header.Get("Content-Type"), "application/json")
}
func lies(w http.ResponseWriter, r *http.Request, v any) bool {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, 32<<10))
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		fehler(w, 400, "Damit kann ich nichts anfangen.")
		return false
	}
	if _, err := d.Token(); err != io.EOF {
		fehler(w, 400, "Damit kann ich nichts anfangen.")
		return false
	}
	return true
}

type tut func(w http.ResponseWriter, r *http.Request, m Mensch, k string)

func (p *Panel) offen(f http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !eigene(r) {
			fehler(w, 403, "Diese Anfrage kommt nicht vom Panel.")
			return
		}
		f(w, r)
	}
}
func (p *Panel) drin(nurChef bool, f tut) http.HandlerFunc {
	return p.offen(func(w http.ResponseWriter, r *http.Request) {
		m, k, ok := p.wer(r)
		if !ok {
			fehler(w, 401, "Bitte melde dich an.")
			return
		}
		if nurChef && !m.Chef {
			fehler(w, 403, "Das darf nur der Chef.")
			return
		}
		f(w, r, m, k)
	})
}

func (p *Panel) Weg() http.Handler {
	x := http.NewServeMux()
	st, _ := fs.Sub(seiten, "seiten")
	datei := http.StripPrefix("/admin/", http.FileServerFS(st))
	x.HandleFunc("GET /admin", func(w http.ResponseWriter, r *http.Request) { http.Redirect(w, r, "/admin/", 301) })
	x.HandleFunc("GET /admin/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		datei.ServeHTTP(w, r)
	})
	x.HandleFunc("GET /links.json", func(w http.ResponseWriter, r *http.Request) {
		p.mu.Lock()
		l := append([]Link{}, p.d.Links...)
		p.mu.Unlock()
		antwort(w, 200, l)
	})
	x.HandleFunc("GET /admin/api/", func(w http.ResponseWriter, r *http.Request) { fehler(w, 404, "Gibt es nicht.") })
	x.HandleFunc("POST /admin/api/rein", p.offen(p.rein))
	x.HandleFunc("POST /admin/api/einloesen", p.offen(p.einloesen))
	x.HandleFunc("POST /admin/api/alles", p.drin(false, func(w http.ResponseWriter, r *http.Request, m Mensch, k string) { p.alles(w, m) }))
	x.HandleFunc("POST /admin/api/raus", p.drin(false, func(w http.ResponseWriter, r *http.Request, m Mensch, k string) {
		p.mu.Lock()
		delete(p.da, k)
		p.mu.Unlock()
		http.SetCookie(w, &http.Cookie{Name: keks, Path: "/", MaxAge: -1, Secure: true, HttpOnly: true, SameSite: http.SameSiteStrictMode})
		antwort(w, 200, j{})
	}))
	x.HandleFunc("POST /admin/api/links", p.drin(false, p.links))
	x.HandleFunc("POST /admin/api/passwort", p.drin(false, p.passwort))
	x.HandleFunc("POST /admin/api/einladen", p.drin(true, p.einladen))
	x.HandleFunc("POST /admin/api/zurueck", p.drin(true, p.zurueck))
	x.HandleFunc("POST /admin/api/weg", p.drin(true, p.weg))
	return x
}

func (p *Panel) alles(w http.ResponseWriter, m Mensch) {
	p.mu.Lock()
	defer p.mu.Unlock()
	o := j{"ich": m.Name, "chef": m.Chef, "links": append([]Link{}, p.d.Links...), "stand": p.d.Stand}
	if m.Chef { // wer drin ist und was passiert ist, geht nur den Chef etwas an
		leute, ein, lg := []j{}, []j{}, []Eintrag{}
		for _, q := range p.d.Leute {
			leute = append(leute, j{"name": q.Name, "chef": q.Chef, "seit": q.Seit})
		}
		for _, e := range p.d.Einlad {
			if p.jetzt().Before(e.Bis) {
				ein = append(ein, j{"id": e.ID, "bis": e.Bis})
			}
		}
		for i := len(p.d.Log) - 1; i >= 0 && len(lg) < 30; i-- {
			lg = append(lg, p.d.Log[i])
		}
		o["leute"], o["einladungen"], o["log"] = leute, ein, lg
	}
	antwort(w, 200, o)
}

const zuOft = "Zu viele Versuche. Warte 15 Minuten."

func (p *Panel) rein(w http.ResponseWriter, r *http.Request) {
	var a struct{ Name, Pass string }
	if !lies(w, r, &a) {
		return
	}
	ip := absender(r)
	if len(a.Pass) > 400 || !p.darf(ip) {
		fehler(w, 429, zuOft)
		return
	}
	p.mu.Lock()
	m := p.mensch(a.Name)
	q := Mensch{Salz: []byte("gibt-es-nicht-01"), Hash: make([]byte, 32)}
	if m != nil {
		q = *m
	}
	p.mu.Unlock()
	h := p.hash(a.Pass, q.Salz) // auch bei unbekannten Namen rechnen, sonst verraet die Zeit, wen es gibt
	if subtle.ConstantTimeCompare(h, q.Hash) != 1 || m == nil {
		fehler(w, 401, "Name oder Passwort stimmt nicht.")
		return
	}
	p.gelungen(ip)
	p.anmelden(w, q.Name)
	antwort(w, 200, j{})
}

func (p *Panel) einloesen(w http.ResponseWriter, r *http.Request) {
	var a struct{ Code, Name, Pass string }
	if !lies(w, r, &a) {
		return
	}
	if !p.darf(absender(r)) {
		fehler(w, 429, zuOft)
		return
	}
	h := fingerab(a.Code)
	pruefe := func() (chef, ok bool) { // mu ist gehalten
		for _, e := range p.d.Einlad {
			if gleich(e.Hash, h) && p.jetzt().Before(e.Bis) {
				return false, true
			}
		}
		f, err := os.Stat(chefDatei(p.ordner))
		if err != nil || p.jetzt().Sub(f.ModTime()) > einladFrist {
			return false, false
		}
		b, _ := os.ReadFile(chefDatei(p.ordner))
		return true, len(b) > 0 && gleich(strings.TrimSpace(string(b)), h)
	}
	p.mu.Lock()
	_, ok := pruefe()
	p.mu.Unlock()
	if !ok {
		fehler(w, 403, "Diese Einladung ist abgelaufen oder wurde schon benutzt.")
		return
	}
	if !nameOK.MatchString(a.Name) {
		fehler(w, 400, "Der Name braucht 2 bis 24 Buchstaben oder Zahlen.")
		return
	}
	if t := passOK(a.Name, a.Pass); t != "" {
		fehler(w, 400, t)
		return
	}
	salz := []byte(zufall())[:24]
	hash := p.hash(a.Pass, salz)
	p.mu.Lock()
	chef, ok := pruefe() // noch einmal, falls jemand schneller war
	alt := p.mensch(a.Name)
	switch {
	case !ok:
		p.mu.Unlock()
		fehler(w, 403, "Diese Einladung ist abgelaufen oder wurde schon benutzt.")
		return
	case alt != nil && !(chef && alt.Chef): // nur der Chef-Link vom Server darf ein Konto zuruecksetzen, und nur ein Chef-Konto
		p.mu.Unlock()
		fehler(w, 409, "Diesen Namen gibt es schon.")
		return
	case alt == nil && len(p.d.Leute) >= maxLeute:
		p.mu.Unlock()
		fehler(w, 409, "Mehr Leute gehen nicht.")
		return
	}
	if chef {
		if err := os.Remove(chefDatei(p.ordner)); err != nil {
			p.mu.Unlock()
			fehler(w, 500, "Das hat nicht geklappt.")
			return
		}
	}
	was := "ist jetzt dabei"
	if alt != nil {
		was = "hat ein neues Passwort gesetzt"
	}
	n := Mensch{Name: a.Name, Salz: salz, Hash: hash, Chef: chef, Seit: p.jetzt().UTC().Truncate(time.Second)}
	err := p.aendere(a.Name, was, func(d *Daten) {
		l := d.Leute[:0]
		for _, q := range d.Leute {
			if !strings.EqualFold(q.Name, a.Name) {
				l = append(l, q)
			}
		}
		d.Leute = append(l, n)
		e := d.Einlad[:0]
		for _, q := range d.Einlad {
			if !gleich(q.Hash, h) {
				e = append(e, q)
			}
		}
		d.Einlad = e
	})
	if err == nil {
		p.wirfRaus(a.Name, "")
	}
	p.mu.Unlock()
	if err != nil {
		fehler(w, 500, "Das konnte ich nicht speichern.")
		return
	}
	p.gelungen(absender(r))
	p.anmelden(w, a.Name)
	antwort(w, 200, j{})
}

func (p *Panel) links(w http.ResponseWriter, r *http.Request, m Mensch, _ string) {
	var a struct {
		Links []Link
		Stand int
	}
	if !lies(w, r, &a) {
		return
	}
	if len(a.Links) > maxLinks {
		fehler(w, 400, fmt.Sprintf("Mehr als %d Links gehen nicht.", maxLinks))
		return
	}
	for i := range a.Links {
		if t := linkOK(&a.Links[i]); t != "" {
			fehler(w, 400, t)
			return
		}
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	if a.Stand != p.d.Stand {
		fehler(w, 409, "Jemand anderes hat gerade auch etwas geändert. Lade die Seite neu.")
		return
	}
	if p.aendere(m.Name, "hat die Links geändert", func(d *Daten) { d.Links = a.Links; d.Stand++ }) != nil {
		fehler(w, 500, "Das konnte ich nicht speichern.")
		return
	}
	antwort(w, 200, j{"stand": p.d.Stand})
}

func (p *Panel) passwort(w http.ResponseWriter, r *http.Request, m Mensch, k string) {
	var a struct{ Alt, Neu string }
	if !lies(w, r, &a) {
		return
	}
	ip := absender(r)
	if len(a.Alt) > 400 || !p.darf(ip) {
		fehler(w, 429, zuOft)
		return
	}
	if subtle.ConstantTimeCompare(p.hash(a.Alt, m.Salz), m.Hash) != 1 {
		fehler(w, 403, "Das alte Passwort stimmt nicht.")
		return
	}
	if t := passOK(m.Name, a.Neu); t != "" {
		fehler(w, 400, t)
		return
	}
	p.gelungen(ip)
	salz := []byte(zufall())[:24]
	hash := p.hash(a.Neu, salz)
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.mensch(m.Name) == nil {
		fehler(w, 401, "Bitte melde dich an.")
		return
	}
	if p.aendere(m.Name, "hat ein neues Passwort gesetzt", func(d *Daten) {
		for i := range d.Leute {
			if d.Leute[i].Name == m.Name {
				d.Leute[i].Salz, d.Leute[i].Hash = salz, hash
			}
		}
	}) != nil {
		fehler(w, 500, "Das konnte ich nicht speichern.")
		return
	}
	p.wirfRaus(m.Name, k)
	antwort(w, 200, j{})
}

func (p *Panel) einladen(w http.ResponseWriter, r *http.Request, m Mensch, _ string) {
	p.mu.Lock()
	defer p.mu.Unlock()
	t := zufall()
	e := Einladung{ID: zufall()[:10], Hash: fingerab(t), Von: m.Name, Bis: p.jetzt().Add(einladFrist).UTC().Truncate(time.Second)}
	voll := false
	err := p.aendere(m.Name, "hat jemanden eingeladen", func(d *Daten) {
		l := d.Einlad[:0]
		for _, q := range d.Einlad {
			if p.jetzt().Before(q.Bis) {
				l = append(l, q)
			}
		}
		if voll = len(l) >= 10; !voll {
			l = append(l, e)
		}
		d.Einlad = l
	})
	if err != nil {
		fehler(w, 500, "Das konnte ich nicht speichern.")
	} else if voll {
		fehler(w, 409, "Es sind schon 10 Einladungen offen. Zieh zuerst eine zurück.")
	} else {
		antwort(w, 200, j{"code": t, "bis": e.Bis})
	}
}
func (p *Panel) zurueck(w http.ResponseWriter, r *http.Request, m Mensch, _ string) {
	var a struct{ ID string }
	if !lies(w, r, &a) {
		return
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.aendere(m.Name, "hat eine Einladung zurückgezogen", func(d *Daten) {
		l := d.Einlad[:0]
		for _, q := range d.Einlad {
			if q.ID != a.ID {
				l = append(l, q)
			}
		}
		d.Einlad = l
	}) != nil {
		fehler(w, 500, "Das konnte ich nicht speichern.")
		return
	}
	antwort(w, 200, j{})
}
func (p *Panel) weg(w http.ResponseWriter, r *http.Request, m Mensch, _ string) {
	var a struct{ Name string }
	if !lies(w, r, &a) {
		return
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	q := p.mensch(a.Name)
	if q == nil {
		fehler(w, 404, "Den gibt es nicht.")
		return
	}
	if q.Name == m.Name {
		fehler(w, 400, "Dich selbst kannst du nicht entfernen.")
		return
	}
	name := q.Name
	if p.aendere(m.Name, "hat "+name+" entfernt", func(d *Daten) {
		l := d.Leute[:0]
		for _, q := range d.Leute {
			if q.Name != name {
				l = append(l, q)
			}
		}
		d.Leute = l
	}) != nil {
		fehler(w, 500, "Das konnte ich nicht speichern.")
		return
	}
	p.wirfRaus(name, "")
	antwort(w, 200, j{})
}

/* ---------- Start ---------- */

func main() {
	ordner := flag.String("ordner", "/var/lib/strothalm-panel", "wo die Daten liegen")
	hoert := flag.String("adresse", "127.0.0.1:7780", "worauf das Panel hört")
	chef := flag.Bool("chef-link", false, "neuen Einmal-Code für den Chef ausgeben")
	flag.Parse()
	log.SetFlags(0)
	if *chef {
		t := zufall()
		if err := os.MkdirAll(*ordner, 0o700); err != nil {
			log.Fatal(err)
		}
		if err := schreibe(chefDatei(*ordner), []byte(fingerab(t)+"\n")); err != nil {
			log.Fatal(err)
		}
		fmt.Println(t)
		return
	}
	p, err := Neu(*ordner)
	if err != nil {
		log.Fatal(err)
	}
	s := &http.Server{Addr: *hoert, Handler: p.Weg(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16 << 10}
	c, zu := signal.NotifyContext(context.Background(), syscall.SIGTERM, os.Interrupt)
	defer zu()
	go func() {
		<-c.Done()
		k, f := context.WithTimeout(context.Background(), 5*time.Second)
		defer f()
		s.Shutdown(k)
	}()
	log.Println("Panel läuft auf", *hoert)
	if err := s.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}
