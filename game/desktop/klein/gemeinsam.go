//go:build windows || darwin

// Was das Programm auf Windows (main.go) und auf dem Mac (mac.go) gemeinsam hat: Spieldateien auspacken, Server fuer Freunde, Runden mit Code.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
	"unicode/utf16"

	"demiurge/server"
)

// Beim Bauen gesetzt: -X main.entwickler=1
var entwickler = ""

// Server fuer Spiele mit Code, zum Beispiel http://spiel.example.de:7777. Beim Bauen gesetzt (DEMIURGE_VERMITTLUNG), steht nicht im Quelltext.
var vermittlung = ""

const host = "demiurge.example"

var (
	name     = "Demiurge"
	seite    = "index.html"
	daten    string
	ordner   string
	bereit   bool
	zu       bool
	beginn   = time.Now()
	marke    = rand.Text() // kennt nur die eigene Seite, nicht die eines fremden Servers
	wirt     *server.Server
	auskunft string
	paket    []byte // spiel.zip
)

// Diese drei setzt jedes System selbst: etwas im Fenster-Faden tun, eine Adresse oeffnen, JavaScript ausfuehren.
var (
	amFenster func(func())
	gehe      func(string)
	js        func(string)
)

// notiz schreibt ein Protokoll, wenn DEMIURGE_PROTOKOLL eine Datei nennt.
func notiz(a ...any) {
	if d := os.Getenv("DEMIURGE_PROTOKOLL"); d != "" {
		if f, err := os.OpenFile(d, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o644); err == nil {
			fmt.Fprintln(f, append([]any{time.Since(beginn).Milliseconds()}, a...)...)
			f.Close()
		}
	}
}

// auspacken legt die Spieldateien in einen Ordner, dessen Name vom Inhalt abhaengt. Alte Fassungen werden entfernt.
func auspacken() error {
	h := sha256.Sum256(paket)
	basis := filepath.Join(daten, "spiel")
	kurz := hex.EncodeToString(h[:6])
	ordner = filepath.Join(basis, kurz)
	fertig := filepath.Join(ordner, ".fertig")
	if _, err := os.Stat(fertig); err != nil {
		z, err := zip.NewReader(bytes.NewReader(paket), int64(len(paket)))
		if err != nil {
			return err
		}
		for _, f := range z.File {
			ziel := filepath.Join(ordner, filepath.FromSlash(f.Name))
			if !strings.HasPrefix(ziel, ordner+string(os.PathSeparator)) || f.FileInfo().IsDir() {
				continue
			}
			if err := os.MkdirAll(filepath.Dir(ziel), 0o755); err != nil {
				return err
			}
			r, err := f.Open()
			if err != nil {
				return err
			}
			b, err := io.ReadAll(r)
			r.Close()
			if err != nil {
				return err
			}
			if err := os.WriteFile(ziel, b, 0o644); err != nil {
				return err
			}
		}
		if err := os.WriteFile(fertig, nil, 0o644); err != nil {
			return err
		}
	}
	if l, err := os.ReadDir(basis); err == nil {
		for _, e := range l {
			if e.IsDir() && e.Name() != kurz && len(e.Name()) == 12 {
				_ = os.RemoveAll(filepath.Join(basis, e.Name()))
			}
		}
	}
	return nil
}

// erweiterungen kopiert den Ordner mit eigenen Addons dazu und nennt alle Eintraege fuer das Spiel.
func erweiterungen(aussen string) []string {
	liste := []string{}
	eigene := filepath.Join(ordner, "eigene")
	_ = os.RemoveAll(eigene)
	l, err := os.ReadDir(aussen)
	if err != nil {
		return liste
	}
	for _, e := range l {
		von := filepath.Join(aussen, e.Name())
		if _, err := os.Stat(filepath.Join(von, "addon.js")); !e.IsDir() || err != nil {
			continue
		}
		if os.CopyFS(filepath.Join(eigene, e.Name()), os.DirFS(von)) == nil {
			liste = append(liste, "eigene/"+url.PathEscape(e.Name())+"/addon.js")
		}
	}
	return liste
}

// gastgeber macht dieses Programm zum Server fuer Freunde und nennt Port, Passwort und Adressen.
func gastgeber() string {
	if wirt != nil {
		return auskunft
	}
	fehler := func(t string, err error) string {
		notiz("Server:", t, err)
		b, _ := json.Marshal(map[string]string{"fehler": t})
		return string(b)
	}
	z, err := zip.NewReader(bytes.NewReader(paket), int64(len(paket)))
	if err != nil {
		return fehler("Der Server ließ sich nicht starten.", err)
	}
	d := filepath.Join(daten, "Server")
	pass, err := server.Gemerkt(d)
	if err != nil {
		return fehler("Der Ordner für die gemeinsame Welt lässt sich nicht anlegen.", err)
	}
	var l net.Listener
	port := ""
	for i := 7777; i < 7787 && l == nil; i++ {
		port = fmt.Sprint(i)
		l, err = net.Listen("tcp", ":"+port)
	}
	if err != nil {
		return fehler("Der Server ließ sich nicht starten.", err)
	}
	s, err := server.Neu(server.Einstellungen{Dateien: z, Ordner: d, Passwort: pass, Max: 8, Log: func(t string) { notiz("Server:", t) }})
	if err != nil {
		l.Close()
		return fehler("Die gemeinsame Welt lässt sich nicht öffnen.", err)
	}
	wirt = s
	go func() { _ = (&http.Server{Handler: s, ReadHeaderTimeout: 10 * time.Second}).Serve(l) }()
	b, _ := json.Marshal(map[string]any{"port": port, "pass": pass, "adr": server.Adressen(port)})
	auskunft = string(b)
	notiz("Server laeuft auf", port)
	return auskunft
}

// anSpiel ruft eine Funktion des Menues auf, aber nur auf der eigenen Seite.
func anSpiel(f string, v ...any) {
	t := make([]string, len(v))
	for i, x := range v {
		b, _ := json.Marshal(x)
		t[i] = string(b)
	}
	amFenster(func() {
		if !zu {
			js(`if(location.host==="` + host + `")Menu.` + f + `(` + strings.Join(t, ",") + `)`)
		}
	})
}

// serverZugang steht in window.demiurge der eigenen Seite. Fremde Server bekommen diese Funktionen nicht.
func serverZugang() string {
	return fmt.Sprintf(`global:%t,server:(i,l,p,v)=>_server("%s",i,JSON.stringify(l||[]),p||"",v?"1":""),runde:(c,u,p,w)=>_runde("%s",c||"",u||"",p||"",w?JSON.stringify(w):"")`, vermittlung != "", marke, marke)
}

// kunde fragt Spielserver. Umleitungen folgt er nicht, sonst koennte das Server-Passwort woanders landen.
func kunde(frist time.Duration) *http.Client {
	return &http.Client{Timeout: frist, Transport: &http.Transport{Proxy: http.ProxyFromEnvironment, ForceAttemptHTTP2: true},
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
}

func frage(c *http.Client, art, u, pass, inhalt string) (*http.Response, error) {
	q, err := http.NewRequest(art, u, strings.NewReader(inhalt))
	if err != nil {
		return nil, err
	}
	q.Header.Set("X-Demiurge", "1")
	if pass != "" {
		var b bytes.Buffer
		for _, z := range pass { // nur ASCII, sonst nimmt HTTP die Zeile nicht an
			if z < 32 || z > 126 || z == '"' || z == '\\' {
				for _, h := range utf16.Encode([]rune{z}) {
					fmt.Fprintf(&b, `\u%04x`, h)
				}
			} else {
				b.WriteRune(z)
			}
		}
		q.Header.Set("X-Demiurge-Passwort", `"`+b.String()+`"`)
	}
	return c.Do(q)
}

// erkunde fragt eine Adresse, ob dort ein Demiurge-Server laeuft. Das Passwort geht erst hin, wenn das feststeht.
func erkunde(u, pass, zusatz string) map[string]any {
	c := kunde(6 * time.Second)
	defer c.CloseIdleConnections()
	hol := func(p string) (map[string]any, int64) {
		t := time.Now()
		r, err := frage(c, http.MethodGet, u+"/status"+zusatz, p, "")
		if err != nil {
			notiz("Server:", err)
			return nil, 0
		}
		ms := time.Since(t).Milliseconds()
		defer r.Body.Close()
		b, _ := io.ReadAll(io.LimitReader(r.Body, 128<<10))
		var m map[string]any
		if r.StatusCode != http.StatusOK || json.Unmarshal(b, &m) != nil || m["demiurge"] == nil {
			return map[string]any{}, 0
		}
		return m, ms
	}
	m, _ := hol("")
	if m == nil {
		return nil
	}
	if len(m) == 0 { // aeltere Server kennen die Frage noch nicht
		r, err := c.Get(u + "/")
		if err != nil {
			return nil
		}
		defer r.Body.Close()
		b, _ := io.ReadAll(io.LimitReader(r.Body, 1<<20))
		if !bytes.Contains(b, []byte("window.MEHRSPIELER=1")) {
			return nil
		}
		return map[string]any{"da": true, "alt": true, "url": u}
	}
	if m["passwort"] != true {
		pass = ""
	}
	n, ms := hol(pass) // die Verbindung steht schon, jetzt stimmt die gemessene Zeit
	if len(n) == 0 {
		return nil
	}
	n["da"], n["url"], n["ms"] = true, u, ms
	return n
}

// schau sucht fuer die Serverliste die erste Adresse, unter der ein Server antwortet. Ohne Adresse ist der globale Server gemeint.
func schau(id, liste, pass, voll string) {
	var l []string
	if json.Unmarshal([]byte(liste), &l) != nil || len(l) == 0 {
		l = []string{vermittlung}
	}
	l = l[:min(len(l), 3)]
	zusatz := ""
	if voll != "" { // mit den Lobbys, die gerade offen sind
		zusatz = "?lobbys=1"
	}
	aus := make([]map[string]any, len(l))
	var w sync.WaitGroup
	for i, u := range l {
		if webadresse(u) {
			w.Go(func() { aus[i] = erkunde(strings.TrimRight(u, "/"), pass, zusatz) })
		}
	}
	w.Wait()
	for _, m := range aus {
		if m != nil {
			anSpiel("server", id, m)
			return
		}
	}
	anSpiel("server", id, map[string]any{"da": false})
}

func webadresse(u string) bool {
	p, err := url.Parse(u)
	return err == nil && (p.Scheme == "http" || p.Scheme == "https") && p.Host != ""
}

// runde legt beim Server ein neues Spiel an (ohne Code, wunsch nennt Art, Name und Passwort) oder fragt, ob es den Code gibt. Die Antwort geht an Menu.runde.
func runde(code, u, pass, wunsch string) {
	if u == "" {
		u = vermittlung
	}
	aus := map[string]string{"fehler": "weg"}
	if u = strings.TrimRight(u, "/"); webadresse(u) {
		c := kunde(8 * time.Second)
		defer c.CloseIdleConnections()
		art, ziel := http.MethodPost, u+"/runde"
		if code != "" {
			art, ziel, wunsch = http.MethodGet, ziel+"?code="+url.QueryEscape(code), ""
		}
		r, err := frage(c, art, ziel, pass, wunsch)
		if err == nil {
			var m map[string]string
			if err = json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&m); err == nil {
				aus = map[string]string{"code": m["code"], "fehler": m["fehler"], "privat": m["privat"], "url": u + "/"}
			}
			r.Body.Close()
		}
		if err != nil {
			notiz("Runde:", err)
		}
	}
	anSpiel("runde", aus)
}
