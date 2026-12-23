//go:build windows

// Demiurge als kleine EXE. Das Fenster zeigt das Spiel mit WebView2, das zu Windows 10 und 11 gehoert.
// Die Spieldateien stecken als spiel.zip in der EXE und werden nach %LOCALAPPDATA%\Demiurge ausgepackt.
// Fehlt WebView2, oeffnet sich das Spiel in Edge oder Chrome als eigenes Fenster, sonst im normalen Browser.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"runtime"
	"strings"
	"sync"
	"time"
	"unsafe"

	webview "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/pkg/edge"
	"github.com/jchv/go-webview2/webviewloader"
	"golang.org/x/sys/windows"

	"demiurge/server"
)

//go:embed spiel.zip
var paket []byte

// Microsofts Lade-Datei fuer WebView2 liegt als normale Datei neben den Spieldaten.
//
//go:embed WebView2Loader.dll
var lader []byte

// Beim Bauen gesetzt: -X main.entwickler=1
var entwickler = ""

// Server fuer Spiele mit Code, zum Beispiel http://spiel.example.de:7777. Beim Bauen gesetzt (DEMIURGE_VERMITTLUNG), steht nicht im Quelltext.
var vermittlung = ""

const host = "demiurge.example"

var (
	user32   = windows.NewLazySystemDLL("user32.dll")
	gdi32    = windows.NewLazySystemDLL("gdi32.dll")
	dwm      = windows.NewLazySystemDLL("dwmapi.dll")
	name     = "Demiurge"
	seite    = "index.html"
	daten    string
	ordner   string
	bereit   bool
	altProc  uintptr
	hwnd     uintptr
	voll     bool
	stil     uintptr
	rahmen   [44]byte // WINDOWPLACEMENT
	zu       bool
	ansicht  webview.WebView
	texte    sync.Map
	beginn   = time.Now()
	marke    = rand.Text() // kennt nur die eigene Seite, nicht die eines fremden Servers
	wirt     *server.Server
	auskunft string
)

type fenster struct {
	W, H      int
	Max, Voll bool
}

func ruf(p string, a ...uintptr) uintptr { r, _, _ := user32.NewProc(p).Call(a...); return r }

// text merkt sich jede Zeichenkette, damit Go sie nicht wegraeumt, solange Windows sie noch liest.
func text(s string) uintptr {
	p, ok := texte.Load(s)
	if !ok {
		q, _ := windows.UTF16PtrFromString(s)
		p, _ = texte.LoadOrStore(s, q)
	}
	return uintptr(unsafe.Pointer(p.(*uint16)))
}

// notiz schreibt ein Protokoll, wenn DEMIURGE_PROTOKOLL eine Datei nennt.
func notiz(a ...any) {
	if d := os.Getenv("DEMIURGE_PROTOKOLL"); d != "" {
		if f, err := os.OpenFile(d, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o644); err == nil {
			fmt.Fprintln(f, append([]any{time.Since(beginn).Milliseconds()}, a...)...)
			f.Close()
		}
	}
}

func meldung(s string) { ruf("MessageBoxW", 0, text(s), text(name), 0x40) }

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

// erweiterungen kopiert den Ordner "addons" neben der EXE dazu und nennt alle Eintraege fuer das Spiel.
func erweiterungen() []string {
	liste := []string{}
	eigene := filepath.Join(ordner, "eigene")
	_ = os.RemoveAll(eigene)
	exe, err := os.Executable()
	if err != nil {
		return liste
	}
	aussen := filepath.Join(filepath.Dir(exe), "addons")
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

// ausweichen startet das Spiel ohne WebView2.
func ausweichen() {
	notiz("Ausweg")
	d := "file:///" + (&url.URL{Path: filepath.ToSlash(filepath.Join(ordner, seite))}).EscapedPath()
	for _, k := range []struct{ env, pfad string }{
		{"ProgramFiles(x86)", `Microsoft\Edge\Application\msedge.exe`}, {"ProgramFiles", `Microsoft\Edge\Application\msedge.exe`},
		{"ProgramFiles", `Google\Chrome\Application\chrome.exe`}, {"ProgramFiles(x86)", `Google\Chrome\Application\chrome.exe`}, {"LOCALAPPDATA", `Google\Chrome\Application\chrome.exe`},
	} {
		p := filepath.Join(os.Getenv(k.env), k.pfad)
		if _, err := os.Stat(p); err != nil {
			continue
		}
		c := exec.Command(p, "--app="+d, "--user-data-dir="+filepath.Join(daten, "browser"), "--no-first-run", "--no-default-browser-check", "--window-size=1280,760")
		if c.Start() == nil {
			return
		}
	}
	shell := windows.NewLazySystemDLL("shell32.dll").NewProc("ShellExecuteW")
	if r, _, _ := shell.Call(0, text("open"), text(filepath.Join(ordner, seite)), 0, 0, 1); r <= 32 {
		meldung("Das Spiel konnte nicht geöffnet werden.\n\nÖffne diese Datei mit deinem Browser:\n" + filepath.Join(ordner, seite))
	}
}

// Die Bibliothek beendet das Programm bei Fehlern ueber log.Fatal. Vorher kommt der Ausweg.
type notausgang struct{}

func (notausgang) Write(b []byte) (int, error) {
	notiz("Bibliothek:", string(b))
	if !bereit && !zu {
		zu = true
		ausweichen()
	}
	return len(b), nil
}

func lies() (f fenster) {
	b, err := os.ReadFile(filepath.Join(daten, "fenster.json"))
	if err != nil || json.Unmarshal(b, &f) != nil || f.W < 640 || f.H < 480 {
		return fenster{W: 1280, H: 800, Max: true}
	}
	return
}

func merke() {
	ruf("GetWindowPlacement", hwnd, uintptr(unsafe.Pointer(&rahmen[0])))
	r := (*[4]int32)(unsafe.Pointer(&rahmen[28]))
	b, _ := json.Marshal(fenster{int(r[2] - r[0]), int(r[3] - r[1]), *(*uint32)(unsafe.Pointer(&rahmen[8])) == 3, voll})
	_ = os.WriteFile(filepath.Join(daten, "fenster.json"), b, 0o644)
}

func vollbild(an bool) {
	if an == voll {
		return
	}
	gwl := ^uintptr(15) // GWL_STYLE
	if an {
		ruf("GetWindowPlacement", hwnd, uintptr(unsafe.Pointer(&rahmen[0])))
		stil = ruf("GetWindowLongPtrW", hwnd, gwl)
		var mi struct {
			n             uint32
			monitor, work [4]int32
			fl            uint32
		}
		mi.n = uint32(unsafe.Sizeof(mi))
		ruf("GetMonitorInfoW", ruf("MonitorFromWindow", hwnd, 2), uintptr(unsafe.Pointer(&mi)))
		ruf("SetWindowLongPtrW", hwnd, gwl, stil&^0xCF0000)
		m := mi.monitor
		ruf("SetWindowPos", hwnd, 0, uintptr(m[0]), uintptr(m[1]), uintptr(m[2]-m[0]), uintptr(m[3]-m[1]), 0x220)
	} else {
		ruf("SetWindowLongPtrW", hwnd, gwl, stil)
		ruf("SetWindowPlacement", hwnd, uintptr(unsafe.Pointer(&rahmen[0])))
		ruf("SetWindowPos", hwnd, 0, 0, 0, 0, 0, 0x227)
	}
	voll = an
}

// schliessen speichert erst und wartet kurz, damit der Spielstand sicher auf der Platte liegt.
func schliessen() {
	if zu {
		return
	}
	zu = true
	if !voll {
		merke()
	} else {
		b, _ := json.Marshal(fenster{1280, 800, true, true})
		_ = os.WriteFile(filepath.Join(daten, "fenster.json"), b, 0o644)
	}
	notiz("schliessen")
	ruf("ShowWindow", hwnd, 0)
	ansicht.Navigate("about:blank")
	ruf("SetTimer", hwnd, 77, 900, 0)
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
	ansicht.Dispatch(func() {
		if zu {
			return
		}
		if da {
			ansicht.Navigate(u)
		} else {
			ansicht.Eval(`if(location.host==="` + host + `")Menu.unerreichbar()`)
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
	ansicht.Dispatch(func() {
		if !zu {
			ansicht.Eval(`if(location.host==="` + host + `")Menu.runde(` + string(b) + `)`)
		}
	})
}

func fuelle(h, dc uintptr) {
	var r [4]int32
	ruf("GetClientRect", h, uintptr(unsafe.Pointer(&r)))
	p, _, _ := gdi32.NewProc("CreateSolidBrush").Call(0x0A0C1A)
	ruf("FillRect", dc, uintptr(unsafe.Pointer(&r)), p)
	_, _, _ = gdi32.NewProc("DeleteObject").Call(p)
}

// anmalen haelt das Fenster dunkel, solange WebView2 noch startet.
func anmalen(da chan struct{}) {
	runtime.LockOSThread()
	dunkel := int32(1)
	for {
		select {
		case <-da:
			return
		case <-time.After(15 * time.Millisecond):
			if h := ruf("FindWindowW", text("webview"), text(name)); h != 0 {
				_, _, _ = dwm.NewProc("DwmSetWindowAttribute").Call(h, 20, uintptr(unsafe.Pointer(&dunkel)), 4)
				dc := ruf("GetDC", h)
				fuelle(h, dc)
				ruf("ReleaseDC", h, dc)
			}
		}
	}
}

func proc(h, msg, wp, lp uintptr) uintptr {
	switch msg {
	case 0x0010: // WM_CLOSE
		schliessen()
		return 0
	case 0x0113: // WM_TIMER
		if wp == 77 {
			ruf("KillTimer", h, 77)
			ruf("DestroyWindow", h)
			return 0
		}
	case 0x0014: // WM_ERASEBKGND: dunkel statt weiss
		fuelle(h, wp)
		return 1
	}
	return ruf("CallWindowProcW", altProc, h, msg, wp, lp)
}

func main() {
	runtime.LockOSThread()
	if entwickler != "" {
		name, seite = "Demiurge Entwickler", "dev.html"
	}
	if daten = os.Getenv("DEMIURGE_DATEN"); daten == "" {
		b, err := os.UserCacheDir()
		if err != nil {
			b = os.TempDir()
		}
		daten = filepath.Join(b, name)
	}
	// Nur ein Fenster: Ein zweiter Start holt das erste nach vorn.
	if _, err := windows.CreateMutex(nil, false, windows.StringToUTF16Ptr("spiel."+strings.ReplaceAll(name, " ", "."))); err == windows.ERROR_ALREADY_EXISTS {
		if h := ruf("FindWindowW", 0, text(name)); h != 0 {
			ruf("ShowWindow", h, 9)
			ruf("SetForegroundWindow", h)
		}
		return
	}
	if err := auspacken(); err != nil {
		meldung("Die Spieldateien konnten nicht ausgepackt werden:\n" + err.Error())
		return
	}
	if dll := filepath.Join(daten, "WebView2Loader.dll"); true {
		if b, err := os.ReadFile(dll); err != nil || !bytes.Equal(b, lader) {
			_ = os.WriteFile(dll, lader, 0o644)
		}
		_ = windows.SetDllDirectory(daten)
	}
	liste := erweiterungen()
	v, err := webviewloader.GetInstalledVersion()
	notiz("WebView2", v, err)
	if (v == "" || err != nil) && os.Getenv("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER") == "" {
		ausweichen()
		return
	}
	log.SetFlags(0)
	log.SetOutput(notausgang{})
	_ = os.Setenv("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "0xFF1A0C0A")
	_ = os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", strings.TrimSpace("--autoplay-policy=no-user-gesture-required --disable-features=Translate "+os.Getenv("DEMIURGE_ARGUMENTE")))
	*(*uint32)(unsafe.Pointer(&rahmen[0])) = 44
	g := lies()
	// Wecker: Meldet sich das Spiel nicht, oeffnet es sich im Browser.
	time.AfterFunc(90*time.Second, func() {
		if !bereit && !zu {
			zu = true
			ausweichen()
			os.Exit(0)
		}
	})
	da := make(chan struct{})
	go anmalen(da)
	ansicht = webview.NewWithOptions(webview.WebViewOptions{Debug: entwickler != "", AutoFocus: true, DataPath: filepath.Join(daten, "daten"),
		WindowOptions: webview.WindowOptions{Title: name, Width: uint(g.W), Height: uint(g.H), IconId: 1, Center: true}})
	close(da)
	if ansicht == nil {
		if !zu {
			ausweichen()
		}
		return
	}
	notiz("Fenster da")
	hwnd = uintptr(ansicht.Window())
	altProc = ruf("SetWindowLongPtrW", hwnd, ^uintptr(3), windows.NewCallback(proc))
	ansicht.SetSize(640, 480, webview.HintMin)
	if g.Max || g.Voll {
		ruf("ShowWindow", hwnd, 3)
	}
	if g.Voll {
		vollbild(true)
	}
	_ = ansicht.Bind("_bereit", func() {
		bereit = true
		notiz("bereit")
		if d := os.Getenv("DEMIURGE_PRUEFEN"); d != "" { // nur fuer den Test auf Windows
			if b, err := os.ReadFile(d); err == nil {
				ansicht.Eval(string(b))
			}
		}
	})
	_ = ansicht.Bind("_notiz", func(s string) { notiz("Spiel:", s) })
	_ = ansicht.Bind("_ende", func() { ruf("PostMessageW", hwnd, 0x0010, 0, 0) })
	_ = ansicht.Bind("_voll", func() { vollbild(!voll) })
	_ = ansicht.Bind("_netz", func(m string) string {
		if m != marke {
			return "{}"
		}
		return gastgeber()
	})
	_ = ansicht.Bind("_besuch", func(m, u string) {
		if p, err := url.Parse(u); m == marke && err == nil && (p.Scheme == "http" || p.Scheme == "https") {
			go besuche(u)
		}
	})
	_ = ansicht.Bind("_runde", func(m, c string) {
		if m == marke && vermittlung != "" {
			go runde(c)
		}
	})
	heim := "https://" + host + "/" + seite + "?v=" + filepath.Base(ordner)
	j, _ := json.Marshal(liste)
	if v := os.Getenv("DEMIURGE_VERMITTLUNG"); v != "" {
		vermittlung = v
	}
	vermittlung = strings.TrimRight(vermittlung, "/")
	mitRunde := ""
	if vermittlung != "" {
		mitRunde = `,runde:c=>_runde("` + marke + `",c)`
	}
	ansicht.Init(`if(location.host==="` + host + `"){window.demiurge={get addons(){return[...(window.ADDON_LIST||[]),...` + string(j) + `]},quit:()=>_ende(),ready:()=>_bereit(),netz:()=>_netz("` + marke + `"),besuch:u=>_besuch("` + marke + `",u)` + mitRunde + `}}else if(/^https?:$/.test(location.protocol))window.demiurge={quit:()=>_ende(),ready:()=>_bereit(),heim:()=>{location.href="` + heim + `"}};if(/^https?:$/.test(location.protocol)){addEventListener("keydown",e=>{if(e.key==="F11"||(e.altKey&&e.key==="Enter")){e.preventDefault();e.stopPropagation();_voll()}else if(e.key==="F5"||(e.ctrlKey&&/^[rpfgjuso+\-0]$/i.test(e.key)))e.preventDefault()},true);addEventListener("wheel",e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})}`)
	// Fester Name statt Dateipfad: So bleiben Spielstaende auch nach einem Update erhalten.
	feld := reflect.ValueOf(ansicht).Elem().FieldByName("browser")
	kern, ok := reflect.NewAt(feld.Type(), unsafe.Pointer(feld.UnsafeAddr())).Elem().Interface().(*edge.Chromium)
	if !ok || kern.GetICoreWebView2_3() == nil {
		zu = true
		ausweichen()
		return
	}
	// Der gemeldete Fehler ist nur der letzte Windows-Fehlercode und sagt nichts aus. Kommt das Spiel nicht hoch, greift der Wecker oben.
	_ = kern.GetICoreWebView2_3().SetVirtualHostNameToFolderMapping(host, ordner, edge.COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_DENY_CORS)
	ansicht.Navigate(heim)
	notiz("unterwegs")
	ansicht.Run()
	if wirt != nil {
		_ = wirt.Schluss()
	}
	notiz("Ende")
	time.Sleep(150 * time.Millisecond)
}
