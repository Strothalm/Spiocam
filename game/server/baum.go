package server

import (
	"encoding/json"
	"math"
	"strconv"
	"strings"
)

// liste ist ein Feld, das sich an Ort und Stelle aendern laesst.
type liste struct{ a []any }

func (l *liste) MarshalJSON() ([]byte, error) {
	if l.a == nil {
		return []byte("[]"), nil
	}
	return json.Marshal(l.a)
}

// packe wandelt gelesenes JSON so um, dass op darin arbeiten kann.
func packe(v any) any {
	switch x := v.(type) {
	case map[string]any:
		for k, w := range x {
			x[k] = packe(w)
		}
	case []any:
		for i, w := range x {
			x[i] = packe(w)
		}
		return &liste{x}
	}
	return v
}

// schluessel laesst nur harmlose Namen zu. Sie landen im Spiel als Eigenschaften und in Knoepfen.
func schluessel(k string) bool {
	if k == "" || len(k) > 64 || k == "__proto__" || k == "constructor" || k == "prototype" {
		return false
	}
	for i := 0; i < len(k); i++ {
		c := k[i]
		if c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || strings.IndexByte("_-:.#~+", c) >= 0 {
			continue
		}
		return false
	}
	return true
}

var spitz = strings.NewReplacer("<", "‹", ">", "›")

func kurz(s string, n int) string {
	r := []rune(strings.TrimSpace(strings.Map(func(c rune) rune {
		if c < 32 || c == 127 {
			return -1
		}
		return c
	}, spitz.Replace(s))))
	if len(r) > n {
		r = r[:n]
	}
	return string(r)
}

// rein prueft alles, was von aussen kommt: keine spitzen Klammern, keine sonderbaren Schluessel, nicht zu tief.
func rein(v any, tiefe int) (any, bool) {
	if tiefe > 14 {
		return nil, false
	}
	switch x := v.(type) {
	case string:
		if len(x) > 8000 {
			return nil, false
		}
		return spitz.Replace(x), true
	case map[string]any:
		for k, w := range x {
			n, ok := rein(w, tiefe+1)
			if !ok || !schluessel(k) {
				return nil, false
			}
			x[k] = n
		}
	case []any:
		for i, w := range x {
			n, ok := rein(w, tiefe+1)
			if !ok {
				return nil, false
			}
			x[i] = n
		}
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) {
			return nil, false
		}
	}
	return v, true
}

func kennung(v any) (string, bool) {
	m, ok := v.(map[string]any)
	if !ok {
		return "", false
	}
	f, ok := m["id"].(float64)
	return strconv.FormatFloat(f, 'f', -1, 64), ok
}

// stelle findet das Element "#12" (nach Kennung) oder "3" (nach Platz). -1: gibt es nicht.
func (l *liste) stelle(k string) int {
	if k[0] == '#' {
		for i, v := range l.a {
			if id, ok := kennung(v); ok && id == k[1:] {
				return i
			}
		}
		return -1
	}
	if i, err := strconv.Atoi(k); err == nil && i >= 0 && i < len(l.a) {
		return i
	}
	return -1
}

func zahl(v any) (float64, bool) {
	if v == nil {
		return 0, true
	}
	f, ok := v.(float64)
	return f, ok
}

// op wendet eine Aenderung [Art, Pfad, Wert] an und liefert, was alle uebernehmen sollen: [Pfad, neuer Wert] oder [Pfad].
//
//	"=" setzen   "-" loeschen   "+" dazuzaehlen   "|" aufgedeckte Karte vereinen
func (s *Server) op(o []any) []any {
	if len(o) < 2 {
		return nil
	}
	art, _ := o[0].(string)
	pfad, _ := o[1].(string)
	teile := strings.Split(pfad, "/")
	if len(pfad) > 300 || len(teile) > 9 {
		return nil
	}
	for _, t := range teile {
		if !schluessel(t) {
			return nil
		}
	}
	var wert any
	if len(o) > 2 {
		w, ok := rein(o[2], 0)
		if !ok {
			return nil
		}
		wert = packe(w)
	} else if art != "-" {
		return nil
	}
	var ort any = s.welt
	for _, t := range teile[:len(teile)-1] {
		switch x := ort.(type) {
		case map[string]any:
			ort = x[t]
		case *liste:
			i := x.stelle(t)
			if i < 0 {
				return nil
			}
			ort = x.a[i]
		default:
			return nil
		}
	}
	k := teile[len(teile)-1]
	var alt any
	setze := func(v any) bool { return false }
	switch x := ort.(type) {
	case map[string]any:
		alt = x[k]
		if len(teile) == 1 && (k == "v" || k == "seed" || k == "b" && art == "-" || k == "cit" && art == "-") {
			return nil
		}
		if art == "-" {
			delete(x, k)
			return []any{pfad}
		}
		setze = func(v any) bool { x[k] = v; return true }
	case *liste:
		i := x.stelle(k)
		if i >= 0 {
			alt = x.a[i]
		}
		if k[0] == '#' {
			if art == "-" {
				if i >= 0 {
					x.a = append(x.a[:i], x.a[i+1:]...)
				}
				return []any{pfad}
			}
			if id, ok := kennung(wert); !ok || id != k[1:] || art != "=" {
				return nil
			}
			setze = func(v any) bool {
				if i >= 0 {
					x.a[i] = v
				} else {
					x.a = append(x.a, v)
				}
				return true
			}
			break
		}
		n, err := strconv.Atoi(k)
		if err != nil || n < 0 || n > 4096 || art == "-" {
			return nil
		}
		setze = func(v any) bool {
			for len(x.a) <= n {
				x.a = append(x.a, nil)
			}
			x.a[n] = v
			return true
		}
	default:
		return nil
	}
	switch art {
	case "=":
	case "+":
		a, ok1 := zahl(alt)
		b, ok2 := wert.(float64)
		if !ok1 || !ok2 {
			return nil
		}
		n := a + b
		if teile[0] == "res" && n < 0 { // zwei haben gleichzeitig dasselbe ausgegeben
			n = 0
		}
		if math.IsInf(n, 0) || math.IsNaN(n) {
			return nil
		}
		wert = n
	case "|":
		a, ok1 := alt.(string)
		b, ok2 := wert.(string)
		if !ok1 || !ok2 || len(a) != len(b) {
			return nil
		}
		r := []byte(a)
		for i := range r {
			if b[i] == '1' {
				r[i] = '1'
			}
		}
		wert = string(r)
	default:
		return nil
	}
	if !setze(wert) {
		return nil
	}
	return []any{pfad, wert}
}
