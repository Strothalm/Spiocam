// Demiurge-Server: haelt eine gemeinsame Welt und liefert das Spiel gleich mit aus.
package main

import (
	"archive/zip"
	"bytes"
	"context"
	_ "embed"
	"errors"
	"flag"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"demiurge/server"
)

//go:embed spiel.zip
var paket []byte

func umgebung(k, sonst string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return sonst
}

func halt(a ...any) {
	fmt.Println(a...)
	if os.Getenv("DEMIURGE_OHNE_WARTEN") == "" && len(os.Args) < 2 && os.PathSeparator == '\\' { // Doppelklick: das Fenster soll nicht einfach verschwinden
		fmt.Println("Zum Schließen Enter drücken.")
		_, _ = fmt.Scanln()
	}
	os.Exit(1)
}

func main() {
	eigen, _ := os.Executable()
	port := flag.String("port", umgebung("DEMIURGE_PORT", "7777"), "Port")
	host := flag.String("host", umgebung("DEMIURGE_HOST", ""), "nur auf dieser Adresse lauschen, zum Beispiel 127.0.0.1 hinter einem Webserver")
	ordner := flag.String("ordner", umgebung("DEMIURGE_ORDNER", filepath.Join(filepath.Dir(eigen), "demiurge-welt")), "Ordner für Welt und Sicherungen")
	pass := flag.String("passwort", os.Getenv("DEMIURGE_PASSWORT"), "Passwort für Mitspieler (leer: wird erfunden und gemerkt)")
	offen := flag.Bool("offen", false, "ohne Passwort, jeder mit der Adresse darf rein")
	viele := flag.Int("max", 8, "höchstens so viele Mitspieler")
	eine := flag.Bool("eine-welt", false, "nur eine Welt mit Adresse und Passwort, ohne Runden und Codes")
	spass := flag.String("serverpasswort", os.Getenv("DEMIURGE_SERVERPASSWORT"), "Passwort für den ganzen Server, ohne das niemand hineinkommt (leer: steht in serverpasswort.txt im Ordner, sonst keins)")
	flag.Parse()
	einzeln := *eine || *offen || *pass != ""
	if err := os.MkdirAll(*ordner, 0o700); err != nil {
		halt("Der Ordner lässt sich nicht anlegen:", err)
	}
	if *offen {
		*pass = ""
	} else if einzeln && *pass == "" {
		var err error
		if *pass, err = server.Gemerkt(*ordner); err != nil {
			halt("Das Passwort lässt sich nicht speichern:", err)
		}
	}
	z, err := zip.NewReader(bytes.NewReader(paket), int64(len(paket)))
	if err != nil {
		halt("Die Spieldateien sind beschädigt:", err)
	}
	log := func(t string) { fmt.Println(time.Now().Format("02.01. 15:04"), t) }
	if !einzeln {
		if *pass = *spass; *pass == "" {
			*pass = server.GemerktesServerPasswort(*ordner)
		}
	}
	e := server.Einstellungen{Dateien: z, Ordner: *ordner, Passwort: *pass, Max: *viele, Log: log}
	var s interface {
		http.Handler
		Schluss() error
	}
	if einzeln {
		s, err = server.Neu(e)
	} else {
		s, err = server.NeuRaeume(e)
	}
	if err != nil {
		halt(err)
	}
	l, err := net.Listen("tcp", net.JoinHostPort(*host, *port))
	if err != nil {
		halt("Port "+*port+" ist schon belegt. Läuft der Server schon? Sonst: demiurge-server -port 7778\n", err)
	}
	fmt.Println("Demiurge-Server läuft.")
	fmt.Println()
	fmt.Println("  Auf diesem Rechner:   http://localhost:" + *port)
	if *host == "" {
		for _, a := range server.Adressen(*port) {
			fmt.Println("  Für Mitspieler:       " + a)
		}
	}
	if !einzeln {
		fmt.Println("  Runden:               jeder legt im Spiel eine an und gibt den Code weiter")
		if *pass != "" {
			fmt.Println("  Server-Passwort:      ist gesetzt")
		} else {
			fmt.Println("  Server-Passwort:      keins, jeder mit der Adresse kann hier spielen")
		}
	} else if *pass == "" {
		fmt.Println("  Passwort:             keins")
	} else {
		fmt.Println("  Passwort:             " + *pass)
	}
	fmt.Println("  Gespeichert in:       " + *ordner)
	fmt.Println()
	fmt.Println("Beenden mit Strg+C. Gespeichert wird laufend von selbst.")
	h := &http.Server{Handler: s, ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 2 * time.Minute, MaxHeaderBytes: 16 << 10}
	aus, stopp := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stopp()
	go func() {
		if err := h.Serve(l); err != nil && !errors.Is(err, http.ErrServerClosed) {
			halt(err)
		}
	}()
	<-aus.Done()
	if err := s.Schluss(); err != nil {
		halt("Speichern ging nicht:", err)
	}
	k, f := context.WithTimeout(context.Background(), 3*time.Second)
	defer f()
	_ = h.Shutdown(k)
	log("Gespeichert. Bis bald!")
}
