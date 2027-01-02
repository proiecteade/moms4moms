# CONTEXT — 💜 Moms4Moms — moms4moms.ro

> Citește-l la începutul fiecărui chat despre acest repo; actualizează-l la final.

## Ce e
Platforma de recomandări de medici (Next.js 16 + Supabase), plus /unde-iesim, /splitbill, /secretsanta, /provocari și /horoscop (vezi HOROSCOP.md).

- **Adresă:** https://moms4moms.ro
- **Repo:** proiecteade/moms4moms (branch main)

## Structură
`.claude`, `CLAUDE.md`, `archive`, `header.png`, `jsconfig.json`, `middleware.js`, `next.config.mjs`, `package-lock.json`, `package.json`, `public`, `scripts`, `src`, `supabase`

## Unde stau datele
Toate datele sunt în Supabase (medici, recenzii, restaurante, splitbill_*, secretsanta_*). CLAUDE.md e parțial depășit (scris în aprilie 2026).

## Cum se publică
Vercel publică automat din branch-ul main. Hellomeri.go.ro nu e implicat.

## Stare
- Ultimul commit înainte de reorganizare: 2026-11-11 — Secret Santa: listele de dorințe ale tuturor în panoul organizatoarei

## Unde sunt cheile (fără valori)
- Cheile Supabase (URL, anon, service role): în Vercel → proiectul moms4moms → Settings → Environment Variables (și local în `.env.local`, care nu e în git).
- Parola bazei de date Supabase: în Supabase → proiectul moms4moms → Settings → Database (se poate reseta fără să strice site-ul).
- Contul de admin al site-ului: Supabase Auth (contul email/parolă, marcat `app_metadata.role = 'admin'`).
- Tokenul serverului (Hermes, read-only pe proiecteade, expiră 27 oct 2027): pe server, `~/.config/proiecteade/token`.
- Recomandare: toate cheile de mai sus și parolele conturilor (GitHub, Vercel, Supabase) într-un manager de parole.

## Backup
- Baza de date Supabase: săptămânal, în repo-ul privat `proiecteade/backup` (`supabase/moms4moms/`).

## Cum lucrăm
- Proiectul Claude: **💜 Moms4Moms** — chatul 🛠 Features pentru cod/design, chatul 📝 Conținut doar pentru date.
- Claude face tot git-ul (commit, push) și verifică pagina live după publicare. Adelina nu urcă nimic manual.
- La finalul fiecărei sesiuni, Claude adaugă o linie în „Jurnal” mai jos.
- Reguli de publicare pe server: vezi HERMES.md.

## Jurnal
- 2026-11-12: creat CONTEXT.md și HERMES.md (organizarea pe proiecte Claude cu chat Features + chat Conținut).
- 2026-11-12: adăugat „Unde sunt cheile” și „Backup”.
- 2026-11-12: securitate — activat RLS pe `contact_messages` (alertă critică Supabase). Vizitatorii doar trimit mesaje; citire/marcare/ștergere doar adminul (`app_metadata.role='admin'`). Șterse 3 politici vechi prin care orice cont logat citea mesajele. SQL: `supabase/contact-messages-rls.sql`.
- 2026-11-12: securitate — moderarea doar pentru admin: la `doctors`, `reviews`, `suggestions`, `site_feedback` doar adminul (`public.is_admin()`) vede ce e în așteptare, aprobă, modifică, șterge. Fiecare își poate șterge doar recenziile și recomandările proprii (înainte oricine, fără cont, ștergea orice recomandare). SQL: `supabase/admin-only-moderation.sql`. De verificat: tabelul `restaurants` nu există în baza de date, deși „Unde ieșim” îl folosește.
- 2026-11-13: /horoscop: pagină publică cu design mistic (12 zodii, pagină pe zodie cu secțiunea „Pentru mămici”, „Atenție pentru toți” cu perioade, dicționarul planetelor) + admin la /horoscop/admin (editare, aprobare pe zodie, publicare pe lună, acces pentru încă un admin prin `horoscope_admins`). Tabele: `horoscope_months`, `horoscope_entries`, `horoscope_admins` (SQL: `supabase/horoscop-schema.sql`). Noiembrie 2026 importat ca ciornă. Nav/Footer ascunse pe /horoscop (SiteShell). Reguli: HOROSCOP.md.
- 2026-11-13: /horoscop personalizat: logat → horoscopul tău + familia (zodie, ascendent, Luna calculate din data, ora și localitatea nașterii), compatibilități, „Atenție în familia ta”. Tabel nou `horoscope_profiles` (RLS doar proprietarul), coloane noi `family` și `kids` în `horoscope_entries`, `signs` pe fiecare perioadă. Pagina zodiei: „Tu ca mamă” lângă „Sănătate”, Atenție complet. Fără dicționar pe site. CSP: adăugat geocoding-api.open-meteo.com. Privacy: secțiunea 6b.
- 2026-11-13: horoscop — gen (f/m) pe fiecare profil și texte cu `{masculin|feminin}` (funcția `g()` din `src/lib/horoscop.js`); copiii cu aceeași zodie se diferențiază prin ascendent (textul lunar al ascendentului) și Lună (`MOON_NEEDS`); login pornit de pe /horoscop întoarce la /horoscop; ciorna lunară programată pe 20 ale lunii.
- 2026-11-13: noiembrie 2026 aprobat și publicat (la cererea Adelinei).
- 2026-11-13: horoscop — cardurile familiei arată doar relația pe luna asta (`pair_notes` pe lună + zile comune); pagină nouă /horoscop/familie/<id> cu horoscopul complet al fiecărui membru; linkuri spre horoscopul general pe toate paginile personale.
- 2026-11-13: horoscop — pagina copilului: „pe larg” (câmp lunar `kids_more`) + portretul fix al copilului pe zodie (`KID_PROFILE`); forme pentru pereche „voi două / amândouă” (`((m|f))`).
- 2026-11-13: horoscop — pe pagina copilului, caseta „Idee de activitate luna asta” (câmp lunar `kids_activity`).
- 2026-11-13: login din /horoscop → întoarcere garantată pe /horoscop (localStorage `post_login`, citit în AuthProvider), chiar dacă Supabase trimite pe pagina principală; mesaj de login specific pe /horoscop.
- 2026-11-13: Supabase → Auth → URL Configuration: adăugate redirect URLs `https://www.moms4moms.ro/**` și `https://moms4moms.ro/**` (înainte doar /auth/callback fără www, deci logarea cădea pe Site URL).
- 2026-11-13: horoscop — lista de localități reparată pentru Safari/iPhone (z-index peste cardurile cu backdrop-filter, închidere la atingere în afară, buton „Închide lista”, Enter alege prima variantă, mesaj dacă nu alegi din listă).
- 2026-11-13: eroare „This page couldn't load” pe /horoscop pentru 5 conturi care puseseră două persoane „Eu”: am mutat al doilea „Eu” pe relația nouă `altcineva` („Alt membru”), formularul nu mai permite două „Eu”, inserările întorc id (fără dubluri la reîncercare), pagină de eroare prietenoasă `src/app/horoscop/error.js`.
- 2026-11-13: dubla salvare în formularul de familie (butonul se reactiva înainte de redirect) → persoane dublate; blocat cu `lock` + insert care întoarce id.
- 2026-11-13: șterse 10 profiluri dublate (5 conturi, inclusiv Lorena), păstrat originalul cel mai vechi; 0 dubluri rămase.
- 2026-11-13: horoscop — „Azi pe cer”, zile de naștere (mesaj + idee de petrecere/cadou), „Cum să-i vorbești” pe pagina copilului, compatibilitatea dintre frați (pe pagina ta și pe pagina fiecărui copil).
- 2026-11-13: horoscop — pe pagina fiecărui membru, secțiunea „<nume> și ceilalți”: compatibilitatea cu fiecare alt membru (frați, părinte–copil la persoana a III-a, adulți), `familyPair()` în horoscopKids.js.
- 2026-11-21: horoscop — ciorna pentru decembrie 2026 (`scripts/horoscop/2026-12.json`) importată în Supabase ca `draft` (12 zodii, 18 perioade, pair_notes). AstroCafe afișa încă noiembrie, așa că temele s-au scris din calendarul astrologic (Cafe Astrology, Astrooly, TropicalAstro) + Urseanu pentru Lună Nouă/Plină. Așteaptă aprobarea adminilor.
- 2026-11-22: decembrie 2026 publicat de Adelina. /horoscop arată implicit luna curentă (ora României), nu cea mai nouă publicată; dacă luna următoare e publicată apare banda „Horoscopul pentru <luna> e gata” + bara „Alte luni” (luna viitoare, luna asta, lunile trecute), și pe varianta personalizată. Cod: `currentMonth()` în `src/lib/horoscopData.js`, `src/components/horoscop/MonthNav.js`.
- 2026-12-02: horoscop — „Cât de norocoasă e ziua ta în 2027” (calcul propriu: numerologie + luna nașterii vs anul Caprei de Foc, loc din 366): pe pagina ta pentru toată familia, pe pagina fiecărui membru și pe pagina publică (alegi ziua și luna).
- 2026-12-02: horoscop — norocul 2027 folosește acum exact locurile de pe japaneseluckcalendar.com (transcrise din tabelul lor, 366 verificate), cu mențiunea „după Japanese Luck Calendar” (fără link). Textele explicative rămân ale noastre.
- 2026-12-11: /splitbill — la poza bonului sunt acum două butoane: „Fă poză” (camera) și „Alege din galerie” (poze primite de la alții); la fel „Poză nouă” / „Din galerie” când bonul are deja poză.
- 2026-12-11: /splitbill — alocarea are modul „👤 Pe persoană” (implicit pe telefon): îți alegi numele, apoi + / − / ½ pe fiecare produs, cu ce a mai rămas, cine a mai luat și totalul tău jos; „▦ Tabel” rămâne (implicit pe desktop). Datele se salvează la fel (aceleași operații `alloc`). Corectate manual cantitățile pe bonul Nea Mitică (apă plată 14, Hugo 2, Carbo 3, Mortadela 5), fără să ating alocările. Jos, sub total: „Transferă-i <plătitoarea> X lei” + buton „Am achitat” (scrie în `transfers`, ca în Sumar).
- 2026-12-11: /splitbill — fiecare ieșire are link propriu (`/splitbill#<id>`, buton 🔗 în antet care deschide Share sau copiază linkul); „Alocare” e primul tab și se deschide implicit; cantitățile apar mereu în paranteză la nume.
- 2026-12-18: horoscop — pagină nouă /horoscop/2027 (previziunile pe tot anul: marile momente ale anului + 12 pagini /horoscop/2027/<zodie> cu anul pe scurt, până/din 26 iulie, Saturn, Uranus, planeta zodiei, „Tu ca mamă”, copilul, lunile bune/cu grijă, sfatul anului). Texte fixe în `src/lib/horoscop2027.js`, scrise în cuvintele noastre din previziunile anuale Cafe Astrology (sursa nu apare pe site). Linkuri din /horoscop și din fiecare pagină de zodie.
- 2026-12-18: /horoscop/2027 — logată: secțiunea „Familia ta în 2027” (pe pagina anului și pe fiecare pagină de zodie), cu un card pentru fiecare membru adăugat (copiii: textul copilului pe zodia lor, cu numele și genul; partenerul/alții: rezumatul zodiei), lunile bune/cu grijă și link spre anul lor. Butonul „Anul tău: <zodie>”. Caseta generică „Copilul <zodie>” apare doar fără familie. Textele `kid` au acum forme `{m|f}`.
- 2026-12-24: horoscop — ciorna pentru ianuarie 2027 (`scripts/horoscop/2027-01.json`) importată în Supabase ca `draft` (12 zodii, 22 perioade, pair_notes), rulată o singură dată pentru că taskul din 20 decembrie nu a pornit. AstroCafe afișa încă decembrie, iar tabelul Urseanu nu are încă 2027, așa că datele și orele (Lună Nouă 7 ian., Lună Plină 22 ian.) sunt din Astro-Seek, Cafe Astrology, Astrooly și Bonnie Sorsby, verificate și prin calcul. Așteaptă aprobarea adminilor.
- 2026-12-30: ianuarie 2027 publicat la cererea Adelinei (12 zodii aprobate + luna publicată). /horoscop trece singur pe ianuarie pe 1 ianuarie (ora României); până atunci e în „Alte luni” ca luna viitoare.
- 2027-01-01: secțiune nouă /provocari (redirect de la /challenge): pornești sau intri într-o provocare, bifezi zilnic (azi sau ieri), „Fetele” cu încurajări și felicitări (un mesaj pe zi de la o persoană la alta), Progres, Descoperă, invitații prin /provocari/<cod>. Folosește conturile existente. Aplicație instalabilă (`public/provocari/app.webmanifest`, `public/provocari-sw.js`) cu notificări web pe Android și iPhone (pe iPhone doar din aplicația pusă pe ecran). Date: schema privată `provocari` + funcțiile `public.prov_*` (SQL: `supabase/provocari-schema.sql`); notificările pleacă prin Edge Function `provocari-push` (`supabase/functions/`), chemată din baza de date; `pg_cron` rulează `provocari.tick()` la 5 minute. Cheile de notificări se generează singure în `provocari.secrets`, nu sunt în repo sau în Vercel. Pozele: bucket `provocari-poze`, copiate din Google/Facebook la prima intrare. Provocările pentru toată comunitatea se aprobă din Descoperă, cu contul de admin.
- 2027-01-01: /provocari pe desktop (de la 960 px): meniu în stânga, pe toată lățimea; două coloane de la 1240 px, trei pe pagina provocării de la 1760 px. Mobilul a rămas la fel (regulile de desktop sunt la finalul `provocari.css`, ordinea pe mobil se păstrează cu `.pv-col{display:contents}`). La Provocare nouă, numărul de zile se scrie manual (3–100), plus/minus câte o zi.
- 2027-01-01: /provocari are 20 de idei pe 6 subiecte (Mâncare, Mișcare, Pentru mine, Fără ecrane, Casă, Bani; lista aleasă de Adelina, fără idei cu copiii), în `IDEAS` din `src/lib/provocari.js`. Emoji-ul nu se salvează în bază: `emojiOf` îl alege după numele provocării (regulile `WORDS`); dacă numele conține deja un emoji, rămâne acela.
- 2027-01-01: la încurajări și felicitări se poate scrie și un mesaj propriu (cel mult 120 de caractere): coloana `provocari.cheers.text` și parametrul `p_text` din `prov_cheer`. Un singur mesaj pe zi de la o persoană la alta, gata făcut sau scris.
- 2027-01-01: clopoțelul de pe Azi deschide „Notificări” (mesajele din ultimele 30 de zile, `inbox` din `prov_state`; văzute = `profiles.seen`, prin `prov_seen`). Apăsarea pe o încurajare primită pe telefon deschide zona asta (`/provocari?notificari=1`). „Active în comunitate” apare la Descoperă (publice și aprobate, și cele în care ești) și, pe scurt, la Azi.
- 2027-01-01, decizia Adelinei: toate provocările sunt deschise tuturor, fără aprobare și fără varianta „doar prin link” (`prov_create` pune mereu public + approved). Lista se vede și fără cont, pe prima pagină (`prov_public`, fără oameni). O provocare se scoate din listă cu `status = 'rejected'`.
- 2027-01-01, cerut de Adelina: la provocările din listă se vede cine s-a înscris (nume și poză, `people` din `prov_state.discover`), doar pentru cine are cont. Bifele rămân doar pentru participante.
- 2027-01-02: la Provocare nouă, dacă există deja una activă cu același nume, aplicația propune întâi înscrierea la ea (`sameName`); se poate porni totuși una nouă.
