//go:build darwin

// Demiurge als Mac-App. Das Fenster zeigt das Spiel mit WebKit, das zu macOS gehoert.
// Ohne cgo, ueber purego, damit sich die App auch auf Linux bauen laesst. Die Spieldateien liegen in ~/Library/Application Support/Demiurge.
package main

import (
	"encoding/json"
	"net/url"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"strings"
	"structs"
	"sync"
	"time"

	"github.com/ebitengine/purego"
	"github.com/ebitengine/purego/objc"
)

type (
	punkt struct {
		_    structs.HostLayout
		X, Y float64
	}
	rechteck struct {
		_       structs.HostLayout
		Ort     punkt
		Groesse punkt
	}
)

// Eigenes Schema mit festem Namen statt Dateipfad: So bleiben Spielstaende auch nach einem Update erhalten.
const schema = "demiurge"

var (
	app, fen, web, helfer objc.ID
	voll                  bool
	darfWeg               bool
	warteschlange         []func()
	schloss               sync.Mutex
	heim                  string
	deutsch               = true
)

func init() { runtime.LockOSThread() } // Fenster gehen auf dem Mac nur im ersten Faden

func sel(s string) objc.SEL                     { return objc.RegisterName(s) }
func klasse(s string) objc.ID                   { return objc.ID(objc.GetClass(s)) }
func ruf(o objc.ID, s string, a ...any) objc.ID { return o.Send(sel(s), a...) }
func neu(k string) objc.ID                      { return ruf(ruf(klasse(k), "alloc"), "init") }
func ns(s string) objc.ID                       { return ruf(klasse("NSString"), "stringWithUTF8String:", s) }
func kann(o objc.ID, s string) bool             { return objc.Send[bool](o, sel("respondsToSelector:"), sel(s)) }
func lies(o objc.ID) string {
	if o == 0 {
		return ""
	}
	return objc.Send[string](o, sel("UTF8String"))
}
func adresse(s string) objc.ID { return ruf(klasse("NSURL"), "URLWithString:", ns(s)) }

func sag(de, en string) string {
	if deutsch {
		return de
	}
	return en
}

func meldung(s string) {
	a := neu("NSAlert")
	ruf(a, "setMessageText:", ns(name))
	ruf(a, "setInformativeText:", ns(s))
	ruf(a, "runModal")
}

// ausweichen oeffnet das Spiel im normalen Browser, falls sich das Fenster nicht meldet.
func ausweichen() {
	notiz("Ausweg")
	_ = exec.Command("open", filepath.Join(ordner, seite)).Start()
}

func imFenster(f func()) {
	schloss.Lock()
	warteschlange = append(warteschlange, f)
	schloss.Unlock()
	ruf(helfer, "performSelectorOnMainThread:withObject:waitUntilDone:", sel("arbeite:"), objc.ID(0), false)
}

func arbeite(_ objc.ID, _ objc.SEL, _ objc.ID) {
	schloss.Lock()
	l := warteschlange
	warteschlange = nil
	schloss.Unlock()
	for _, f := range l {
		f()
	}
}

func merkeVoll(an bool) {
	voll = an
	b, _ := json.Marshal(map[string]bool{"Voll": an})
	_ = os.WriteFile(filepath.Join(daten, "fenster.json"), b, 0o644)
}

var arten = map[string]string{".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf"}

// liefere beantwortet Anfragen an demiurge://demiurge.example/ aus dem Spielordner.
func liefere(_ objc.ID, _ objc.SEL, _ objc.ID, auftrag objc.ID) {
	u := ruf(ruf(auftrag, "request"), "URL")
	p := path.Clean("/" + lies(ruf(u, "path")))
	art := arten[strings.ToLower(path.Ext(p))]
	if art == "" {
		art = "application/octet-stream"
	}
	code, inhalt := 200, objc.ID(0)
	if lies(ruf(u, "host")) == host {
		inhalt = ruf(klasse("NSData"), "dataWithContentsOfFile:", ns(filepath.Join(ordner, filepath.FromSlash(p))))
	}
	if inhalt == 0 {
		notiz("Fehlt:", p)
		code, inhalt = 404, ruf(klasse("NSData"), "data")
	}
	kopf := ruf(klasse("NSMutableDictionary"), "dictionary")
	for _, k := range [][2]string{{"Content-Type", art}, {"Cache-Control", "no-cache"}} {
		ruf(kopf, "setObject:forKey:", ns(k[1]), ns(k[0]))
	}
	r := ruf(ruf(klasse("NSHTTPURLResponse"), "alloc"), "initWithURL:statusCode:HTTPVersion:headerFields:", u, code, ns("HTTP/1.1"), kopf)
	ruf(auftrag, "didReceiveResponse:", r)
	ruf(auftrag, "didReceiveData:", inhalt)
	ruf(auftrag, "didFinish")
	ruf(r, "release")
}

// nachricht nimmt Aufrufe aus dem Spiel an: [Name, Nummer, Werte...]. Die Antwort loest dort das Versprechen mit dieser Nummer ein.
func nachricht(_ objc.ID, _ objc.SEL, _ objc.ID, n objc.ID) {
	k := ruf(n, "body")
	if !objc.Send[bool](k, sel("isKindOfClass:"), objc.GetClass("NSString")) {
		return
	}
	var a []any
	if json.Unmarshal([]byte(lies(k)), &a) != nil || len(a) < 2 {
		return
	}
	wert := func(i int) string {
		if len(a) > i+2 {
			s, _ := a[i+2].(string)
			return s
		}
		return ""
	}
	var antwort any
	eigen := wert(0) == marke
	switch a[0] {
	case "bereit":
		bereit = true
		notiz("bereit")
		if d := os.Getenv("DEMIURGE_PRUEFEN"); d != "" { // nur fuer den Test auf dem Mac
			if b, err := os.ReadFile(d); err == nil {
				js(string(b))
			}
		}
	case "notiz":
		notiz("Spiel:", wert(0))
	case "ende":
		ruf(app, "terminate:", objc.ID(0))
	case "voll":
		ruf(fen, "toggleFullScreen:", objc.ID(0))
	case "heim":
		gehe(heim)
	case "kopiere":
		b := ruf(klasse("NSPasteboard"), "generalPasteboard")
		ruf(b, "clearContents")
		ruf(b, "setString:forType:", ns(wert(0)), ns("public.utf8-plain-text"))
	case "netz":
		antwort = "{}"
		if eigen {
			war := wirt != nil
			antwort = gastgeber()
			if !war && wirt != nil { // Der Mac soll das Programm nicht schlafen legen, solange Freunde mitspielen
				ruf(ruf(ruf(klasse("NSProcessInfo"), "processInfo"), "beginActivityWithOptions:reason:", uint64(0x00EFFFFF), ns("Mehrspieler")), "retain")
			}
		}
	case "besuch":
		if p, err := url.Parse(wert(1)); eigen && err == nil && (p.Scheme == "http" || p.Scheme == "https") {
			go besuche(wert(1))
		}
	case "runde":
		if eigen && vermittlung != "" {
			go runde(wert(1))
		}
	}
	nr, _ := json.Marshal(a[1])
	w, _ := json.Marshal(antwort)
	js("window._antwort&&_antwort(" + string(nr) + "," + string(w) + ")")
}

// beenden speichert erst und wartet kurz, damit der Spielstand sicher auf der Platte liegt.
func beenden(_ objc.ID, _ objc.SEL, _ objc.ID) uint64 {
	if darfWeg {
		return 1 // sofort
	}
	if !zu {
		zu = true
		notiz("schliessen")
		if !voll {
			ruf(fen, "orderOut:", objc.ID(0))
		}
		gehe("about:blank")
		go func() {
			time.Sleep(900 * time.Millisecond)
			if wirt != nil {
				_ = wirt.Schluss()
			}
			imFenster(func() {
				notiz("Ende")
				darfWeg = true
				ruf(app, "replyToApplicationShouldTerminate:", true)
			})
		}()
	}
	return 2 // gleich
}

func menue() {
	leiste := neu("NSMenu")
	dazu := func(titel string) objc.ID {
		p, m := neu("NSMenuItem"), ruf(ruf(klasse("NSMenu"), "alloc"), "initWithTitle:", ns(titel))
		ruf(p, "setSubmenu:", m)
		ruf(leiste, "addItem:", p)
		return m
	}
	punkt := func(m objc.ID, titel, tat, taste string, zusatz uint64) {
		p := ruf(ruf(klasse("NSMenuItem"), "alloc"), "initWithTitle:action:keyEquivalent:", ns(titel), sel(tat), ns(taste))
		if zusatz != 0 {
			ruf(p, "setKeyEquivalentModifierMask:", zusatz)
		}
		ruf(m, "addItem:", p)
	}
	const cmd, ctrl, wahl, um = 1 << 20, 1 << 18, 1 << 19, 1 << 17
	m := dazu(name)
	punkt(m, sag("Über ", "About ")+name, "orderFrontStandardAboutPanel:", "", 0)
	ruf(m, "addItem:", ruf(klasse("NSMenuItem"), "separatorItem"))
	punkt(m, name+sag(" ausblenden", " Hide"), "hide:", "h", 0)
	punkt(m, sag("Andere ausblenden", "Hide Others"), "hideOtherApplications:", "h", cmd|wahl)
	ruf(m, "addItem:", ruf(klasse("NSMenuItem"), "separatorItem"))
	punkt(m, name+sag(" beenden", " Quit"), "terminate:", "q", 0)
	m = dazu(sag("Bearbeiten", "Edit")) // ohne dieses Menue gehen Kopieren und Einfuegen nicht
	punkt(m, sag("Widerrufen", "Undo"), "undo:", "z", 0)
	punkt(m, sag("Wiederholen", "Redo"), "redo:", "z", cmd|um)
	punkt(m, sag("Ausschneiden", "Cut"), "cut:", "x", 0)
	punkt(m, sag("Kopieren", "Copy"), "copy:", "c", 0)
	punkt(m, sag("Einsetzen", "Paste"), "paste:", "v", 0)
	punkt(m, sag("Alles auswählen", "Select All"), "selectAll:", "a", 0)
	m = dazu(sag("Fenster", "Window"))
	punkt(m, sag("Vollbild", "Full Screen"), "toggleFullScreen:", "f", cmd|ctrl)
	punkt(m, sag("Im Dock ablegen", "Minimize"), "performMiniaturize:", "m", 0)
	punkt(m, sag("Schließen", "Close"), "performClose:", "w", 0)
	ruf(app, "setMainMenu:", leiste)
}

// bruecke steht in jeder Seite, bevor das Spiel laedt.
func bruecke(liste []string) string {
	j, _ := json.Marshal(liste)
	mitRunde := ""
	if vermittlung != "" {
		mitRunde = `,runde:c=>_runde("` + marke + `",c)`
	}
	return `(()=>{let z=0;const W={};window._antwort=(i,x)=>{if(W[i]){W[i](x);delete W[i]}};for(const n of["bereit","notiz","ende","voll","heim","kopiere","netz","besuch","runde"])window["_"+n]=(...a)=>new Promise(r=>{const i=++z;W[i]=r;webkit.messageHandlers.demiurge.postMessage(JSON.stringify([n,i,...a]))});
if(location.protocol==="` + schema + `:"&&location.host==="` + host + `")window.demiurge={get addons(){return[...(window.ADDON_LIST||[]),...` + string(j) + `]},quit:()=>_ende(),ready:()=>_bereit(),netz:()=>_netz("` + marke + `"),besuch:u=>_besuch("` + marke + `",u)` + mitRunde + `};
else if(/^https?:$/.test(location.protocol))window.demiurge={quit:()=>_ende(),ready:()=>_bereit(),heim:()=>_heim()};else return;
Element.prototype.requestFullscreen=()=>_voll().then(()=>{});
try{Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:t=>_kopiere(String(t)).then(()=>{})}})}catch(e){}
addEventListener("keydown",e=>{if(e.key==="F11"||(e.altKey&&e.key==="Enter")){e.preventDefault();e.stopPropagation();_voll()}},true);
addEventListener("contextmenu",e=>{if(!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))e.preventDefault()});
addEventListener("gesturestart",e=>e.preventDefault(),{passive:false});addEventListener("wheel",e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})})()`
}

func klassen() {
	machen := func(n, ober string, m ...objc.MethodDef) {
		if _, err := objc.RegisterClass(n, objc.GetClass(ober), nil, nil, m); err != nil {
			notiz("Klasse", n, err)
			os.Exit(1)
		}
	}
	def := func(s string, f any) objc.MethodDef { return objc.MethodDef{Cmd: sel(s), Fn: f} }
	machen("DemiurgeHelfer", "NSObject",
		def("arbeite:", arbeite),
		def("applicationShouldTerminate:", beenden),
		def("applicationSupportsSecureRestorableState:", func(objc.ID, objc.SEL, objc.ID) bool { return true }),
		def("windowShouldClose:", func(objc.ID, objc.SEL, objc.ID) bool { ruf(app, "terminate:", objc.ID(0)); return false }),
		def("windowDidEnterFullScreen:", func(objc.ID, objc.SEL, objc.ID) { merkeVoll(true) }),
		def("windowDidExitFullScreen:", func(objc.ID, objc.SEL, objc.ID) { merkeVoll(false) }),
		def("webView:startURLSchemeTask:", liefere),
		def("webView:stopURLSchemeTask:", func(objc.ID, objc.SEL, objc.ID, objc.ID) {}),
		def("userContentController:didReceiveScriptMessage:", nachricht),
		def("webViewWebContentProcessDidTerminate:", func(objc.ID, objc.SEL, objc.ID) { // WebKit abgestuerzt: neu laden, der Spielstand ist gespeichert
			notiz("WebKit neu gestartet")
			if !zu {
				gehe(heim)
			}
		}))
	// Tasten, die das Spiel nicht braucht, sollen keinen Warnton machen
	machen("DemiurgeFenster", "NSWindow", def("noResponderFor:", func(objc.ID, objc.SEL, objc.SEL) {}))
}

func main() {
	if entwickler != "" {
		name, seite = "Demiurge Entwickler", "dev.html"
	}
	for _, f := range []string{"Cocoa", "WebKit"} {
		if _, err := purego.Dlopen("/System/Library/Frameworks/"+f+".framework/"+f, purego.RTLD_GLOBAL|purego.RTLD_LAZY); err != nil {
			notiz(err)
			os.Exit(1)
		}
	}
	becken := neu("NSAutoreleasePool")
	app = ruf(klasse("NSApplication"), "sharedApplication")
	ruf(app, "setActivationPolicy:", 0)
	if l := ruf(ruf(klasse("NSLocale"), "preferredLanguages"), "firstObject"); l != 0 {
		deutsch = strings.HasPrefix(lies(l), "de")
	}
	if daten = os.Getenv("DEMIURGE_DATEN"); daten == "" {
		b, err := os.UserConfigDir() // ~/Library/Application Support
		if err != nil {
			b = os.TempDir()
		}
		daten = filepath.Join(b, name)
	}
	// Die Spieldateien liegen einmal in der App, denn das Programm darin gibt es doppelt: fuer Apple-Chips und fuer Intel
	exe, _ := os.Executable()
	var err error
	if paket, err = os.ReadFile(filepath.Join(filepath.Dir(exe), "..", "Resources", "spiel.zip")); err != nil {
		meldung(sag("In der App fehlen die Spieldateien. Bitte lade sie noch einmal herunter.", "The game files are missing from the app. Please download it again."))
		return
	}
	if err := auspacken(); err != nil {
		meldung(sag("Die Spieldateien konnten nicht ausgepackt werden:\n", "The game files could not be unpacked:\n") + err.Error())
		return
	}
	if v := os.Getenv("DEMIURGE_VERMITTLUNG"); v != "" {
		vermittlung = v
	}
	vermittlung = strings.TrimRight(vermittlung, "/")
	liste := erweiterungen(filepath.Join(daten, "addons"))
	klassen()
	helfer = neu("DemiurgeHelfer")
	ruf(app, "setDelegate:", helfer)
	menue()

	// Fenster
	fen = ruf(ruf(klasse("DemiurgeFenster"), "alloc"), "initWithContentRect:styleMask:backing:defer:", rechteck{Groesse: punkt{X: 1280, Y: 800}}, uint64(1|2|4|8), uint64(2), false)
	ruf(fen, "setReleasedWhenClosed:", false)
	ruf(fen, "setTitle:", ns(name))
	ruf(fen, "setDelegate:", helfer)
	ruf(fen, "setCollectionBehavior:", uint64(1<<7))
	ruf(fen, "setContentMinSize:", punkt{X: 640, Y: 480})
	dunkel := ruf(klasse("NSColor"), "colorWithSRGBRed:green:blue:alpha:", 26/255., 12/255., 10/255., 1.)
	ruf(fen, "setBackgroundColor:", dunkel)
	ruf(fen, "setAppearance:", ruf(klasse("NSAppearance"), "appearanceNamed:", ns("NSAppearanceNameDarkAqua")))
	if !objc.Send[bool](fen, sel("setFrameUsingName:"), ns(name)) {
		if s := ruf(klasse("NSScreen"), "mainScreen"); s != 0 {
			ruf(fen, "setFrame:display:", objc.Send[rechteck](s, sel("visibleFrame")), true)
		}
	}
	ruf(fen, "setFrameAutosaveName:", ns(name))

	// Spielansicht
	k := neu("WKWebViewConfiguration")
	ruf(k, "setURLSchemeHandler:forURLScheme:", helfer, ns(schema))
	ruf(k, "setMediaTypesRequiringUserActionForPlayback:", uint64(0))
	inhalt := ruf(k, "userContentController")
	ruf(inhalt, "addScriptMessageHandler:name:", helfer, ns("demiurge"))
	ruf(inhalt, "addUserScript:", ruf(ruf(klasse("WKUserScript"), "alloc"), "initWithSource:injectionTime:forMainFrameOnly:", ns(bruecke(liste)), 0, true))
	web = ruf(ruf(klasse("WKWebView"), "alloc"), "initWithFrame:configuration:", rechteck{Groesse: punkt{X: 1280, Y: 800}}, k)
	ruf(web, "setValue:forKey:", ruf(klasse("NSNumber"), "numberWithBool:", false), ns("drawsBackground")) // sonst blitzt es beim Laden weiss
	if kann(web, "setUnderPageBackgroundColor:") {
		ruf(web, "setUnderPageBackgroundColor:", dunkel)
	}
	ruf(web, "setNavigationDelegate:", helfer)
	if entwickler != "" && kann(web, "setInspectable:") {
		ruf(web, "setInspectable:", true)
	}
	amFenster = imFenster
	gehe = func(u string) { ruf(web, "loadRequest:", ruf(klasse("NSURLRequest"), "requestWithURL:", adresse(u))) }
	js = func(s string) { ruf(web, "evaluateJavaScript:completionHandler:", ns(s), objc.ID(0)) }
	ruf(fen, "setContentView:", web)
	ruf(fen, "makeKeyAndOrderFront:", objc.ID(0))
	ruf(fen, "makeFirstResponder:", web)
	ruf(app, "activateIgnoringOtherApps:", true)
	notiz("Fenster da")
	var g struct{ Voll bool }
	if b, err := os.ReadFile(filepath.Join(daten, "fenster.json")); err == nil && json.Unmarshal(b, &g) == nil && g.Voll {
		ruf(fen, "performSelector:withObject:afterDelay:", sel("toggleFullScreen:"), objc.ID(0), .3)
	}
	heim = schema + "://" + host + "/" + seite + "?v=" + filepath.Base(ordner)
	gehe(heim)
	notiz("unterwegs")
	// Wecker: Meldet sich das Spiel nicht, oeffnet es sich im Browser.
	time.AfterFunc(90*time.Second, func() {
		if !bereit && !zu {
			ausweichen()
			os.Exit(0)
		}
	})
	ruf(becken, "drain")
	ruf(app, "run")
}
