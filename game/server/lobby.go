package server

import (
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"time"
)

// lobbyart sagt, wer in eine Runde darf. Art "" heisst nur mit Code (Runden von frueher), "o" oeffentlich, "p" privat mit Passwort.
// Oeffentliche und private stehen in der Liste des Servers. Steht in runde.json neben der Welt.
type lobbyart struct {
	Art  string  `json:"art,omitempty"`
	Name string  `json:"name,omitempty"`
	Salz []byte  `json:"salz,omitempty"`
	Pass []byte  `json:"pass,omitempty"`
	Raus []sperr `json:"raus,omitempty"` // vom Gastgeber hinausgeworfen
}
type sperr struct {
	Ich  string `json:"ich"`
	Name string `json:"name"`
}

const rundeDatei = "runde.json"

func (l *lobbyart) gemisch(pass string) []byte {
	b, _ := pbkdf2.Key(sha256.New, pass, l.Salz, 60000, 32)
	return b
}

// setze nimmt neue Angaben an. Privat geht nur mit Passwort; ohne Angabe bleibt das alte.
func (l *lobbyart) setze(art, name, pass string) bool {
	if art != "o" && art != "p" || len(pass) > 200 || art == "p" && pass == "" && l.Pass == nil {
		return false
	}
	if l.Art, l.Name = art, kurz(name, 30); art == "o" {
		l.Salz, l.Pass = nil, nil
	} else if pass != "" {
		l.Salz = make([]byte, 16)
		_, _ = rand.Read(l.Salz)
		l.Pass = l.gemisch(pass)
	}
	return true
}

func (l *lobbyart) gesperrt(ich string) bool {
	for _, x := range l.Raus {
		if x.Ich == ich {
			return true
		}
	}
	return false
}

func liesArt(ordner string) (l lobbyart, err error) {
	b, err := os.ReadFile(filepath.Join(ordner, rundeDatei))
	if os.IsNotExist(err) {
		return l, nil
	}
	if err == nil {
		err = json.Unmarshal(b, &l)
	}
	return l, err
}

func (l *lobbyart) sichere(ordner string) error {
	b, err := json.Marshal(l)
	if err != nil {
		return err
	}
	return schreibe(filepath.Join(ordner, rundeDatei), b)
}

// einlass entscheidet, ob jemand mit dem richtigen Code auch hinein darf. Wer schon mitgespielt hat, braucht das Passwort nicht noch mal.
func (s *Server) einlass(ich, ip, pass string) string {
	s.mu.Lock()
	defer s.mu.Unlock()
	switch {
	case ich != s.wirt && (s.art.gesperrt(ich) || s.ausIP[ip]):
		return "raus"
	case s.art.Art != "p" || ich == s.wirt && ich != "" || s.leute[ich] != nil:
		return ""
	case pass == "":
		return "lpasswort"
	case len(pass) > 200 || subtle.ConstantTimeCompare(s.art.gemisch(pass), s.art.Pass) != 1:
		return "lfalsch"
	}
	return ""
}

// eintrag beschreibt die Runde fuer die Liste. Gezeigt wird sie nur, wenn man auch hinein kann.
func (s *Server) eintrag() j {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.art.Art == "" || len(s.da) == 0 || s.welt != nil && s.wirtDa() == nil {
		return nil
	}
	g := ""
	if p := s.da[s.gastgeber()]; p != nil && p.n != "?" {
		g = p.n
	}
	return j{"c": s.e.Code, "n": s.art.Name, "g": g, "z": len(s.da), "m": s.e.Max, "p": s.art.Art == "p", "l": s.welt != nil}
}

func (r *Raeume) liste() []j {
	r.mu.Lock()
	defer r.mu.Unlock()
	l := []j{}
	for _, a := range r.offen {
		if a.gaste > 0 {
			if e := a.s.eintrag(); e != nil {
				l = append(l, e)
			}
		}
	}
	sort.Slice(l, func(a, b int) bool {
		if x, y := l[a]["z"].(int), l[b]["z"].(int); x != y {
			return x > y
		}
		return l[a]["c"].(string) < l[b]["c"].(string)
	})
	return l[:min(len(l), 60)]
}

// zeigeArt sagt allen, ob die Runde oeffentlich oder privat ist. Wen er hinausgeworfen hat, erfaehrt nur der Gastgeber.
func (s *Server) zeigeArt() {
	if !s.runde() {
		return
	}
	g := s.gastgeber()
	for id, p := range s.da {
		m := j{"t": "runde", "art": s.art.Art, "name": s.art.Name}
		if id == g {
			l := []string{}
			for _, x := range s.art.Raus {
				l = append(l, x.Name)
			}
			m["raus"] = l
		}
		p.sende(m)
	}
}

// gastgeberTat fuehrt aus, was nur der Gastgeber darf: Art der Runde aendern, jemanden hinauswerfen oder wieder zulassen.
func (s *Server) gastgeberTat(p *spieler, b *botschaft) {
	if !s.runde() || p.id != s.gastgeber() {
		return
	}
	switch b.T {
	case "art":
		if b.Pass != "" { // das Passwort zu verrechnen kostet Zeit
			if time.Since(p.tat) < 300*time.Millisecond {
				return
			}
			p.tat = time.Now()
		}
		var n string
		_ = json.Unmarshal(b.N, &n)
		if !s.art.setze(b.S, n, b.Pass) {
			return
		}
	case "raus":
		q := s.da[b.An]
		if q == nil || q == p {
			return
		}
		if !s.art.gesperrt(q.ich) {
			if s.art.Raus = append(s.art.Raus, sperr{q.ich, q.n}); len(s.art.Raus) > 100 {
				s.art.Raus = s.art.Raus[1:]
			}
		}
		if q.ip != p.ip { // im selben Haushalt haben alle dieselbe Adresse
			if s.ausIP == nil {
				s.ausIP = map[string]bool{}
			}
			s.ausIP[q.ip] = true
		}
		q.sende(j{"t": "nein", "s": "raus", "raum": true})
		delete(s.da, q.id)
		time.AfterFunc(time.Second, q.schluss)
		s.melde()
	case "rein":
		if b.An < 0 || b.An >= len(s.art.Raus) || s.art.Raus[b.An].Name != b.S {
			return
		}
		s.art.Raus = append(s.art.Raus[:b.An:b.An], s.art.Raus[b.An+1:]...)
		s.ausIP = nil
	}
	if err := s.art.sichere(s.e.Ordner); err != nil {
		s.e.Log("Speichern ging nicht: " + err.Error())
	}
	s.zeigeArt()
}
