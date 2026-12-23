package server

import (
	"context"
	"encoding/json"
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

var seiten = fstest.MapFS{"index.html": {Data: []byte(`<html><script src="addons/liste.js"></script>`)}, "js/game.js": {Data: []byte("1")}}

func auf(t *testing.T, pass string) (*Server, *httptest.Server) {
	t.Helper()
	s, err := Neu(Einstellungen{Dateien: seiten, Ordner: t.TempDir(), Passwort: pass, Max: 2})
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
	m.sag(`{"t":"neu","welt":` + welt + `}`)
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
	z, err := Neu(Einstellungen{Dateien: seiten, Ordner: s.e.Ordner})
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
