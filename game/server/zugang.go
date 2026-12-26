package server

import (
	"crypto/subtle"
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

// kopfPass: Mit dieser Zeile schickt das Spiel das Server-Passwort.
const kopfPass = "X-Demiurge-Passwort"

// GemerktesServerPasswort liest das Passwort fuer den ganzen Server. Ohne die Datei hat er keins.
func GemerktesServerPasswort(ordner string) string {
	b, _ := os.ReadFile(filepath.Join(ordner, "serverpasswort.txt"))
	return strings.TrimSpace(string(b))
}

// darf prueft das Server-Passwort. Leer heisst: in Ordnung. Sonst steht da der Grund.
func (r *Raeume) darf(ip, pass string) string { return pruefe(&r.fehl, r.e.Passwort, ip, pass) }

func pruefe(b *bremse, soll, ip, pass string) string {
	switch {
	case soll == "":
		return ""
	case b.zu(ip):
		return "warten"
	case pass == "": // Nachfragen ist kein Rateversuch
		return "spasswort"
	case subtle.ConstantTimeCompare([]byte(pass), []byte(soll)) != 1:
		b.mehr(ip)
		return "sfalsch"
	}
	return ""
}

// passwortAus liest das Server-Passwort aus einer Anfrage. Es kommt kodiert, damit Umlaute heil bleiben.
func passwortAus(q *http.Request) string {
	var s string
	if json.Unmarshal([]byte(q.Header.Get(kopfPass)), &s) != nil {
		return ""
	}
	return s
}

// auskunft beantwortet die Frage der Serverliste: Was bist du, und wie viel ist los? Zahlen gibt es nur mit dem richtigen Passwort.
func auskunft(w http.ResponseWriter, art, soll, grund string, zahlen func() (int, int), liste func() []j) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	m := map[string]any{"demiurge": 1, "art": art, "passwort": soll != "", "fehler": grund}
	if grund == "" {
		m["lobbys"], m["online"] = zahlen()
		if liste != nil {
			m["liste"] = liste()
		}
	}
	_ = json.NewEncoder(w).Encode(m)
}

func (r *Raeume) status(w http.ResponseWriter, q *http.Request) {
	var l func() []j // nur auf Wunsch, aeltere Spiele rechnen mit einer kurzen Antwort
	if q.URL.Query().Get("lobbys") != "" {
		l = r.liste
	}
	auskunft(w, "runden", r.e.Passwort, r.darf(herkunft(q), passwortAus(q)), func() (l, n int) {
		r.mu.Lock()
		defer r.mu.Unlock()
		for _, a := range r.offen {
			if a.gaste > 0 {
				l++
				n += a.gaste
			}
		}
		return
	}, l)
}

func (s *Server) status(w http.ResponseWriter, q *http.Request) {
	auskunft(w, "welt", s.e.Passwort, pruefe(&s.fehl, s.e.Passwort, herkunft(q), passwortAus(q)), func() (l, n int) {
		s.mu.Lock()
		defer s.mu.Unlock()
		if n = len(s.da); n > 0 {
			l = 1
		}
		return
	}, nil)
}
