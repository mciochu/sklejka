# Sklejka Studio

Projektowanie modeli 3D z płaskich części ze sklejki i eksport arkuszy SVG do LightBurn. Program działa lokalnie w przeglądarce.

## Uruchomienie

1. Pobierz [ZIP z GitHuba](https://github.com/mciochu/sklejka/archive/refs/heads/main.zip) i **rozpakuj całość**.
2. Otwórz **Sklejka.html** w aktualnym Edge, Chrome lub Firefox.
3. Na pendrive skopiuj razem **Sklejka.html** i cały folder **Studio**. Pozostałe pliki służą do pracy nad kodem.

Do pracy z modelem nie potrzeba instalatora, serwera, konta ani połączenia z internetem. Po otwarciu zobaczysz makietę walcowni w Nietulisku Dużym. Przycisk **＋ Nowy** otwiera pusty projekt.

## Od szkicu do lasera

- Zacznij od **Szkicu**, importu SVG lub obrazu, wbudowanego szablonu albo jednego ze 185 generatorów Boxes.py.
- Ustaw grubość sklejki, luz montażowy i rzaz. W **Modelu 3D** przesuwaj i obracaj części. W **Panelu 2D** edytuj kontury, otwory i grawer.
- W **Rozmiarze całego modelu** wybierz oś lub mnożnik. Tryb dopasowania zachowuje grubość materiału. Miniatura proporcjonalna skaluje też grubość.
- W **Arkuszach** sprawdź komunikaty o błędach, wymiary i wspólne cięcie. Eksportuj SVG. Niebieski oznacza grawer liniowy, czerwony otwory, czarny obrys. Przed cięciem sprawdź w LightBurn wymiary w mm, kolejność i kompensację rzazu. Wykonaj próbkę pasowania.
- **Zapisz projekt** pobiera edytowalny JSON. Zabierz go na drugi komputer i użyj **Otwórz**. Profil materiału zapisany w przeglądarce przenieś przez eksport i import profilu.

Makieta Nietuliska jest interpretacją ujęć ruin. Wymiary zabytku są szacunkowe. Aktualny wariant zawiera 30 części, płaski kanał EF i maksymalnie dwie warstwy sklejki. Starsze projekty zachowują własne warianty.

## Dla rozwijających program

HTML jest również listą skryptów i stylów. Po edycji wystarczy odświeżyć kartę. [Mapa kodu i wskazówki dla AI](AGENTS.md) pomagają znaleźć miejsce zmiany bez czytania całej aplikacji.

Opcjonalne narzędzia korzystają z Node.js 22 lub nowszego i standardowej biblioteki. Nie trzeba instalować pakietów.

| Polecenie | Wynik |
| --- | --- |
| `node tools/studio.cjs find millChannel` | Definicja i miejsca użycia funkcji z numerami linii |
| `node tools/studio.cjs check` | Kontrola plików, składni i testy funkcjonalne |
| `node tools/studio.cjs build` | Testy, następnie przenośna paczka `dist/Sklejka-Studio.zip` zawierająca sam program |

## Biblioteka generatorów

[Boxes.py](https://github.com/florianfesti/boxes) tworzą Florian Festi i współautorzy (GPL-3.0-or-later). Obliczenia działają lokalnie przez [Pyodide 0.25.1](https://github.com/pyodide/pyodide/tree/0.25.1) (MPL-2.0). Źródła i teksty licencji użytych składników są w aplikacji pod **Biblioteka Boxes.py → Źródła i licencje**. Katalog ładuje się przy otwarciu biblioteki, a silnik przy przeliczeniu parametrów lub pobraniu wbudowanych paczek. Ręczne sprawdzenie zmian na GitHubie oraz odnośniki zewnętrzne wymagają sieci.

Nie każdy generator daje się w pełni przedstawić panelami 3D. W takich przypadkach sprawdź komunikat generatora i oryginalny SVG przed cięciem.
