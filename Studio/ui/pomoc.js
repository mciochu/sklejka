function guideOpen() {
  let doc = $('guide')
  doc.innerHTML =
    '<div class="dh"><b>Sklejka Studio</b><span>Przewodnik · wersja przenośna</span><button onclick="this.closest(\'dialog\').close()">Zamknij</button></div>' +
    '<h3>Od pustego projektu do wycinanki</h3>' +
    '<p><b>Nowy → Szkic.</b> Wybierz figurę i przeciągnij między narożnikami albo wpisz wymiary. Pierwsza figura jest obrysem. Kolejne mogą wycinać otwory, tworzyć grawer lub zmieniać obrys. Wybierz „Odejmij od obrysu” i narysuj arkadę wystającą poniżej ściany, aby uzyskać otwarte przejście. Wybierz „Utwórz w 3D”.</p>' +
    '<p><b>Edycja.</b> Wybierz część i naciśnij E. Na liście konturów wybierz otwór. Narzędziem „Węzły” przeciągaj punkty, dwuklikiem wstawiaj nowe. „Wygnij bok” zamienia odcinek w krzywą przybliżoną odcinkami. Rysunki i grawery są zamknięte. Anulowanie szkicu pozostawia projekt bez zmian.</p>' +
    '<p><b>Obraz / SVG.</b> Wczytaj sylwetkę jako nową część lub wzór na wybranym panelu. Proste wektory SVG są przeliczane bezpośrednio. Dla tekstu, otwartych linii, masek i złożonych efektów sprawdź podgląd lub użyj trybu obrazu. Oddzielne figury w trybie nowej części są pomijane.</p>' +
    '<h3>Montaż i ruch</h3><p>W widoku „Model 3D” kliknij część i przeciągnij strzałkę. <b>Ctrl</b> daje krok 0,1. <b>Shift</b> ustawia 5 mm lub 15°. <b>Alt</b> omija przyciąganie. Strzałki klawiatury zmieniają X i Y, Page Up i Page Down zmieniają Z. Środkowy przycisk przesuwa widok. Wybierz „Prześwietl”, aby znaleźć kolizje.</p>' +
    '<p>W „Dołącz do części” wybierz drugą ścianę i narożnik lub połączenie T. „Dodaj podstawę” generuje płytę z wpustami. Autozłącza wymagają dopasowanych prostych odcinków i kąta prostego. Skośny dach można przykleić. „Zepnij” pozwala przesuwać połączone elementy razem.</p>' +
    '<p><b>Ażur</b> pozwala powielić motyw na podobnych ścianach. <b>Zawias</b> wymaga pionowej ściany z prostą krawędzią przy osi. Wskaż dolną i górną płytę lub dodaj podpory i sprawdź ruch drzwiczek.</p>' +
    '<h3>Szablony i skala</h3><p>Generator Boxes.py działa z lokalnej kopii. Domyślne obrysy są gotowe do odczytu. Zmiana parametrów uruchamia lokalny silnik WebAssembly. Złożone projekty są prezentowane jako płaskie części. Jeśli model jest uproszczony, użyj oryginalnego SVG generatora i sprawdź warstwy.</p>' +
    '<p>„Dopasuj do sklejki” zachowuje grubość, „Miniatura proporcjonalna” skaluje również materiał i służy do oglądania. Walcownia jest poglądowa. Ponowne kliknięcie szablonu przywraca układ domyślny. Przed zmianą zachowaj własną wersję.</p>' +
    '<h3>Arkusze i LightBurn</h3><p>Wprowadź zmierzoną grubość i rzaz. Zrób próbkę pasowania. Kontrola uwzględnia odstępy 3 mm między otworami i od obrysu, ale nie gwarantuje wytrzymałości wszystkich cienkich wypustek. Wspólne cięcie dotyczy przylegających prostych krawędzi. Rozkład dopasowuje prostokąty obejmujące części, bez wkładania detali w otwory.</p>' +
    '<p>SVG zawiera niebieski grawer liniowy, czerwone otwory i czarne obrysy. Ustaw kolejność w LightBurn. Parametry mocy i prędkości są notatkami. Kompensację rzazu stosuj raz. ZIP zawiera każdy arkusz oddzielnie, wykaz części i projekt JSON.</p>' +
    '<h3>Wizualizacja</h3><p>OBJ zapisuje wszystkie bryły w mm z aktualnym otwarciem drzwi, bez graweru i rozsunięcia. PNG zachowuje bieżący widok płótna. Do wycinania służą wyłącznie arkusze SVG.</p><h3>Na pendrive</h3><p>Kopiuj razem <b>Sklejka.html</b> i katalog <b>Studio</b>. Zapisane projekty JSON przenieś osobno. Profile zapisane w przeglądarce można przenieść przyciskami „Profil ↓” i „Profil ↑”. Połączenie internetowe jest potrzebne tylko do sprawdzenia aktualizacji i zewnętrznych linków.</p>' +
    '<small>S · nowy szkic &nbsp; E · edycja &nbsp; R · obrót &nbsp; Ctrl+D · kopia &nbsp; Ctrl+Z / Y · historia &nbsp; Ctrl+S · zapisz projekt</small>'
  doc.showModal()
  doc.scrollTop = 0
}
