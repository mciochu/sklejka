# Sklejka Studio 1.7

Projektowanie modeli 3D z płaskich części ze sklejki i eksport arkuszy SVG do LightBurn. Program działa lokalnie w przeglądarce.

**[Pobierz Sklejka-Studio-1.7.zip](https://github.com/mciochu/sklejka/releases/download/v1.7/Sklejka-Studio-1.7.zip)** · [Wszystkie wydania](https://github.com/mciochu/sklejka/releases)

## Uruchomienie

Rozpakuj cały ZIP. Otwórz jeden z dwóch plików dwuklikiem w Edge, Chrome lub Firefox.

| W folderze programu | Do czego służy |
| --- | --- |
| **Podzial.html** | Otwiera walcownię z dzieloną podstawą, 55 części na arkuszu 300 × 220 mm. |
| **Sklejka.html** | Otwiera edytor z wariantem 30-częściowym. Wybierz **＋ Nowy**, żeby zacząć od zera. |
| **Studio/** | Zawiera kod edytora, generatory offline, instrukcję i źródła. Pozostaw ten katalog obok obu plików HTML. |

Na pendrive skopiuj cały rozpakowany folder. Program działa bez instalatora, serwera, konta i internetu. Własne projekty zapisuj osobno jako JSON, żeby zachować je przy zmianie wersji.

## Od szkicu do lasera

1. Po lewej rozwiń **Szablony i generatory** albo wybierz **Szkic**. Możesz wczytać SVG lub obraz oraz skorzystać ze 185 generatorów Boxes.py.
2. Ustaw **Materiał i profil** oraz **Wymiary i skalę**. Dopasowanie zachowuje grubość sklejki. Miniatura proporcjonalna zmienia także grubość i służy do podglądu.
3. W **Modelu 3D** przesuwaj i obracaj części. W **Panelu 2D** edytuj kontury, otwory i grawer. W prawym panelu znajdziesz połączenia, ażury i zawiasy.
4. W **Arkuszach** ustaw szerokość, wysokość i odstęp. Sprawdź kontrolę projektu i pole z marginesami dla bieżącego arkusza. Wspólne cięcie daje pierwszeństwo mniejszej liczbie arkuszy. Jeśli lepszy wynik dają osobne obrysy, program pokaże to w podsumowaniu.
5. Użyj **Zapisz projekt**, aby zachować edytowalny JSON. **Otwórz** wczyta go na drugim komputerze. Profil materiału można przenieść osobno. Dla nowych projektów obowiązuje limit 300 części, 500 otworów i grawerów łącznie na panel oraz 100 mm grubości. Jeśli starszy zapis otwiera się w trybie odzyskiwania, zmniejsz go przed ponownym zapisem.

### Przygotowanie SVG

| Kolor | Operacja |
| --- | --- |
| Niebieski | Najpierw wykonaj grawer, w tym numery par. |
| Czerwony | Tnij od środka. W tej grupie mogą być otwory, wpusty **i obrysy drobnych części**. Część umieszczoną w otworze wytnij przed otaczającym ją otworem. |
| Czarny | Na końcu wytnij pozostałe obrysy. W podglądzie złote odcinki oznaczają wspólne krawędzie cięte raz. |

Przed cięciem sprawdź w LightBurn wymiary w mm, kolejność i symulację przejazdów. Wyeksportuj próbkę z tymi samymi ustawieniami. Po włączeniu kompensacji w SVG wyłącz ją w LightBurn. Przy wspólnym cięciu SVG pozostaje nominalny. Wspólnych linii nie kompensuj. Kontrola wykrywa m.in. przewężenia pomiędzy przeciwległymi, prawie równoległymi odcinkami. Obejrzyj także ostre narożniki i cienkie wypustki.

## Walcownia w Nietulisku Dużym

| Wariant | Konstrukcja |
| --- | --- |
| 30 części | Domyślny. Płaski kanał EF bez wspólnej podstawy. |
| 52 części | Jedna płyta środkowa, osobne skrzydła i filary. |
| 55 części | Sześć płyt połączonych przy brzegach kanałów. Skrót **Podzial.html** otwiera arkusz 300 × 220 mm. Wybór **Szablony i generatory → Podział płyty** zachowuje bieżący format arkusza. |

Dla makiety 55-częściowej o szerokości 320 mm przy sklejce 3 mm, luzie 0,08 mm, odstępie 3 mm i dozwolonych obrotach wystarcza jeden arkusz 300 × 220 mm. Pole z marginesami wynosi 298,471 × 219,85 mm. Na tym układzie filary P1-4 i L2-5 mieszczą się wewnątrz otworów. Na innych formatach sprawdź listę **Na tym arkuszu**.

W wersji 1.7 dwa wykopy tworzą krawędzie sąsiednich płyt. Na złożonej podstawie łączna długość styków spadła z 510,05 do 235,46 mm. Zmieniły się kontury wszystkich sześciu płyt. Nie mieszaj elementów podstawy z różnych wersji. Stare projekty JSON zachowują poprzednie obrysy i położenie numerów.

Dopasuj 62 pary małych oznaczeń. Na płaskim stole połącz środek na uskoku 60–60, następnie wloty 61–61 i 62–62. Opuść skrzydła 36 i 37 pionowo, dopasowując oba naroża każdego skrzydła jednocześnie. Przed klejeniem sprawdź pozycję murów W i V oraz ciągłość kanałów. Krótkie styki służą do ustalenia pozycji. Sklej brzegi płyt przed podnoszeniem makiety.

Polecenie **Kopia do cięcia** dodaje niezależną część zapasową z aktualnym obrysem, czopami i grawerem. Wykonaj ją po ustawieniu skali.

Wymiary zabytku są przybliżone. [Materiały do makiety i źródła programu](ZRODLA.md) obejmują dokumentację kanałów, ujęcia ruin oraz biblioteki wykorzystane przez edytor. Wzmocnienia dotyczą nowych szablonów. Otwarcie wcześniejszego projektu zachowuje jego obrysy.

## Dla rozwijających program

W [repozytorium](https://github.com/mciochu/sklejka) są dwa katalogi. `Studio/` zawiera program, a `tools/` narzędzia wydania i testy w `tools/test/`. Plik `Sklejka.html` określa kolejność skryptów i stylów. Po edycji wystarczy odświeżyć kartę. Zobacz też [mapę kodu](https://github.com/mciochu/sklejka/blob/main/AGENTS.md).

Opcjonalne narzędzia korzystają z Node.js 22 lub nowszego i standardowej biblioteki. Nie trzeba instalować pakietów.

| Polecenie | Wynik |
| --- | --- |
| `node tools/studio.cjs find millChannel` | Definicja i miejsca użycia funkcji z numerami linii |
| `node tools/studio.cjs check` | Kontrola plików, składni i testy funkcjonalne |
| `node tools/studio.cjs build` | Testy i przenośny folder `dist/Sklejka-Studio/` z dwoma plikami HTML i katalogiem `Studio/`. |

Wydanie powstaje z listy `portableFiles` w `tools/manifest.cjs`. Dokumentacja trafia do `Studio/`. Do ZIP-a włączaj wyłącznie pliki z tej listy, ponieważ w `dist/` mogą być też prywatne zapisy. Gotowa paczka jest załącznikiem do wydania na GitHubie.

## Biblioteka generatorów

[Boxes.py](https://github.com/florianfesti/boxes) tworzą Florian Festi i współautorzy (GPL-3.0-or-later). Obliczenia działają lokalnie przez [Pyodide 0.25.1](https://github.com/pyodide/pyodide/tree/0.25.1) (MPL-2.0). Źródła i teksty licencji użytych składników są w aplikacji pod **Biblioteka Boxes.py → Źródła i licencje**. Katalog ładuje się przy otwarciu biblioteki, a silnik przy przeliczeniu parametrów lub pobraniu wbudowanych paczek. Ręczne sprawdzenie zmian na GitHubie oraz odnośniki zewnętrzne wymagają sieci.

Nie każdy generator daje się w pełni przedstawić panelami 3D. W takich przypadkach sprawdź komunikat generatora i oryginalny SVG przed cięciem.
