# Ülesanne 5 - Brauseripoolne hoidla ja mustand
## Mustand

Kasutasin localStorage hoidlat.
Mustand salvestatakse võtmega piletikassa:draft.
Kirje sisaldab versiooni 2 ja vormi andmeid.
Pärast lehe värskendamist taastatakse vormi andmed.

## Hoidla tunneb ainult sõnet

LocalStorage salvestab väärtused sõnedena.
Objekti otse salvestamisel oli tulemus:
[object Object]
Seetõttu kasutasin JSON.stringify ja JSON.parse meetodeid.

## Versioon

Salvestasin kirje versiooniga 1.
Rakendus ootab versiooni 2.
read() tagastas null.
Vana kirje kustutati.

## Vigade kontrollimine

| Test | Tulemus |
| QuotaExceededError | save tagastas false |
| SecurityError | read tagastas null |
| Vigane JSON | read tagastas null |

QuotaExceededError ja SecurityError kontrollisin
võltsitud hoidla abil.
Try/catch aitab rakendusel edasi töötada ka siis,
kui brauseri hoidla ei ole kasutatav.

## Päritolu

| Aadress | origin-test |
| http://127.0.0.1:3000 | 127.0.0.1 |
| http://localhost:3000 | null |

Hoidla sõltub skeemist, hostist ja pordist.

## Hoidlate võrdlus

| Hoidla | Eluiga | Jagatud vahelehtedes |
| localStorage | Kuni kustutamiseni | Jah |
| sessionStorage | Kuni vahelehe sulgemiseni | Ei |
| IndexedDB | Püsiv | Sama päritolu piires |
IndexedDB sobib suuremate struktureeritud andmete jaoks.

## Turvalisus

LocalStorage ei sobi paroolide ega autentimistunnuste hoidmiseks.
Mustandi salvestamine toimub 400 ms viivitusega.