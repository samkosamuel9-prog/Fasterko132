# Vigília • prototyp 0.1

Kooperatívny horor z kláštora svätej Agáty. Hraj na počítači s myšou, klávesnicou a WebGL 2. Zvuky sú syntetizované, naháňačka má prudký zvukový nástup. Pri vybitej baterke svetlo bliká.

## Spustenie na Windows

Rozbaľ archív. V priečinku obsahujúcom index.html otvor terminál. Ak máš Python 3, spusti

    py -m http.server 8000 --bind 127.0.0.1

Na macOS alebo Linuxe použi python3 namiesto py. V Chrome otvor http://localhost:8000/ a klikni na Sólo tréning. Priamo cez file:// sa moduly nenačítajú. Server zastavíš cez Ctrl+C. Knižnice sú pribalené. Sólo funguje aj offline.

## Hra pre päť ľudí

- Každý otvorí tú istú verziu hry. Pre hru bez sťahovania súborov u kamarátov sprístupni obsah priečinka na statickom HTTPS hostingu. Pri lokálnom vývoji môže mať každý vlastný localhost s týmto projektom. Tvoj localhost sa z cudzieho PC otvoriť nedá.
- Stlač Vytvoriť miestnosť. Pošli šesťmiestny kód štyrom kamarátom. Zadajú meno, kód a vyberú Pripojiť sa. Hostiteľ spustí noc až po zobrazení všetkých mien. Klienti kliknú na Prevziať ovládanie.
- PeerJS používa verejnú signalizačnú službu a WebRTC. Internet je potrebný. Firewally a niektoré siete NAT môžu zabrániť prepojeniu. Vlastný TURN server nie je nakonfigurovaný. Hraj s ľuďmi, ktorým dôveruješ. Hostiteľ musí nechať hru aktívnu. Odpojenie hostiteľa ukončí partiu. Pripojenie počas hry ani návrat po odpojení zatiaľ nie sú podporované.
- Samostatný lokálny test bez internetu funguje na http://localhost:8000/?local v dvoch až piatich kartách rovnakého profilu. Postup je rovnaký. Používa BroadcastChannel, preto takto neotestuješ WebRTC. Prehliadač môže spomaľovať neaktívne karty.

## Prvá noc

WASD a myš ovládajú postavu. Shift je hlučný beh, C alebo ľavý Ctrl čupnutie, F svetlo, E interakcia, G položenie predmetu, M podržanie plánu. Esc uvoľní myš. Čas ďalej beží.

1. Na pláne nájdi A (kotolňa na západe), B (kaplnka na východe) a C (južná brána). Sever je hore. Farebný bod s čiarkou ukazuje tvoju polohu a smer pohľadu.
2. Prehľadaj rohy sektorov. Každý rozvádzač potrebuje 8 zodpovedajúcich poistiek. Z 24 pravých sú dve ťažké. Očadené kusy navyše spôsobia skrat, ďalším E nahoď istič. Modrá AA pridá 48 percentuálnych bodov. Po vybití ostane slabý lúč.
3. Pristúp k úkrytu, pozri sa naň a stlač E. Pri debnách a sudoch drž aj C. Opätovným E vylezieš. Mníška si pamätá vstup, ktorý videla. Úkryt je stav s presunom kamery, bez animácie dverí.
4. Padnutému do 45 sekúnd pomôž cez E. Jeho predmet leží na zemi. Keď padnú všetci, partia končí. V sóle stačí jediný zásah.
5. Keď svietia tri zelené kontrolky, postav sa k mreži na južnej stene sektora C. Pozeraj na ňu a drž E nepretržite 15 sekúnd. Prerušenie vynuluje postup. Otvorenie ukončí kolo víťazstvom.

## Súbory a ladenie

- index.html a style.css tvoria menu, HUD a VHS vrstvu.
- game.js spracúva vstupy, zvuky, plán a hlavný cyklus.
- net.js zabezpečuje PeerJS aj lokálny režim kariet.
- map.js tvorí 49 sektorov v jednej výškovej úrovni, kolízie a náhodné rozmiestnenie.
- enemy.js obsahuje navigáciu a štyri stavy AI.
- world.js simuluje hráčov, interakcie a pravidlá na hostiteľovi.
- render.js vykresľuje scénu cez Three.js pri výške 240 pixelov.
- vendor/ obsahuje Three.js 0.169.0 a PeerJS 1.5.5 s licenciami MIT.
- test.mjs spustíš voliteľne cez node test.mjs (Node 24). Hra Node nepotrebuje.

Prvý spoločný test zameraj na čas prvej poistky, čas zapnutia každého rozvádzača a počet pádov. Cieľ 20 až 30 minút je odhad. Najprv uprav vzdialenosti v scatter() a rýchlosť hliadky v enemy.js. Rozloženie sektorov je pevné. Prenos pohybu používa snímky hostiteľa bez predikcie, takže odozva klienta závisí od siete.
