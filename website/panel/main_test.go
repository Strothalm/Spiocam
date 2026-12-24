package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"
)

type gast struct {
	t    *testing.T
	h    http.Handler
	keks *http.Cookie
	ip   string
	kopf map[string]string
}

func (g *gast) roh(m, pfad string, body string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(m, "https://seite.test"+pfad, strings.NewReader(body))
	r.RemoteAddr = "127.0.0.1:5"
	if g.ip == "" {
		g.ip = "9.9.9.9"
	}
	r.Header.Set("X-Forwarded-For", g.ip)
	r.Header.Set("Origin", "https://seite.test")
	r.Header.Set("X-Panel", "1")
	r.Header.Set("Content-Type", "application/json")
	for k, v := range g.kopf {
		if v == "" {
			r.Header.Del(k)
		} else {
			r.Header.Set(k, v)
		}
	}
	if g.keks != nil {
		r.AddCookie(&http.Cookie{Name: g.keks.Name, Value: g.keks.Value})
	}
	w := httptest.NewRecorder()
	g.h.ServeHTTP(w, r)
	for _, c := range w.Result().Cookies() {
		if c.MaxAge < 0 {
			g.keks = nil
		} else {
			g.keks = c
		}
	}
	return w
}
func (g *gast) f(was string, o any, soll int) j {
	g.t.Helper()
	b, _ := json.Marshal(o)
	w := g.roh("POST", "/admin/api/"+was, string(b))
	if w.Code != soll {
		g.t.Fatalf("%s: %d statt %d: %s", was, w.Code, soll, w.Body)
	}
	a := j{}
	json.Unmarshal(w.Body.Bytes(), &a)
	return a
}

const gutPass, gutPass2 = "Kuh-Lampe-Regen-9", "Tisch-Wolke-Igel-4"

func neu(t *testing.T) (*Panel, *gast) {
	runden = 1000
	p, err := Neu(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	c := zufall()
	schreibe(chefDatei(p.ordner), []byte(fingerab(c)+"\n"))
	g := &gast{t: t, h: p.Weg()}
	g.f("einloesen", j{"code": c, "name": "Chefin", "pass": gutPass}, 200)
	(&gast{t: t, h: g.h}).f("einloesen", j{"code": c, "name": "Zweite", "pass": gutPass}, 403) // nur einmal
	return p, g
}
func (g *gast) admin(name string) *gast {
	a := &gast{t: g.t, h: g.h}
	a.f("einloesen", j{"code": g.f("einladen", j{}, 200)["code"], "name": name, "pass": gutPass2}, 200)
	return a
}

func TestAblauf(t *testing.T) {
	p, c := neu(t)
	if k := c.keks; !k.HttpOnly || !k.Secure || k.SameSite != http.SameSiteStrictMode || k.Path != "/" || k.Domain != "" {
		t.Fatal("Keks unsicher", k)
	}
	a := c.admin("Mo")
	d := a.f("alles", j{}, 200)
	if d["leute"] != nil || d["log"] != nil {
		t.Fatal("Admin sieht zu viel")
	}
	a.f("links", j{"links": []Link{{"youtube", "Kanal", "https://www.youtube.com/@x"}, {"discord", "name", ""}}, "stand": 0}, 200)
	c.f("links", j{"links": []Link{}, "stand": 0}, 409)
	if w := c.roh("GET", "/links.json", ""); !strings.Contains(w.Body.String(), "@x") {
		t.Fatal(w.Body)
	}
	for _, x := range []string{"einladen", "weg", "zurueck"} {
		a.f(x, j{"name": "Chefin", "id": "x"}, 403)
	}
	c.f("weg", j{"name": "chefin"}, 400)
	c.f("weg", j{"name": "mo"}, 200)
	a.f("alles", j{}, 401) // fliegt sofort raus
	b, _ := os.ReadFile(p.datei())
	if bytes.Contains(b, []byte(gutPass)) || bytes.Contains(b, []byte(c.keks.Value)) {
		t.Fatal("Geheimes im Klartext")
	}
	if s, _ := os.Stat(p.datei()); s.Mode().Perm() != 0o600 {
		t.Fatal(s.Mode())
	}
	q, err := Neu(p.ordner)
	if err != nil || len(q.d.Leute) != 1 || len(q.d.Links) != 2 {
		t.Fatal("nach Neustart fehlt etwas", err)
	}
}

func TestFremdeAnfragen(t *testing.T) {
	_, c := neu(t)
	for _, k := range []map[string]string{{"Origin": "https://boese.test"}, {"Origin": ""}, {"Origin": "null"}, {"X-Panel": ""}, {"Content-Type": "text/plain"}, {"Origin": "https://seite.test.boese.test"}} {
		c.kopf = k
		c.f("alles", j{}, 403)
		c.f("einladen", j{}, 403)
	}
	c.kopf = nil
	if w := c.roh("GET", "/admin/api/alles", ""); w.Code != 404 || strings.Contains(w.Body.String(), "Chefin") {
		t.Fatal("GET verraet etwas", w.Code)
	}
	x := &gast{t: t, h: c.h}
	for _, w := range []string{"alles", "links", "passwort", "einladen", "zurueck", "weg", "raus"} {
		x.f(w, j{}, 401)
	}
	x.keks = &http.Cookie{Name: keks, Value: zufall()}
	x.f("alles", j{}, 401)
}

func TestRaten(t *testing.T) {
	p, c := neu(t)
	x := &gast{t: t, h: c.h, ip: "1.2.3.4"}
	var wg sync.WaitGroup
	var mu sync.Mutex
	n := map[int]int{}
	for i := 0; i < 60; i++ { // gleichzeitig, damit niemand an der Bremse vorbeirutscht
		wg.Add(1)
		go func() {
			defer wg.Done()
			y := *x
			w := y.roh("POST", "/admin/api/rein", fmt.Sprintf(`{"name":"Chefin","pass":"falsch%d"}`, i))
			mu.Lock()
			n[w.Code]++
			mu.Unlock()
		}()
	}
	wg.Wait()
	if n[401] != maxFehl || n[429] != 60-maxFehl {
		t.Fatal(n)
	}
	x.f("rein", j{"name": "Chefin", "pass": gutPass}, 429)
	x.kopf = map[string]string{"X-Forwarded-For": "7.7.7.7, 1.2.3.4"} // vorgetaeuschter Absender hilft nicht
	x.f("rein", j{"name": "Chefin", "pass": gutPass}, 429)
	y := &gast{t: t, h: c.h, ip: "5.5.5.5"} // andere sind nicht ausgesperrt
	y.f("rein", j{"name": "chefin", "pass": gutPass}, 200)
	p.jetzt = func() time.Time { return time.Now().Add(sperre + time.Minute) }
	x.kopf = nil
	x.f("rein", j{"name": "Chefin", "pass": gutPass}, 200)
	p.jetzt = func() time.Time { return time.Now().Add(8 * 24 * time.Hour) }
	x.f("alles", j{}, 401)
	z := &gast{t: t, h: c.h, ip: "8.8.8.8"}
	a := z.f("rein", j{"name": "Chefin", "pass": "nein"}, 401)["fehler"]
	if b := z.f("rein", j{"name": "Niemand", "pass": "nein"}, 401)["fehler"]; a != b {
		t.Fatal("verraet, wen es gibt")
	}
}

func TestEinladungen(t *testing.T) {
	p, c := neu(t)
	e := c.f("einladen", j{}, 200)["code"]
	x := &gast{t: t, h: c.h}
	x.f("einloesen", j{"code": e, "name": "Chefin", "pass": gutPass2}, 409) // niemanden uebernehmen
	x.f("einloesen", j{"code": e, "name": "CHEFIN", "pass": gutPass2}, 409)
	x.f("einloesen", j{"code": e, "name": "<b>x</b>", "pass": gutPass2}, 400)
	for _, s := range []string{"kurz", "aaaaaaaaaaaaaaaa", "Passwort-2026!", "Mo-ist-super-toll"} {
		x.ip += "1"
		x.ip = fmt.Sprintf("4.4.4.%d", len(x.ip))
		x.f("einloesen", j{"code": e, "name": "Mo", "pass": s}, 400)
	}
	p.jetzt = func() time.Time { return time.Now().Add(49 * time.Hour) }
	x.ip = "3.3.3.3"
	x.f("einloesen", j{"code": e, "name": "Mo", "pass": gutPass2}, 403)
	p.jetzt = time.Now
	var wg sync.WaitGroup
	ok := make(chan int, 8)
	for i := 0; i < 8; i++ { // dieselbe Einladung gleichzeitig
		wg.Add(1)
		go func() {
			defer wg.Done()
			y := gast{t: t, h: c.h, ip: fmt.Sprintf("2.2.2.%d", i+1)}
			ok <- y.roh("POST", "/admin/api/einloesen", fmt.Sprintf(`{"code":%q,"name":"Leute%d","pass":%q}`, e, i, gutPass2)).Code
		}()
	}
	wg.Wait()
	n := 0
	for i := 0; i < 8; i++ {
		if <-ok == 200 {
			n++
		}
	}
	if n != 1 {
		t.Fatal(n, "Leute mit einer Einladung")
	}
	// zurueckgezogene Einladung gilt nicht mehr
	z := c.f("einladen", j{}, 200)["code"]
	c.f("zurueck", j{"id": c.f("alles", j{}, 200)["einladungen"].([]any)[0].(map[string]any)["id"]}, 200)
	(&gast{t: t, h: c.h, ip: "2.2.3.3"}).f("einloesen", j{"code": z, "name": "Weg", "pass": gutPass2}, 403)
	// Chef-Code vom Server setzt das Passwort neu und wirft alte Sitzungen raus
	k := zufall()
	schreibe(chefDatei(p.ordner), []byte(fingerab(k)))
	n2 := &gast{t: t, h: c.h, ip: "6.6.6.6"}
	n2.f("einloesen", j{"code": k, "name": "Chefin", "pass": gutPass2}, 200)
	c.f("alles", j{}, 401)
}

func TestLinks(t *testing.T) {
	_, c := neu(t)
	for _, l := range []Link{{"web", "x", "javascript:alert(1)"}, {"web", "x", "http://a.de"}, {"web", "x", "https://a@b.de"}, {"web", "x", "https://a.de/\"onclick=1"}, {"web", "x", "//a.de"}, {"web", "x", "data:text/html,x"}, {"web", "x", "https://a.de:22/"}, {"web", "x", " "}, {"web", "", "https://a.de"}, {"web", "a\u202eb", "https://a.de"},
		{"instagram", "x", "https://instagram.com.boese.de/a"}, {"instagram", "x", "https://boeseinstagram.com/a"}, {"quatsch", "x", "https://a.de"}, {"web", strings.Repeat("a", 41), "https://a.de"}} {
		c.f("links", j{"links": []Link{l}, "stand": 0}, 400)
	}
	c.f("links", j{"links": make([]Link, 25), "stand": 0}, 400)
	c.f("links", j{"links": []Link{{"web", "<img src=x onerror=alert(1)>", "https://a.de/ü?x=1"}}, "stand": 0}, 200) // wird als Text gezeigt
	if w := c.roh("GET", "/links.json", ""); strings.Contains(w.Body.String(), "<img") {
		t.Fatal("ungeschuetzt")
	}
	if w := c.roh("POST", "/admin/api/links", `{"links":[],"stand":1,"chef":true}`); w.Code != 400 {
		t.Fatal(w.Code)
	}
	if w := c.roh("POST", "/admin/api/links", `{"links":[{"name":"`+strings.Repeat("a", 40000)+`"}]}`); w.Code != 400 {
		t.Fatal(w.Code)
	}
}

func TestPasswort(t *testing.T) {
	_, c := neu(t)
	zwei := &gast{t: t, h: c.h}
	zwei.f("rein", j{"name": "Chefin", "pass": gutPass}, 200)
	c.f("passwort", j{"alt": "falsch", "neu": gutPass2}, 403)
	c.f("passwort", j{"alt": gutPass, "neu": gutPass2}, 200)
	c.f("alles", j{}, 200)
	zwei.f("alles", j{}, 401)
	k := *c.keks
	c.f("raus", j{}, 200)
	c.keks = &k
	c.f("alles", j{}, 401) // alter Keks gilt nach dem Abmelden nicht mehr
}

func TestDateien(t *testing.T) {
	_, c := neu(t)
	for p, s := range map[string]int{"/admin/": 200, "/admin/panel.js": 200, "/admin": 301, "/admin/../main.go": 0, "/admin/%2e%2e/main.go": 0, "/admin/panel.json": 404, "/admin/.git": 404} {
		w := c.roh("GET", p, "")
		if s == 0 && w.Code == 200 || s > 0 && w.Code != s {
			t.Error(p, w.Code)
		}
	}
}
