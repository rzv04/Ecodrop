# Pregătirea lansării EcoDrop

## Publicare

- Confirmă domeniul HTTPS, proprietarul și datele de contact. După `npm run build`, generează sitemap-ul și referința din robots cu `node scripts/sitemap.mjs https://DOMENIUL-PUBLIC`. Înlocuiește domeniul cu originea confirmată. Adaugă canonical și Open Graph URL pe domeniul final și verifică rutele în Search Console.
- Configurația Firebase Hosting este locală. Pe domeniul de staging verifică HTTPS, anteturile, codurile de răspuns, redirecturile și fluxul Google Sign-In. Revizuiește CSP în modul report-only cu originile observate pentru Firebase, Google și ArcGIS, inclusiv workers și resursele hărții. După testare activează CSP pe server. EcoDrop nu expune un API propriu. CORS pentru cererile către furnizori este controlat de aceștia. Configurează separat domeniile Firebase Auth și refererul cheii ArcGIS.
- Verifică regulile Firestore în emulator înainte de publicare. Regulile actuale permit unui utilizator autentificat să modifice câmpul de puncte al altui cont și permit actualizări de raportări fără validarea tuturor tranzițiilor. Proiectează acordarea punctelor și agregarea confirmărilor cu validare în backend. Documentele publice de raportare conțin identificatori tehnici. Verifică minimizarea și migrarea datelor vechi înainte de lansare.

## Date și acorduri

- Completează pagina de confidențialitate cu operatorul, contactul, temeiurile, duratele de păstrare, destinatarii, transferurile, drepturile persoanelor și autoritatea competentă. Confirmă separat contactul juridic din termeni și canalul de feedback de accesibilitate. Textele publice din repo sunt proiecte.
- Inventarul din cod include Firebase Authentication, Cloud Firestore și Esri ArcGIS pentru hartă și rutare. Identifică furnizorul de hosting real și orice serviciu de e-mail sau analiză folosit efectiv. Păstrează dovada acordului de prelucrare aplicabil, entitatea contractuală, lista subprocesatorilor, scopul, retenția și condițiile de ștergere. Articolul 28 cere un acord obligatoriu, inclusiv în format electronic. Forma de acceptare depinde de contract și de serviciu.
- Verifică regiunea instanței Firestore în consola Firebase. Regiunea unei alte baze de date din configurație nu stabilește regiunea Firestore. Documentația Firebase indică centre de date din SUA pentru Firebase Authentication. Pentru Esri, cere confirmarea aplicabilă serviciilor de hartă și rutare, inclusiv jurnalele operaționale. Pentru transferuri către SUA, verifică entitatea juridică, certificarea DPF activă și acoperirea serviciului sau alt mecanism aplicabil, precum SCC cu evaluarea transferului.
- Codul nu inițializează analytics sau publicitate. Verifică în staging cookie-urile și stocarea locală înainte și după login, harta de bază și rutare. Analizează și marcajul local pentru geolocalizare și preferința de temă. Aplică excepția de necesitate strictă numai unde se justifică. Cere consimțământ înaintea stocării opționale. Permisiunea browserului pentru locație este separată de consimțământul pentru cookie-uri.

## Accesibilitate și AI

- Verifică domeniul de aplicare European Accessibility Act pentru serviciul care va fi lansat în România. Completează evaluarea WCAG 2.2 AA cu tastatură, cititor de ecran, zoom la 200%, contrast, mobil și un flux echivalent pentru interacțiunile care depind de hartă. Actualizează declarația după testare. Un scor Lighthouse nu certifică conformitatea.
- Funcțiile din repo folosesc calcul determinist al distanței și servicii de rutare. Nu este identificată o funcție AI accesibilă vizitatorilor. Reevaluează potrivit definiției din articolul 3 dacă se introduce o funcție AI.

## Referințe

- [GDPR, articolele 13, 28 și 44–49](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- [Firebase Privacy and Security](https://firebase.google.com/support/privacy) · [Condiții Firebase](https://firebase.google.com/terms) · [Locațiile resurselor Firebase](https://firebase.google.com/docs/projects/locations)
- [ArcGIS EU Privacy](https://trust.arcgis.com/en/privacy/eu-privacy.htm) · [Registrul DPF](https://www.dataprivacyframework.gov/list)
- [Certificarea Google LLC în registrul DPF](https://www.dataprivacyframework.gov/participant/5780-1) · [Esri și DPF](https://trust.arcgis.com/en/compliance/dpf.htm)
- [EDPB despre cookie-uri](https://www.edpb.europa.eu/contact/frequently-asked-questions_en) · [European Accessibility Act](https://eur-lex.europa.eu/eli/dir/2019/882/oj) · [AI Act, articolul 3](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-3)
- [Firebase Hosting](https://firebase.google.com/docs/hosting/full-config) · [CSP în modul report-only](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)
