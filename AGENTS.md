# Sklejka Studio · szybka mapa kodu

Lokalnie zapisuj program oraz kolejne porównania w zwykłych folderach do otwarcia dwuklikiem. ZIP przygotuj wyłącznie na wyraźną prośbę. Przy nowych wersjach porównania aktualizuj lokalny plik `Porownanie.html` i zachowuj wcześniejsze warianty w `Nietulisko/`. Oba są prywatne i pozostają poza GitHubem.

Zacznij od jednego wiersza tabeli. Ścieżki są względem `Studio/`. Polecenie `node tools/studio.cjs find nazwa` szuka definicji i użyć bez czytania dużych zasobów. Możesz też użyć `rg -n 'nazwa' Studio -g '!**/vendor/**'`.

| Zadanie | Otwórz najpierw | Punkt wejścia |
| --- | --- | --- |
| Start, domyślny projekt | start.js, rdzen/stan.js | init, nietNew |
| Panele, przyciski i podsumowanie | ui/widoki.js, ui/lewy-panel.js, ui/inspektor.js, ui/podsumowanie.js | ui, live |
| Styl | style/panele.css, style/uklad.css, style/podstawy.css | kolejność w HTML, osobno biblioteka.css i warsztat.css |
| Edycja, cofanie, JSON | rdzen/czesci.js, rdzen/historia.js, rdzen/pliki.js | edit, push, restore, parseProject |
| Skala, gabaryty | rdzen/skala.js | applySize, bounds3 |
| Rysowanie i import | szkic/edytor.js, szkic/kontury.js, szkic/import.js | startSketch, outline2, loadArt |
| Formularz, płótno i zapis szkicu | szkic/formularz.js, szkic/plotno.js, szkic/zatwierdzanie.js | sketchForm, paintSketch, commitSketch |
| Kamera, mysz, bryły, OBJ | widok/scena.js, widok/mysz.js, widok/bryly.js, widok/bryla-obj.js | draw, xyz, raster, modelOBJ |
| Montaż i walidacja | geometria/zlacza.js, geometria/montaz.js, geometria/kontrola.js | rebuild, geom, scanAssembly |
| Ażury, zawiasy, grawer | geometria/azur.js, geometria/zawiasy.js, geometria/grawer.js | computedPattern, solveDoors, marksOf |
| Latarnia i inne zestawy | szablony/lampion.js, szablony/zestawy.js | lanternKit, makeKit |
| Walcownia | szablony/walcownia/przelot.js, następnie tylko odpowiednia część | flightBuild → szczyty, komora, kanal, filary, skrzydla |
| Walcownia 52 / 55 części | szablony/walcownia/rama.js, podzial.js, skala.js | newFrame, newDividedMill, resizeFrame, duplicateFramePanel |
| Złącza i dokumentacja ruin | szablony/walcownia/polaczenia.js, grawer.js, plan.js, instrukcja.js | millLinks, millInk, flightPlan, flightGuide |
| Generatory | boxes/zasoby.js, biblioteka.js, formularz.js, silnik.js, czesci.js | openBoxes, bxData, bxApplyModel |
| Arkusze i eksport | ciecie/arkusze.js, ukladanie.js, wspolne-krawedzie.js, kompensacja.js, produkcja.js | layout, nest09, commonLines, cuttingPaths, sheetSVG |

## Kontrakt edytora

- Zachowaj start z `file://`. Kolejność zwykłych skryptów w `Sklejka.html` jest istotna. Współdzielą zakres globalny, a część nazw jest wołana z atrybutów HTML. Nowy skrypt dołącz przed `Studio/start.js`. Nie dodawaj wymaganej kompilacji, importów ESM ani pobierania plików lokalnych przez fetch.
- `p` to projekt, `p.parts` to części, `i` to indeks wyboru, `q` to wybrana część ustalana w `ui()`. Współrzędne modelu są w mm, obroty edytora w stopniach. Punkty własnego obrysu są znormalizowane do 0–100. Nie zaokrąglaj geometrii do precyzji interfejsu.
- Przed zmianą modelu zapisz stan przez `push()`. Zmiany odświeża `ui() → draw() → layout()`. Złącza są przeliczane. Tryby `mode` to 0 dla modelu, 1 dla arkuszy i 2 dla panelu. `studio` steruje podglądem.
- W walcowni zachowaj kolejność `ntIndex`, identyfikatory `ntKey`, wersje `ntSurvey` i odczyt starych zapisów. W wariancie startowym EF leży płasko między W i V, bez wspólnej podstawy. Warianty 52 i 55 części mają własne płyty, identyfikatory frameCode oraz numerowane połączenia. Nie zmieniaj geometrii zapisanych projektów podczas odczytu.
- Pomijaj `Studio/vendor/` i `dist/` w przeglądach kodu. Dane katalogu i silnika są pełnymi paczkami offline. Ich ścieżki pochodzą z atrybutów skryptu zasoby.js. Zmiany integracji wykonuj w `Studio/boxes/`.
- Po zmianie uruchom `node tools/studio.cjs check`. Testy korzystają z uproszczonego DOM. Zmiany interfejsu sprawdź też po otwarciu lokalnego HTML w przeglądarce. Przy wydaniu użyj `node tools/studio.cjs build`. Nie dodawaj do repozytorium prywatnych nagrań, projektów ani paczek ZIP.
