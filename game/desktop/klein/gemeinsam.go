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
	"time"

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

// besuche schaut erst nach, ob unter der Adresse ein Demiurge-Server antwortet. Sonst staende man vor einer Fehlerseite.
func besuche(u string) {
	da := func() bool {
		c := http.Client{Timeout: 6 * time.Second}
		r, err := c.Get(u)
		if err != nil {
			notiz("Besuch:", err)
			return false
		}
		defer r.Body.Close()
		b, _ := io.ReadAll(io.LimitReader(r.Body, 1<<20))
		return bytes.Contains(b, []byte("window.MEHRSPIELER=1"))
	}()
	amFenster(func() {
		if zu {
			return
		}
		if da {
			gehe(u)
		} else {
			js(`if(location.host==="` + host + `")Menu.unerreichbar()`)
		}
	})
}

// runde legt beim Server ein neues Spiel an (ohne Code) oder fragt, ob es den Code gibt. Die Antwort geht an Menu.runde.
func runde(code string) {
	aus := map[string]string{"fehler": "weg"}
	c := http.Client{Timeout: 8 * time.Second}
	q, err := http.NewRequest(http.MethodPost, vermittlung+"/runde", nil)
	if code != "" {
		q, err = http.NewRequest(http.MethodGet, vermittlung+"/runde?code="+url.QueryEscape(code), nil)
	}
	if err == nil {
		q.Header.Set("X-Demiurge", "1")
		var r *http.Response
		if r, err = c.Do(q); err == nil {
			var m map[string]string
			if err = json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&m); err == nil {
				aus = map[string]string{"code": m["code"], "fehler": m["fehler"], "url": vermittlung + "/"}
			}
			r.Body.Close()
		}
	}
	if err != nil {
		notiz("Runde:", err)
	}
	b, _ := json.Marshal(aus)
	amFenster(func() {
		if !zu {
			js(`if(location.host==="` + host + `")Menu.runde(` + string(b) + `)`)
		}
	})
}
