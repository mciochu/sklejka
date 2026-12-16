function flightGuide(forPrint = false) {
  const panel = $('guide')
  const time = (n, title) =>
    '<a target="_blank" rel="noopener noreferrer" style="color:#6edfc7" href="https://www.youtube.com/watch?v=m1C-WeJIV6M&amp;t=' +
    n +
    's">' +
    title +
    '</a>'
  const duo = millDuo(),
    flat = millFlat()
  let intro = `<div class="dh"><b>Nietulisko Duże</b><span>Ruiny walcowni</span><button onclick="this.closest('dialog').close()">Zamknij</button></div>
 <div style="width:100%;margin-top:12px">${flightPlan().replace(
   '<svg ',
   '<svg style="width:100%;height:auto;display:block;border-radius:8px" '
 )}</div>
 <p>Sklejka <b>${fmt(p.t)} mm</b> · luz <b>${fmt(p.g)} mm</b> · rzaz w projekcie <b>${fmt(
    kerf()
  )} mm</b>. U dołu jest droga, jak w ujęciu 0:45. ${
    flat
      ? 'Kanał EF leży na blacie. Ściany mają jedną lub dwie warstwy, maksymalnie ' +
        fmt(2 * p.t) +
        ' mm.'
      : 'Wszystkie części stoją na własnej krawędzi.'
  } Zielone ściągi o wysokości ${fmt(4 * (p.unit || 1))} mm zastępują podstawę pod wolnymi filarami.</p>
 <h3>Montaż na równym blacie</h3>
 <ol style="line-height:1.55;padding-left:22px">
 <li>Najpierw wytnij próbkę na tym samym materiale. Oznacz części ołówkiem od spodu według mapy arkusza. Złóż na sucho i sprawdź kąty przed klejeniem.</li>
 ${
   flat
     ? `<li><b>Kanał EF.</b> Połóż jedną płaską część grawerem do góry. Dłuższy koniec rozdzielacza F skieruj ku drzewom. Krótszy powinien znaleźć się przy C. Po obu stronach zostają prześwity. Poprzeczka E i rozdzielacz F tworzą jeden wykrój.</li>
 <li><b>Komora.</b> Sklej C z C2 i D z D2, licami z grawerem na zewnątrz. C2 i D2 mają być od strony drogi. Ustaw W nad lewym końcem E, tak aby wycięcie w dolnej krawędzi W objęło to ramię. Włóż C w górne gniazdo i D w dwa gniazda bliżej drogi. Dosuń V z prawej strony na czopy C i D i koniec E. Zlicuj końce E z zewnętrznymi powierzchniami W i V. Przyklej EF w obu wycięciach. Wstaw S w V, wolny koniec zostaw przed W.</li>
 <li><b>Siedem nakładek z gniazdami.</b> Ustaw L1 i P1 bliżej drogi, L2 i P2 bliżej drzew. Po stronie drogi przyklej L11a, L25a i P22a, po stronie drzew L13b, L21b, P13b i P21b. Dla L11a, L21b i P21b wybierz pierwszy szeroki filar licząc od kanału. Pozostałe umieść na skrajnych filarach. Zrównaj dolne krawędzie. Gniazda zostaw wolne od kleju. Pozostałe filary mają po jednej warstwie.</li>`
     : `<li><b>Próg E i rozdzielacz F.</b> Wsuń F od góry w E, ustawiając dłuższe ramię ku drzewom. Po lewej przyklej F1 na dłuższym ramieniu i F3 na krótszym, dosuwając obie do E. Po prawej dopasuj F2 i F4. Na zewnętrznych bokach F1 i F2 przyklej F5 i F6 w odległości ${fmt(
         ((29 * p.niet) / 680) * (p.unit || 1) - p.t / 2
       )} mm od krawędzi E. ${
         duo
           ? 'Na krótkim ramieniu przyklej F7 na F3 oraz F8 na F4, przy samym E. Przepusty w E skieruj grawerem ku drzewom. '
           : ''
       }Wyrównaj dolne krawędzie na blacie.</li>
 <li><b>Środek.</b> ${
   duo
     ? 'Sklej C z C2 i D z D2, zgrywając obrysy i otwory. C2 i D2 mają być od strony drogi, a grawery na zewnątrz. '
     : ''
 }Wsuń C z trzema arkadami, D z wyrwą po lewej i próg E w lewy mur W. Domknij z prawej murem V. C zajmuje górne gniazda w osi przednich filarów. Niższe zostają dla L1 i P1. Wsuń S w V od strony środka przy drodze.${
         duo ? ' Niski koniec S nie dochodzi do W. Pozostaw prześwit przy arkadzie.' : ''
       }</li>
 <li><b>Filary.</b> Cztery rzędy to L1, P1 od drogi oraz L2, P2 od drzew. W tych czterech rzędach okładziny z literą „a” przyklej od drogi, „b” od drzew. Licz wysokie filary od kanału na zewnątrz, pomijając niskie resztki. Przykładowo L21b oznacza tylną okładzinę pierwszego wysokiego filara L2. Zostaw odsłonięte wszystkie gniazda.</li>`
 }
 ${
   duo && !flat
     ? `<li><b>Końce skrzydeł.</b> Ustaw plan drogą do siebie. W częściach biegnących od drogi ku drzewom litera „a” znaczy lewy bok, „b” prawy. Przyklej pary L31 i P31 do ukośnych zakończeń L3 i P3 przy szczytach. Na P3 dopasuj P32 do pierwszego wolnego filara od strony P2, P33 do drugiego. L41 należy do wysokiego odcinka L4 przy drodze, L51 do najwyższego filara L5. Okładzinami P41 obłóż skos P4. Zostaw czopy wolne.</li>`
     : ''
 }
 ${
   duo
     ? `<li><b>Trzymaj rzędy równolegle.</b> Wstaw L5 między L13b i L25a, wysokim pojedynczym filarem bliżej L1. Wstaw P4 między P13b i P22a, wysokim końcem przy P1. Skos opada ku środkowi skrzydła. Wsuń razem L1 i L2 w W, potem P1 i P2 w V. W L11a umieść L4. Do L21b i P21b dołącz L3 i P3, kierując ukośne zakończenia ku drzewom.</li>`
     : `<li><b>Powroty murów.</b> Wsuń cztery rzędy w W i V. Do L11a dosuń L4, do L13b część L5, a do P13a przyporę P4. W gniazda L21b i P21b wsuń odpowiednio L3 i P3, kierując ich wolne końce ku drzewom.</li>`
 }
 <li><b>Szczyty.</b> Na końce W i L3 nasuń A2, na V i P3 nasuń R2. Na wolny koniec W przy drodze załóż B2. Zakryj czopy warstwami zewnętrznymi A1, R1 i B1. Grawery obu warstw powinny być widoczne na zewnątrz. Odbicia są już w pliku cięcia. Sklej po ostatniej przymiarce.</li>
 </ol>
 <h3>Materiały i granice dokładności</h3>
 <p>Drone Scapes Travel, „Poznaj historię Walcowni w Nietulisku Dużym”. ${time(
   20,
   '0:20 · układ od tyłu'
 )} · ${time(34, '0:34 · B')} · ${time(45, '0:45 · całość')} · ${time(58, '0:58 · kanał')} · ${time(
    69,
    '1:09–1:21 · rzut'
  )} · ${time(82, '1:22 · wyrwa D')} · ${time(98, '1:38 · mur W')} · ${time(
    112,
    '1:52 · szczyty i arkady'
  )}.</p>
 <p>Śledzenie ruchu w 5163 klatkach. Do ustalenia planu wykorzystano 349 klatek od 2075 do 2423, licząc od zera. Dopasowanie do ujęcia ukośnego wykorzystuje 12 punktów. Film powstał przed remontem z 2026 r. Widać na nim dwa pełne okulusy oraz fragment trzeciego, różne stopnie zamurowania prześwitów i rozdzielacz pomiędzy komorami.</p>
 ${
   duo
     ? `<p><b>Drugi film · „Wielka powódź ZNISZCZYŁA tę fabrykę!”</b> Analiza zmiany obrazu objęła 5309 klatek. Ujęcie 0:01 pomaga rozmieścić skrajne podpory, 0:33–0:44 pokazuje ceglane łuki B, a 0:57–1:05 dwa przepusty E i koniec F. Obrót 1:21–1:32 pozwala ustalić położenie narożników i zagłębień. W 2:00–2:11 widać zwrot skosu P4, a w 2:20 wypełnienia W. Nie ustalono daty nagrania drugiego filmu.</p>
 <p>${
   flat
     ? 'W modelu E i F są płaskie. Dwa sklepienia widoczne na filmie pominięto w pionie, zachowano położenie poprzeczki, zarys rozdzielacza i grawer kamieni.'
     : 'Wysokość przepustów E dostosowano do wspólnego poziomu blatu.'
 } Niebieskie zarysy na planie pokazują ślady zagłębień widoczne na filmie. Pozostają poza arkuszem do cięcia. ${
         flat
           ? 'Przypory i podpory mają uproszczone przekroje.'
           : 'Skrajne podpory, skosy i szerokość rozdzielacza uproszczono do całych warstw sklejki.'
       }</p>`
     : ''
 }
 <p><b>Przybliżenia.</b> Nie ma pomiaru terenowego. Wysokości, rozstaw, grubość, drobne ubytki i liczba słabo widocznych reliktów są szacunkowe. Zarys zagłębień na planie jest orientacyjny. Dno kanału i wykopy leżą poniżej wspólnego poziomu makiety. Grawer sugeruje układ kamienia i cegieł. Ściągi i połączenia służą wyłącznie do montażu. Oddzielny budynek przy boisku pozostaje poza modelem głównej walcowni.</p>`
  if (forPrint) return intro
  panel.innerHTML = intro
  panel.showModal()
  panel.scrollTop = 0
}
function flightCoupon() {
  let t = p.t,
    w = 7 * (t + 7) + 8,
    h = 30
  return svg(w, h, [
    [
      rect(1, 1, w - 2, h - 2),
      ...Array.from({ length: 7 }, (_, j) => rect(6 + j * (t + 7), 6, t + p.g + (j - 3) * 0.05, 18))
    ]
  ])
}
