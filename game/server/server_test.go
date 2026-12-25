package server

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/coder/websocket"
)

var seiten_ = fstest.MapFS{"index.html": {Data: []byte(`<html><script src="addons/liste.js"></script>`)}, "js/game.js": {Data: []byte("1")}}

func auf(t *testing.T, pass string) (*Server, *httptest.Server) {
	t.Helper()
	s, err := Neu(Einstellungen{Dateien: seiten_, Ordner: t.TempDir(), Passwort: pass, Max: 2})
	if err != nil {
		t.Fatal(err)
	}
	h := httptest.NewServer(s)
	t.Cleanup(func() { _ = s.Schluss(); h.Close() })
	return s, h
}

type mensch struct {
	t *testing.T
	c *websocket.Conn
}

func rein_(t *testing.T, h *httptest.Server, pass, ich string) *mensch {
	t.Helper()
	k, f := context.WithTimeout(context.Background(), 3*time.Second)
	defer f()
	c, _, err := websocket.Dial(k, "ws"+strings.TrimPrefix(h.URL, "http")+"/ws", nil)
	if err != nil {
		t.Fatal(err)
	}
	c.SetReadLimit(8 << 20)
	t.Cleanup(func() { c.CloseNow() })
	m := &mensch{t, c}
	m.sag(`{"t":"hallo","pass":"` + pass + `","ich":"` + ich + `"}`)
	return m
}
func (m *mensch) sag(s string) {
	k, f := context.WithTimeout(context.Background(), 3*time.Second)
	defer f()
	if err := m.c.Write(k, websocket.MessageText, []byte(s)); err != nil {
		m.t.Fatal(err)
	}
}

// hoert wartet auf die naechste Nachricht dieser Art.
// beginnt geht durch die Lobby und legt die Welt an.
func (m *mensch) beginnt() {
	m.sag(`{"t":"bereit","n":"A","h":"0","v":true}`)
	m.sag(`{"t":"los"}`)
	m.hoert("los")
	m.sag(`{"t":"neu","v":true,"welt":` + welt + `}`)
}

func (m *mensch) hoert(art string) map[string]any {
	m.t.Helper()
	k, f := context.WithTimeout(context.Background(), 3*time.Second)
	defer f()
	for {
		_, b, err := m.c.Read(k)
		if err != nil {
			m.t.Fatalf("warte auf %s: %v", art, err)
		}
		var v map[string]any
		_ = json.Unmarshal(b, &v)
		if v["t"] == art {
			return v
		}
	}
}

const a, b = "aaaaaaaaaaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbbbbbbbbbb"
const welt = `{"v":1,"seed":7,"ex":"0000","res":{"holz":10},"b":[{"id":1,"t":"zentrum","x":3}],"cit":[],"sea":{"d":[[0,0]]}}`

func TestAendern(t *testing.T) {
	s, h := auf(t, "")
	m := rein_(t, h, "", a)
	m.hoert("will")
	m.beginnt()
	m.hoert("angelegt")
	m.sag(`{"t":"da","n":"A","h":"0","k":"erde"}`)
	for _, f := range []struct{ op, aus string }{
		{`["+","res/holz",5]`, `[["res/holz",15]]`},
		{`["+","res/holz",-99]`, `[["res/holz",0]]`},
		{`["=","b/#2",{"id":2,"t":"haus"}]`, `[["b/#2",{"id":2,"t":"haus"}]]`},
		{`["=","b/#2/l",3]`, `[["b/#2/l",3]]`},
		{`["|","ex","0100"]`, `[["ex","0100"]]`},
		{`["|","ex","0001"]`, `[["ex","0101"]]`},
		{`["+","sea/d/0/1",0.5]`, `[["sea/d/0/1",0.5]]`},
		{`["-","b/#2"]`, `[["b/#2"]]`},
		// Doerfer (+) und ferne Koenigreiche (~) haben besondere Kennungen
		{`["=","df",{"+129_127":{"v":40}}]`, `[["df",{"+129_127":{"v":40}}]]`},
		{`["=","df/+129_127/v",55]`, `[["df/+129_127/v",55]]`},
		{`["=","kg",{"moosgrund~129_127":{"st":1}}]`, `[["kg",{"moosgrund~129_127":{"st":1}}]]`},
	} {
		m.sag(`{"t":"op","n":1,"o":[` + f.op + `]}`)
		g, _ := json.Marshal(m.hoert("op")["o"])
		if string(g) != f.aus {
			t.Errorf("%s: %s statt %s", f.op, g, f.aus)
		}
	}
	// Boeses und Unsinniges darf weder etwas aendern noch den Server umwerfen
	for _, o := range []string{`["=","__proto__/x",1]`, `["=","seed",9]`, `["=","v",2]`, `["=","",1]`, `["=","b/#9/l",1]`, `["=","res",null]`, `["+","res/holz","x"]`, `["-","b"]`, `["=","a/b/c/d/e/f/g/h/i/j",1]`, `[]`, `[1,2,3]`, `["=","x y",1]`, `["=","b/#5",{"constructor":1}]`} {
		m.sag(`{"t":"op","n":2,"o":[` + o + `]}`)
	}
	m.sag(`{"t":"op","n":3,"o":[["=","town","<img src=x>"]]}`)
	for {
		v := m.hoert("op")
		if v["n"] == 3.0 {
			if g, _ := json.Marshal(v["o"]); !strings.Contains(string(g), "‹img src=x›") {
				t.Errorf("spitze Klammern: %s", g)
			}
			break
		}
	}
	s.mu.Lock()
	w, _ := json.Marshal(s.welt)
	s.mu.Unlock()
	if !strings.Contains(string(w), `"seed":7`) || !strings.Contains(string(w), `"zentrum"`) || strings.Contains(string(w), "constructor") {
		t.Errorf("Welt beschaedigt: %s", w)
	}
	if err := s.speichern(); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(s.e.Ordner, "welt.json")); err != nil {
		t.Fatal(err)
	}
	z, err := Neu(Einstellungen{Dateien: seiten_, Ordner: s.e.Ordner})
	if err != nil {
		t.Fatal(err)
	}
	x, _ := json.Marshal(z.welt)
	if string(x) != string(w) {
		t.Errorf("nach dem Laden anders:\n%s\n%s", w, x)
	}
}

func TestPasswort(t *testing.T) {
	_, h := auf(t, "geheim")
	if s := rein_(t, h, "", a).hoert("nein")["s"]; s != "passwort" {
		t.Error(s)
	}
	rein_(t, h, "geheim", a).hoert("will")
	n := 0
	for range 12 {
		c := make(chan string, 1)
		m := rein_(t, h, "falsch", b)
		go func() { c <- m.hoert("nein")["s"].(string) }()
		if <-c == "warten" {
			n++
		}
	}
	if n < 3 {
		t.Error("Raten wird nicht gebremst", n)
	}
	if s := rein_(t, h, "geheim", b).hoert("nein")["s"]; s != "warten" {
		t.Error("Sperre gilt nicht", s)
	}
}

func TestVollUndFremd(t *testing.T) {
	_, h := auf(t, "")
	rein_(t, h, "", a).hoert("will")
	rein_(t, h, "", b).hoert("will")
	if s := rein_(t, h, "", "cccccccccccccccccccccccc").hoert("nein")["s"]; s != "voll" {
		t.Error(s)
	}
	_, h2 := auf(t, "")
	if s := rein_(t, h2, "", "kurz").hoert("nein")["s"]; s != "kennung" {
		t.Error(s)
	}
	_, r, err := websocket.Dial(context.Background(), "ws"+strings.TrimPrefix(h.URL, "http")+"/ws", &websocket.DialOptions{HTTPHeader: http.Header{"Origin": {"https://boese.example"}}})
	if err == nil || r == nil || r.StatusCode != http.StatusForbidden {
		t.Error("fremde Seite darf sich verbinden")
	}
	for p, c := range map[string]int{"/": 200, "/js/game.js": 200, "/js/": 404, "/welt.json": 404, "/../welt.json": 404, "/passwort.txt": 404} {
		r, err := http.Get(h.URL + p)
		if err != nil {
			t.Fatal(err)
		}
		r.Body.Close()
		if r.StatusCode != c {
			t.Errorf("%s: %d", p, r.StatusCode)
		}
	}
}

func TestRunden(t *testing.T) {
	d := t.TempDir()
	_ = os.WriteFile(filepath.Join(d, "welt.json"), []byte(`{"v":1,"nr":3,"ende":0,"welt":`+welt+`,"leute":{}}`), 0o600)
	_ = os.WriteFile(filepath.Join(d, "passwort.txt"), []byte("ab3cd-ef4gh\n"), 0o600)
	r, err := NeuRaeume(Einstellungen{Dateien: seiten_, Ordner: d})
	if err != nil {
		t.Fatal(err)
	}
	h := httptest.NewServer(r)
	defer h.Close()
	neu := func(kopf string) (int, string) {
		q, _ := http.NewRequest("POST", h.URL+"/runde", nil)
		if kopf != "" {
			q.Header.Set("X-Demiurge", kopf)
		}
		a, err := http.DefaultClient.Do(q)
		if err != nil {
			t.Fatal(err)
		}
		defer a.Body.Close()
		var m map[string]string
		_ = json.NewDecoder(a.Body).Decode(&m)
		return a.StatusCode, m["code"]
	}
	if n, _ := neu(""); n != 403 {
		t.Error("fremde Seite legt Runden an", n)
	}
	_, c1 := neu("1")
	_, c2 := neu("1")
	if len(c1) != 6 || c1 == c2 {
		t.Fatal(c1, c2)
	}
	x := rein_(t, h, c1, a)
	if v := x.hoert("will"); v["code"] != c1 || v["welt"] != nil {
		t.Error(v)
	}
	x.beginnt()
	x.hoert("angelegt")
	x.sag(`{"t":"da","n":"A","h":"0","k":"erde"}`)
	y := rein_(t, h, strings.ToLower(c1[:3])+" - "+c1[3:], b) // so wie man ihn eben eintippt
	if v := y.hoert("will"); v["welt"] == nil {
		t.Error("nicht dieselbe Welt")
	}
	if v := rein_(t, h, c2, b).hoert("will"); v["welt"] != nil {
		t.Error("Runden vermischen sich")
	}
	if v := rein_(t, h, "ab3cd-ef4gh", b).hoert("will"); v["welt"] == nil {
		t.Error("alte Welt ist weg")
	}
	for _, p := range []string{"../runden/AB", "runden", "ZZZZZZ", "%2e%2e"} {
		if v := rein_(t, h, p, b).hoert("nein"); v["s"] != "falsch" {
			t.Error(p, v)
		}
	}
	x.c.CloseNow()
	y.c.CloseNow()
	time.Sleep(200 * time.Millisecond)
	r.raeumAuf(0, 0) // alles leer: Runde 1 bleibt gespeichert, die nie begonnene Runde 2 darf weg
	if v := rein_(t, h, c1, a).hoert("will"); v["welt"] == nil {
		t.Error("Welt nach dem Schliessen verloren")
	}
	q, _ := http.Get(h.URL + "/runde?code=" + c1)
	if q.StatusCode != 200 {
		t.Error(q.StatusCode)
	}
	n := 0
	for range 14 {
		if s, _ := neu("1"); s == 429 {
			n++
		}
	}
	if n == 0 {
		t.Error("Anlegen wird nicht gebremst")
	}
	if err := r.Schluss(); err != nil {
		t.Error(err)
	}
}

func TestLobby(t *testing.T) {
	s, err := Neu(Einstellungen{Dateien: seiten_, Ordner: t.TempDir()})
	if err != nil {
		t.Fatal(err)
	}
	h := httptest.NewServer(s)
	defer h.Close()
	x := rein_(t, h, "", a)
	x.hoert("will")
	y := rein_(t, h, "", b)
	if v := y.hoert("will"); len(v["lobby"].([]any)) != 2 {
		t.Error(v)
	}
	x.sag(`{"t":"bereit","n":"Mira","h":"1-2","v":true}`)
	x.sag(`{"t":"los"}`)                     // zu frueh: der andere sucht noch
	x.sag(`{"t":"neu","welt":` + welt + `}`) // und ohne Freigabe geht gar nichts
	time.Sleep(200 * time.Millisecond)
	y.sag(`{"t":"bereit","n":"Jon","h":"3","v":true}`)
	y.sag(`{"t":"los"}`) // nicht der Gastgeber
	time.Sleep(200 * time.Millisecond)
	s.mu.Lock()
	if s.welt != nil || s.start != 0 {
		t.Error("zu frueh begonnen")
	}
	l := s.lobby()
	s.mu.Unlock()
	if l[0]["n"] != "Mira" || l[0]["g"] != true || l[1]["f"] != true || l[1]["g"] != false {
		t.Error(l)
	}
	x.sag(`{"t":"los"}`)
	x.hoert("los")
	x.sag(`{"t":"neu","v":true,"welt":` + welt + `}`)
	x.hoert("angelegt")
	if v := y.hoert("will"); v["start"] != true || v["film"] != true || v["welt"] == nil {
		t.Error("der andere faengt nicht mit an", v["start"], v["film"])
	}
	_ = s.Schluss()
}

func TestHost(t *testing.T) {
	frist = 700 * time.Millisecond
	defer func() { frist = time.Minute }()
	r, err := NeuRaeume(Einstellungen{Dateien: seiten_, Ordner: t.TempDir()})
	if err != nil {
		t.Fatal(err)
	}
	h := httptest.NewServer(r)
	defer h.Close()
	post := func(was string) string {
		q, _ := http.NewRequest("POST", h.URL+"/runde"+was, nil)
		q.Header.Set("X-Demiurge", "1")
		a, err := http.DefaultClient.Do(q)
		if err != nil {
			t.Fatal(err)
		}
		defer a.Body.Close()
		var m map[string]string
		_ = json.NewDecoder(a.Body).Decode(&m)
		return m["code"]
	}
	da := `{"t":"da","n":"A","h":"0","k":"erde"}`
	c := post("")
	x := rein_(t, h, c, a)
	x.hoert("will")
	x.beginnt()
	x.hoert("angelegt")
	x.sag(da)
	y := rein_(t, h, c, b)
	y.hoert("will")
	y.sag(da)
	x.c.CloseNow() // nur kurz weg
	y.hoert("pause")
	x = rein_(t, h, c, a)
	x.hoert("will")
	y.hoert("weiter")
	x.c.CloseNow() // laenger weg
	if v := y.hoert("nein"); v["s"] != "hostweg" {
		t.Error(v)
	}
	if v := rein_(t, h, c, b).hoert("nein"); v["s"] != "host" {
		t.Error("ohne Host hinein", v)
	}
	x = rein_(t, h, c, a)
	if v := x.hoert("will"); v["welt"] == nil {
		t.Error("Welt weg")
	}
	y = rein_(t, h, c, b)
	y.hoert("will")
	x.sag(`{"t":"tschuess"}`) // geht mit Absicht: sofort
	if v := y.hoert("nein"); v["s"] != "hostweg" {
		t.Error(v)
	}
	k := post("?kopie=" + c)
	if len(k) != 6 || k == c {
		t.Fatal("Kopie", k)
	}
	if v := rein_(t, h, k, b).hoert("will"); v["welt"] == nil {
		t.Error("Kopie ist leer")
	}
	if v := rein_(t, h, c, b).hoert("nein"); v["s"] != "host" {
		t.Error(v)
	}
	if k := post("?kopie=ZZZZZZ"); k != "" {
		t.Error("Kopie aus dem Nichts")
	}
	if err := r.Schluss(); err != nil {
		t.Error(err)
	}
}

func TestServerPasswort(t *testing.T) {
	d := t.TempDir()
	if err := os.WriteFile(filepath.Join(d, "serverpasswort.txt"), []byte("Gehäim & 7\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	r, err := NeuRaeume(Einstellungen{Dateien: seiten_, Ordner: d, Passwort: GemerktesServerPasswort(d)})
	if err != nil {
		t.Fatal(err)
	}
	h := httptest.NewServer(r)
	defer func() { _ = r.Schluss(); h.Close() }()
	ruf := func(art, pfad, pass string) (int, map[string]any) {
		q, _ := http.NewRequest(art, h.URL+pfad, nil)
		q.Header.Set("X-Demiurge", "1")
		if pass != "" {
			q.Header.Set(kopfPass, pass)
		}
		a, err := http.DefaultClient.Do(q)
		if err != nil {
			t.Fatal(err)
		}
		defer a.Body.Close()
		m := map[string]any{}
		_ = json.NewDecoder(a.Body).Decode(&m)
		return a.StatusCode, m
	}
	const gut = `"Geh\u00e4im & 7"`
	if _, m := ruf("GET", "/status", ""); m["fehler"] != "spasswort" || m["online"] != nil {
		t.Fatal("ohne Passwort", m)
	}
	if c, m := ruf("POST", "/runde", ""); c != 403 || m["code"] != nil {
		t.Fatal("Runde ohne Passwort", c, m)
	}
	if _, m := ruf("GET", "/status", gut); m["fehler"] != "" || m["online"] != 0.0 {
		t.Fatal("mit Passwort", m)
	}
	_, m := ruf("POST", "/runde", gut)
	code, _ := m["code"].(string)
	if len(code) != 6 {
		t.Fatal("keine Runde", m)
	}
	const ich = "abcdefabcdef1234"
	if s := rein_(t, h, code, ich).hoert("nein")["s"]; s != "spasswort" {
		t.Fatal("mit Code, ohne Passwort:", s)
	}
	if s := rein_(t, h, code+`","spass":"Gehäim & 7`, ich).hoert("will")["code"]; s != code {
		t.Fatal("mit beidem:", s)
	}
	if _, m := ruf("GET", "/status", gut); m["lobbys"] != 1.0 || m["online"] != 1.0 {
		t.Fatal("Zahlen", m)
	}
	for range 15 { // raten wird gebremst
		ruf("GET", "/status", `"x"`)
	}
	if _, m := ruf("GET", "/status", gut); m["fehler"] != "warten" {
		t.Fatal("Raten nicht gebremst", m)
	}
}

func TestLobbyArt(t *testing.T) {
	r, err := NeuRaeume(Einstellungen{Dateien: seiten_, Ordner: t.TempDir(), Max: 4})
	if err != nil {
		t.Fatal(err)
	}
	h := httptest.NewServer(r)
	defer func() { _ = r.Schluss(); h.Close() }()
	neu := func(inhalt, zusatz, ich string) (int, string) {
		q, _ := http.NewRequest("POST", h.URL+"/runde"+zusatz, strings.NewReader(inhalt))
		q.Header.Set("X-Demiurge", "1")
		q.Header.Set("X-Demiurge-Ich", ich)
		a, err := http.DefaultClient.Do(q)
		if err != nil {
			t.Fatal(err)
		}
		defer a.Body.Close()
		m := map[string]string{}
		_ = json.NewDecoder(a.Body).Decode(&m)
		return a.StatusCode, m["code"]
	}
	liste := func() []any {
		a, err := http.Get(h.URL + "/status?lobbys=1")
		if err != nil {
			t.Fatal(err)
		}
		defer a.Body.Close()
		m := map[string]any{}
		_ = json.NewDecoder(a.Body).Decode(&m)
		l, _ := m["liste"].([]any)
		return l
	}
	const w, a, b = "wirtwirtwirt1234", "gastgastgast1234", "fremdfremd123456"
	if c, _ := neu(`{"art":"p","name":"x"}`, "", ""); c != 400 {
		t.Fatal("privat ohne Passwort", c)
	}
	_, still := neu("", "", "")
	_, priv := neu(`{"art":"p","name":"<b>Burg</b>","pass":"geheim"}`, "", "")
	if len(still) != 6 || len(priv) != 6 || len(liste()) != 0 {
		t.Fatal("leere Runden duerfen nicht in der Liste stehen", liste())
	}
	rein_(t, h, still, b).hoert("will")
	wirt := rein_(t, h, priv+`","lpass":"geheim`, w)
	wirt.hoert("will")
	l := liste()
	if len(l) != 1 {
		t.Fatal("Liste", l)
	}
	if e := l[0].(map[string]any); e["p"] != true || e["c"] != priv || strings.Contains(e["n"].(string), "<") || strings.Contains(fmt.Sprint(e), "geheim") {
		t.Fatal("Eintrag", e)
	}
	for p, soll := range map[string]string{"": "lpasswort", "falsch": "lfalsch"} {
		if s := rein_(t, h, priv+`","lpass":"`+p, a).hoert("nein")["s"]; s != soll {
			t.Fatal(p, s)
		}
	}
	gast := rein_(t, h, priv+`","lpass":"geheim`, a)
	id := gast.hoert("will")["id"]
	gast.sag(`{"t":"art","s":"o","n":"meins"}`) // darf nur der Gastgeber
	gast.sag(fmt.Sprintf(`{"t":"raus","an":%v}`, 2))
	gast.sag(`{"t":"ich","d":{"name":"Gast"}}`)
	wirt.beginnt_(gast)
	if e := liste()[0].(map[string]any); e["p"] != true || e["z"] != 2.0 {
		t.Fatal("Gast hat etwas veraendert", e)
	}
	_ = r.offen[priv].s.speichern()
	if c, _ := neu("", "?kopie="+priv, b); c != 404 {
		t.Fatal("Fremder kopiert privates Spiel", c)
	}
	if c, _ := neu("", "?kopie="+priv, a); c != 200 {
		t.Fatal("Mitspieler darf kopieren", c)
	}
	gast.c.CloseNow()
	gast = rein_(t, h, priv, a) // wer schon dabei war, braucht das Passwort nicht
	id = gast.hoert("will")["id"]
	wirt.sag(fmt.Sprintf(`{"t":"raus","an":%v}`, id))
	if s := gast.hoert("nein")["s"]; s != "raus" {
		t.Fatal("Rauswurf", s)
	}
	if s := rein_(t, h, priv+`","lpass":"geheim`, a).hoert("nein")["s"]; s != "raus" {
		t.Fatal("kommt wieder herein", s)
	}
	if c, _ := neu("", "?kopie="+priv, a); c != 404 {
		t.Fatal("Hinausgeworfener kopiert", c)
	}
	name := ""
	for name == "" {
		if x, _ := wirt.hoert("runde")["raus"].([]any); len(x) > 0 {
			name = x[0].(string)
		}
	}
	wirt.sag(`{"t":"rein","an":0,"s":"` + name + `"}`)
	time.Sleep(100 * time.Millisecond)
	rein_(t, h, priv, a).hoert("will")
	wirt.sag(`{"t":"art","s":"o","n":"Offen"}`)
	time.Sleep(100 * time.Millisecond)
	rein_(t, h, priv, b).hoert("will")
	if l, err := liesArt(filepath.Join(r.e.Ordner, "runden", priv)); err != nil || l.Art != "o" || l.Name != "Offen" || l.Pass != nil {
		t.Fatal("nicht gespeichert", l, err)
	}
}

// beginnt_ macht beide bereit und legt die Welt an.
func (m *mensch) beginnt_(gast *mensch) {
	m.sag(`{"t":"bereit","n":"Wirt","h":"0","v":true}`)
	gast.sag(`{"t":"bereit","n":"Gast","h":"0","v":true}`)
	time.Sleep(100 * time.Millisecond)
	m.sag(`{"t":"los"}`)
	m.hoert("los")
	m.sag(`{"t":"neu","welt":{"b":[],"cit":[]}}`)
	m.hoert("angelegt")
}
