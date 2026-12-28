# Vigília 0.3 • Nočná služba

## Inštalácia aktualizácie

Rozbaľ obsah ZIP do pôvodného priečinka hry 0.2, priamo vedľa index.html. Potvrď prepísanie. Nechaj tam pôvodný priečinok vendor a style.css. Nový priečinok media musí byť vedľa vendor. Všetci hráči potrebujú rovnakú verziu. Ak si predtým menil kód, ulož si kópiu.

V tomto priečinku s Pythonom 3 spusti príkaz

    py -m http.server 8000 --bind 127.0.0.1

Na macOS a Linuxe použi python3 namiesto py. V Chrome otvor http://localhost:8000/ a daj Ctrl + F5. Priamo cez file:// hra nefunguje. Ak server už beží v správnom priečinku, stačí obnoviť stránku.

## Ako uniknúť

- Podrž M pre plán. Oranžové čiarky sú zatvorené dvere. Žltá bodka ukazuje teba a smer pohľadu, biele tím, červené zajatcov. Cela je na severozápade, vchod je z východnej chodby.
- Pohyb WASD, myš, beh Shift, čupnutie C alebo ľavý Ctrl, svetlo F. Modré batérie automaticky obnovia časť energie. Pri vybití ostane slabý blikajúci lúč.
- E otvorí alebo zavrie dvere, zdvihne predmet alebo aktivuje úkryt. Aktívne úkryty majú svetlú značku. Otočením myši v úkryte sa rozhliadneš. Ak ťa mníška videla vojsť, môže ťa vytiahnuť.
- Môžeš niesť jediný predmet. G ho pustí a ľavé tlačidlo ho hodí. Fľaša, tanier a váza sa rozbijú. Pozor na črepy. Hluk môže odlákať mníšku, pokiaľ nikoho priamo nevidí.
- Pohľadaj 12 červených kanistrov. Každý z generátorov A (kotolňa), B (kaplnka) a C (vrátnica) potrebuje 4. Postav sa k motoru a drž E šesť sekúnd na každý kanister. Keď je plný, drž E ďalšie štyri sekundy. Štart počuť v celom areáli. Prerušená akcia začína odznova. Benzín sa odpočíta až po úplnom naliatí.
- Po spustení všetkých troch drž E pri mreži na južnom konci vrátnice 15 sekúnd. Otvorenie ukončí kolo.
- Prvé chytenie znamená celu. Predmet spadne na mieste útoku. Spoluhráč drží E pri mreži cely 5 sekúnd. V sóle môžeš vypáčiť zámok podržaním E na 7 sekúnd. Druhé chytenie znamená smrť a sledovanie tímu. Ak nikto z partie neostane voľný, kolo končí.
- Hra obsahuje prudké zvukové efekty, záblesky a pohyb kamery pri chytení. Pred prvým kolom si stíš slúchadlá.

## Multiplayer

Vytvor miestnosť, pošli šesťmiestny kód a počkaj na hráčov. Hostiteľ spustí hru, ostatní kliknú na Prevziať ovládanie. WebRTC cez PeerJS potrebuje internet. Vlastný TURN server nie je pribalený a niektoré siete priame spojenie blokujú. Hostiteľ musí mať hru aktívnu. Po začiatku kola sa už nedá pripojiť. Odchod hostiteľa ukončí partiu. Esc uvoľní myš, čas pokračuje.

Na spoločný test v kartách jedného profilu použi na každej adrese http://localhost:8000/?local. Tento režim využíva BroadcastChannel. Na rôznych počítačoch potrebuje každý prístup k hre cez webhosting alebo vlastný lokálny server. Kód miestnosti sám hru neprenáša.

## Prototyp

Rozloženie kláštora je pevné. Menia sa pozície zásob a výber aktívnych úkrytov. Nábytok, tvár na 3D modeli, animácie, zámky a fyzika predmetov sú štylizované. Záchrana presunie hráča pred mrežu. Hudba využíva dve nahrávky. Pri približovaní mníšky sa tichý podklad zosilní a otvorí sa zvukový filter. Pri prenasledovaní nastúpi samostatná skladba. Efekty vrátane výkriku sú syntetické.

Test pravidiel spustíš voliteľne cez node test.mjs (Node 24). Hra Node nepotrebuje. Veľkosť miestností a nábytok upravuje map.js, pravidlá world.js, navigáciu enemy.js, scénu render.js, zvuk sound.js, rozhranie a vstupy game.js a spojenie net.js.
