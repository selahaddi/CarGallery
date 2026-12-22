/**
 * Datenschutzerklärung (DE/EN/FR/TR).
 * Metinler sitenin GERÇEKTE yaptığı veri işlemeyi anlatır. Altyapı değişirse
 * (ör. analiz aracı, farklı e-posta sağlayıcısı) bu dosya da güncellenmelidir.
 *
 * "controller" bölümü sayfada COMPANY bilgilerinden ayrıca oluşturulur.
 */

const de = (c) => [
  {
    id: 'overview',
    h: '1. Datenschutz auf einen Blick',
    p: [
      'Wir verarbeiten personenbezogene Daten nur, soweit dies für den Betrieb dieser Website und die Bearbeitung Ihrer Angebotsanfrage erforderlich ist.',
      'Diese Website setzt keine Cookies, keine Analyse- oder Tracking-Werkzeuge und keine Werbedienste ein. Schriftarten und Symbole werden von unserem eigenen Server geladen.',
    ],
  },
  { id: 'controller', h: '2. Verantwortliche Stelle' },
  {
    id: 'hosting',
    h: '3. Hosting und Server-Logfiles',
    p: [
      'Diese Website wird bei der Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA, gehostet. Beim Aufruf der Website verarbeitet der Hoster technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit des Zugriffs, aufgerufene Seite, Referrer-URL sowie Browser- und Betriebssysteminformationen.',
      'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; unser berechtigtes Interesse liegt in einer sicheren und stabilen Bereitstellung der Website. Mit dem Hoster besteht ein Vertrag zur Auftragsverarbeitung. Eine Übermittlung in die USA erfolgt auf Grundlage des EU-US Data Privacy Framework bzw. der EU-Standardvertragsklauseln.',
    ],
  },
  {
    id: 'offer',
    h: '4. Angebotsanfrage und PDF-Angebot',
    p: [
      'Wenn Sie ein persönliches Finanzierungsangebot anfordern, verarbeiten wir Ihren Namen, Ihre E-Mail-Adresse, Ihre Telefonnummer, das gewählte Fahrzeug, die gewählten Finanzierungsparameter (Anzahlung, Laufzeit, Monatsrate), die gewählte Sprache sowie den Zeitpunkt Ihrer Einwilligung.',
      'Zweck ist die Erstellung des PDF-Angebots, dessen Zusendung an Ihre E-Mail-Adresse und die Kontaktaufnahme durch unsere Beratung zu Ihrer Anfrage. Rechtsgrundlagen sind Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen auf Ihre Anfrage) und Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO.',
      'Ihre Anfrage wird in unserer Angebotsdatenbank beim Dienst Supabase (Supabase Inc.) als Auftragsverarbeiter gespeichert. Die Datenbank wird in einem Rechenzentrum in der EU (Irland) betrieben. Soweit dabei Daten in Drittländer übermittelt werden, erfolgt dies auf Grundlage der EU-Standardvertragsklauseln.',
      'Für den E-Mail-Versand des Angebots nutzen wir den Dienst Google Workspace der Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Dabei kann eine Übermittlung an Google LLC in den USA nicht ausgeschlossen werden; sie erfolgt auf Grundlage des EU-US Data Privacy Framework.',
      `Kommt kein Vertrag zustande, löschen wir Ihre Angaben spätestens ${c.offerRetentionMonths} Monate nach der letzten Kontaktaufnahme. Kommt ein Vertrag zustande, gelten die gesetzlichen Aufbewahrungsfristen (§ 257 HGB, § 147 AO: bis zu 10 Jahre).`,
      'Die Angabe Ihrer Daten ist freiwillig. Ohne sie können wir Ihnen jedoch kein persönliches Angebot erstellen. Ihre Einwilligung können Sie jederzeit mit Wirkung für die Zukunft per E-Mail an uns widerrufen.',
    ],
  },
  {
    id: 'abuse',
    h: '5. Schutz vor Missbrauch',
    p: [
      'Um das Angebotsformular vor automatisierten Massenanfragen zu schützen, speichern wir Ihre IP-Adresse für höchstens 10 Minuten im Arbeitsspeicher des Servers, um die Anzahl der Anfragen zu begrenzen. Sie wird nicht dauerhaft gespeichert und nicht mit anderen Daten zusammengeführt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO.',
    ],
  },
  {
    id: 'translation',
    h: '6. Automatische Übersetzung',
    p: [
      'Fahrzeugbeschreibungen werden automatisch über den Dienst MyMemory der Translated srl, Via Indonesia 23, 00144 Rom, Italien, übersetzt. Dabei werden ausschließlich die von uns verfassten Fahrzeugtexte übermittelt, keine personenbezogenen Daten von Ihnen.',
    ],
  },
  {
    id: 'storage',
    h: '7. Speicherung im Browser',
    p: [
      'Wir speichern im lokalen Speicher (localStorage) Ihres Browsers lediglich Ihre gewählte Sprache, die Ansicht (Tag/Nacht) und die Toneinstellung, damit diese beim nächsten Besuch erhalten bleiben. Diese Angaben verlassen Ihr Gerät nicht.',
      'Die Speicherung ist für den von Ihnen ausdrücklich gewünschten Dienst unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Sie können sie jederzeit über die Browsereinstellungen löschen.',
    ],
  },
  {
    id: 'rights',
    h: '8. Ihre Rechte',
    p: [
      'Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Eine erteilte Einwilligung können Sie jederzeit widerrufen (Art. 7 Abs. 3).',
      'Sie haben zudem das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren (Art. 77 DSGVO), insbesondere in dem Mitgliedstaat Ihres Aufenthaltsorts oder unseres Sitzes.',
      'Eine automatisierte Entscheidungsfindung einschließlich Profiling findet nicht statt.',
    ],
  },
];

const en = (c) => [
  {
    id: 'overview',
    h: '1. Privacy at a glance',
    p: [
      'We process personal data only to the extent necessary to operate this website and to handle your offer request.',
      'This website uses no cookies, no analytics or tracking tools and no advertising services. Fonts and icons are served from our own server.',
    ],
  },
  { id: 'controller', h: '2. Controller' },
  {
    id: 'hosting',
    h: '3. Hosting and server log files',
    p: [
      'This website is hosted by Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA. When you visit the website, the host processes technically necessary data: IP address, date and time of access, page requested, referrer URL, and browser and operating system information.',
      'The legal basis is Art. 6(1)(f) GDPR; our legitimate interest is the secure and stable provision of the website. A data processing agreement is in place with the host. Transfers to the USA are based on the EU-US Data Privacy Framework or the EU Standard Contractual Clauses.',
    ],
  },
  {
    id: 'offer',
    h: '4. Offer requests and PDF offers',
    p: [
      'When you request a personal financing offer, we process your name, email address, phone number, the selected vehicle, your chosen financing parameters (down payment, term, monthly rate), your selected language and the time of your consent.',
      'The purpose is to create the PDF offer, send it to your email address and allow our advisers to contact you about your request. The legal bases are Art. 6(1)(b) GDPR (pre-contractual steps at your request) and your consent under Art. 6(1)(a) GDPR.',
      'Your request is stored in our offer database operated by Supabase (Supabase Inc.) as our processor. The database is hosted in a data centre in the EU (Ireland). Any transfer to third countries is based on the EU Standard Contractual Clauses.',
      'To email the offer we use Google Workspace, provided by Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland. A transfer to Google LLC in the USA cannot be ruled out; it is based on the EU-US Data Privacy Framework.',
      `If no contract is concluded, we delete your data no later than ${c.offerRetentionMonths} months after our last contact. If a contract is concluded, statutory retention periods apply (up to 10 years under German commercial and tax law).`,
      'Providing your data is voluntary, but we cannot prepare a personal offer without it. You may withdraw your consent at any time, with effect for the future, by emailing us.',
    ],
  },
  {
    id: 'abuse',
    h: '5. Abuse prevention',
    p: [
      'To protect the offer form against automated mass requests, we keep your IP address in the server’s memory for no more than 10 minutes in order to limit the number of requests. It is not stored permanently or combined with other data. The legal basis is Art. 6(1)(f) GDPR.',
    ],
  },
  {
    id: 'translation',
    h: '6. Automatic translation',
    p: [
      'Vehicle descriptions are translated automatically using the MyMemory service of Translated srl, Via Indonesia 23, 00144 Rome, Italy. Only the vehicle texts written by us are transmitted, never personal data about you.',
    ],
  },
  {
    id: 'storage',
    h: '7. Storage in your browser',
    p: [
      'We only store your selected language, display mode (day/night) and sound setting in your browser’s local storage (localStorage) so that they are kept for your next visit. This information never leaves your device.',
      'This storage is strictly necessary for the service you explicitly requested (Section 25(2) no. 2 TDDDG). You can delete it at any time in your browser settings.',
    ],
  },
  {
    id: 'rights',
    h: '8. Your rights',
    p: [
      'You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You may withdraw consent at any time (Art. 7(3)).',
      'You also have the right to lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), in particular in the Member State of your residence or of our registered office.',
      'No automated decision-making, including profiling, takes place.',
    ],
  },
];

const fr = (c) => [
  {
    id: 'overview',
    h: '1. La protection des données en bref',
    p: [
      'Nous ne traitons des données personnelles que dans la mesure nécessaire au fonctionnement de ce site et au traitement de votre demande d’offre.',
      'Ce site n’utilise ni cookies, ni outils d’analyse ou de suivi, ni services publicitaires. Les polices et les icônes sont chargées depuis notre propre serveur.',
    ],
  },
  { id: 'controller', h: '2. Responsable du traitement' },
  {
    id: 'hosting',
    h: '3. Hébergement et fichiers journaux du serveur',
    p: [
      'Ce site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. Lors de votre visite, l’hébergeur traite des données techniquement nécessaires : adresse IP, date et heure de l’accès, page consultée, URL de référence ainsi que des informations sur le navigateur et le système d’exploitation.',
      'La base juridique est l’art. 6, par. 1, point f) du RGPD ; notre intérêt légitime réside dans la mise à disposition sûre et stable du site. Un contrat de sous-traitance a été conclu avec l’hébergeur. Les transferts vers les États-Unis reposent sur le cadre de protection des données UE-États-Unis ou sur les clauses contractuelles types de l’UE.',
    ],
  },
  {
    id: 'offer',
    h: '4. Demande d’offre et offre PDF',
    p: [
      'Lorsque vous demandez une offre de financement personnalisée, nous traitons votre nom, votre adresse e-mail, votre numéro de téléphone, le véhicule choisi, les paramètres de financement choisis (apport, durée, mensualité), la langue sélectionnée ainsi que la date de votre consentement.',
      'La finalité est l’établissement de l’offre PDF, son envoi à votre adresse e-mail et la prise de contact par nos conseillers au sujet de votre demande. Les bases juridiques sont l’art. 6, par. 1, point b) du RGPD (mesures précontractuelles prises à votre demande) et votre consentement au titre de l’art. 6, par. 1, point a) du RGPD.',
      'Votre demande est enregistrée dans notre base de données d’offres hébergée par Supabase (Supabase Inc.), en qualité de sous-traitant. La base de données est hébergée dans un centre de données situé dans l’UE (Irlande). Tout transfert vers des pays tiers repose sur les clauses contractuelles types de l’UE.',
      'Pour l’envoi de l’offre par e-mail, nous utilisons Google Workspace, fourni par Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande. Un transfert vers Google LLC aux États-Unis ne peut être exclu ; il repose sur le cadre de protection des données UE-États-Unis.',
      `Si aucun contrat n’est conclu, nous supprimons vos données au plus tard ${c.offerRetentionMonths} mois après le dernier contact. Si un contrat est conclu, les délais légaux de conservation s’appliquent (jusqu’à 10 ans selon le droit commercial et fiscal allemand).`,
      'La communication de vos données est facultative, mais sans elles nous ne pouvons pas établir d’offre personnalisée. Vous pouvez retirer votre consentement à tout moment, pour l’avenir, en nous écrivant par e-mail.',
    ],
  },
  {
    id: 'abuse',
    h: '5. Prévention des abus',
    p: [
      'Afin de protéger le formulaire contre les demandes automatisées en masse, nous conservons votre adresse IP au maximum 10 minutes dans la mémoire du serveur pour limiter le nombre de demandes. Elle n’est ni enregistrée durablement ni recoupée avec d’autres données. La base juridique est l’art. 6, par. 1, point f) du RGPD.',
    ],
  },
  {
    id: 'translation',
    h: '6. Traduction automatique',
    p: [
      'Les descriptions des véhicules sont traduites automatiquement via le service MyMemory de Translated srl, Via Indonesia 23, 00144 Rome, Italie. Seuls les textes rédigés par nous sont transmis, jamais vos données personnelles.',
    ],
  },
  {
    id: 'storage',
    h: '7. Stockage dans votre navigateur',
    p: [
      'Nous enregistrons uniquement la langue choisie, le mode d’affichage (jour/nuit) et le réglage du son dans le stockage local (localStorage) de votre navigateur, afin de les conserver pour votre prochaine visite. Ces informations ne quittent pas votre appareil.',
      'Ce stockage est strictement nécessaire au service que vous avez expressément demandé (§ 25, al. 2, n° 2 TDDDG). Vous pouvez le supprimer à tout moment dans les paramètres de votre navigateur.',
    ],
  },
  {
    id: 'rights',
    h: '8. Vos droits',
    p: [
      'Vous disposez d’un droit d’accès (art. 15 RGPD), de rectification (art. 16), d’effacement (art. 17), de limitation du traitement (art. 18), de portabilité (art. 20) et d’opposition aux traitements fondés sur l’intérêt légitime (art. 21). Vous pouvez retirer votre consentement à tout moment (art. 7, par. 3).',
      'Vous avez également le droit d’introduire une réclamation auprès d’une autorité de contrôle (art. 77 RGPD), notamment dans l’État membre de votre résidence ou de notre siège.',
      'Aucune prise de décision automatisée, y compris le profilage, n’a lieu.',
    ],
  },
];

const tr = (c) => [
  {
    id: 'overview',
    h: '1. Kısaca veri koruma',
    p: [
      'Kişisel verileri yalnızca bu web sitesinin işletilmesi ve teklif talebinizin işlenmesi için gerekli olduğu ölçüde işleriz.',
      'Bu site çerez (cookie), analiz veya takip araçları ve reklam hizmetleri kullanmaz. Yazı tipleri ve simgeler kendi sunucumuzdan yüklenir.',
    ],
  },
  { id: 'controller', h: '2. Veri sorumlusu' },
  {
    id: 'hosting',
    h: '3. Barındırma ve sunucu kayıtları',
    p: [
      'Bu site Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, ABD tarafından barındırılmaktadır. Siteyi ziyaret ettiğinizde barındırıcı teknik olarak gerekli verileri işler: IP adresi, erişim tarihi ve saati, görüntülenen sayfa, yönlendiren URL, tarayıcı ve işletim sistemi bilgileri.',
      'Hukuki dayanak GDPR m. 6/1-f’dir; meşru menfaatimiz sitenin güvenli ve kesintisiz sunulmasıdır. Barındırıcı ile veri işleme sözleşmesi mevcuttur. ABD’ye aktarım, AB-ABD Veri Gizliliği Çerçevesi veya AB Standart Sözleşme Maddelerine dayanır.',
    ],
  },
  {
    id: 'offer',
    h: '4. Teklif talebi ve PDF teklif',
    p: [
      'Kişisel finansman teklifi istediğinizde adınızı, e-posta adresinizi, telefon numaranızı, seçtiğiniz aracı, seçtiğiniz finansman parametrelerini (peşinat, vade, aylık taksit), seçtiğiniz dili ve onay verdiğiniz zamanı işleriz.',
      'Amaç; PDF teklifin hazırlanması, e-posta adresinize gönderilmesi ve danışmanlarımızın talebinizle ilgili sizinle iletişime geçmesidir. Hukuki dayanaklar GDPR m. 6/1-b (talebiniz üzerine sözleşme öncesi işlemler) ve GDPR m. 6/1-a uyarınca verdiğiniz açık rızadır.',
      'Talebiniz, veri işleyen sıfatıyla Supabase (Supabase Inc.) tarafından işletilen teklif veritabanımızda saklanır. Veritabanı AB’deki (İrlanda) bir veri merkezinde çalışır. Üçüncü ülkelere yapılan aktarımlar AB Standart Sözleşme Maddelerine dayanır.',
      'Teklifin e-postayla gönderimi için Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, İrlanda tarafından sunulan Google Workspace hizmetini kullanırız. ABD’deki Google LLC’ye aktarım ihtimali bulunmaktadır; bu aktarım AB-ABD Veri Gizliliği Çerçevesine dayanır.',
      `Sözleşme kurulmazsa verilerinizi son iletişimden en geç ${c.offerRetentionMonths} ay sonra sileriz. Sözleşme kurulursa yasal saklama süreleri geçerlidir (Alman ticaret ve vergi hukukuna göre 10 yıla kadar).`,
      'Verilerinizi paylaşmanız isteğe bağlıdır; ancak bunlar olmadan kişisel teklif hazırlayamayız. Onayınızı dilediğiniz zaman, ileriye dönük olarak, bize e-posta göndererek geri alabilirsiniz.',
    ],
  },
  {
    id: 'abuse',
    h: '5. Kötüye kullanımın önlenmesi',
    p: [
      'Teklif formunu otomatik toplu taleplere karşı korumak için IP adresinizi istek sayısını sınırlamak amacıyla en fazla 10 dakika boyunca sunucu belleğinde tutarız. Kalıcı olarak kaydedilmez ve başka verilerle birleştirilmez. Hukuki dayanak GDPR m. 6/1-f’dir.',
    ],
  },
  {
    id: 'translation',
    h: '6. Otomatik çeviri',
    p: [
      'Araç açıklamaları Translated srl, Via Indonesia 23, 00144 Roma, İtalya’ya ait MyMemory hizmetiyle otomatik olarak çevrilir. Yalnızca bizim yazdığımız araç metinleri iletilir; size ait hiçbir kişisel veri gönderilmez.',
    ],
  },
  {
    id: 'storage',
    h: '7. Tarayıcıda saklama',
    p: [
      'Tarayıcınızın yerel depolamasında (localStorage) yalnızca seçtiğiniz dili, görünümü (gündüz/gece) ve ses ayarını, bir sonraki ziyaretinizde korunması için saklarız. Bu bilgiler cihazınızdan çıkmaz.',
      'Bu saklama, açıkça talep ettiğiniz hizmet için zorunludur (TDDDG § 25/2 no. 2). Tarayıcı ayarlarınızdan dilediğiniz zaman silebilirsiniz.',
    ],
  },
  {
    id: 'rights',
    h: '8. Haklarınız',
    p: [
      'Bilgi edinme (GDPR m. 15), düzeltme (m. 16), silme (m. 17), işlemenin kısıtlanması (m. 18), veri taşınabilirliği (m. 20) ve meşru menfaate dayalı işlemelere itiraz (m. 21) haklarına sahipsiniz. Verdiğiniz onayı dilediğiniz zaman geri alabilirsiniz (m. 7/3).',
      'Ayrıca bir veri koruma denetim makamına, özellikle ikamet ettiğiniz veya şirket merkezimizin bulunduğu üye devlette, şikâyette bulunma hakkınız vardır (GDPR m. 77).',
      'Profil oluşturma dahil hiçbir otomatik karar alma süreci uygulanmaz.',
    ],
  },
];

const BUILDERS = { de, en, fr, tr };

export function getPrivacySections(lang, company) {
  return (BUILDERS[lang] || de)(company);
}
