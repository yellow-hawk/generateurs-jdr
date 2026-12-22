// Listes d'entraînement des chaînes de Markov, une par culture.
// Écrites pour ce projet : prénoms anciens courants ou mots inventés, aucun nom de roman, de jeu ou de film.

export const CULTURES = ["marche", "nain", "elfe", "halfelin", "gnome", "orc"] as const;
export type Culture = (typeof CULTURES)[number];
export type SorteNom = "f" | "m" | "famille" | "lieu";

const mots = (t: string): string[] => t.trim().split(/\s+/);

export const LISTES: Record<Culture, Record<SorteNom, string[]>> = {
  // Humains de la Marche : vieux français de l'Ouest, terre et bois (Odile Varenne, Bastien Lorge).
  marche: {
    f: mots(`Odile Aveline Perrine Hersende Mahaut Jacotte Berthe Colette Isaure Maline Tiphaine Guillemette Rosine Blanche
      Ermeline Séverine Adeline Bertille Clarisse Oriane Ameline Marceline Josselyne Lucette Hermine Sibylle Armelle Gersende
      Noémie Edmée Solène Martine Perrette Léonie Mariette Aubine Delphine Justine Catheline Raymonde Bastienne Florine Nicolette
      Yvette Ysaline Denise Roseline Thomasse Gervaise Honorine`),
    m: mots(`Bastien Fréwin Gaspard Perrin Thibault Aubin Colin Gervais Martin Lubin Renaud Guillaume Josselin Hubert Bertrand
      Mathurin Séverin Landry Firmin Gautier Clément Étienne Denis Raoul Anselme Urbain Fulbert Germain Marcelin Honorin Quentin
      Romain Bertin Lambert Robin Norbert Maurin Aubert Gontran Édouard Laurent Florent Garin Lucien Arnaud Barnabé Régnier
      Foulques Vivien Marin`),
    famille: mots(`Varenne Lorge Galet Brandier Chastel Fougère Marelle Tourbier Landais Corbin Ravier Sauvin Bruyère Gerbaud
      Chardenne Mercadier Hautbois Pertuis Vergnaud Lormeau Bressard Cendrier Rouvière Perrault Garenne Morvent Tessier Aubrac
      Barrault Charpin Froment Genestier Jarrige Lavergne Marchais Noiret Ormeau Pellerin Ramier Sablon Taillefer Vasseur Bourdelle
      Cordier Doucin Fauvel Gaudin Lardier Moreuil Verdier`),
    lieu: mots(`Varençay Brumelles Coudray Sauvigny Ronceray Fougeray Charbonnay Landemont Vieilleroche Morteraie Aubraie Chesnaie
      Brandelles Cendray Tourbières Rouvray Marçay Bressuire Peyrolles Saulnaye Hautemare Grisemare Combrelles Lormont Verneray
      Chardonnay Brulais Essarteaux Bourneuil Orvault Pierrelaye Ravigny Courgeon Merleraie Boismorand Garencières Malicorne
      Noirmare Pontigny Tremblay`),
  },
  // Nains : syllabes fermées, consonnes doubles, finales sourdes.
  nain: {
    f: mots(`Bruna Dagrild Helka Torvild Grunda Marga Iselda Krista Bodild Runhild Gerda Tilda Skadra Vigdra Orla Dorrit Haldra
      Brenna Kettild Magnild Sigrud Unna Astrud Ragna Fridda Hulda Jorund Kelda Norrild Yrsild Borgild Thorda Embla Grisel Hedda
      Ingrud Asgerd Stennild Vebra Alfrud`),
    m: mots(`Bordan Durgrim Halgrim Torvald Grundar Kettil Brokkar Skarn Ragnir Hordan Vigrad Gudmar Dagmar Thurgar Sterkar Orvald
      Baldrek Hrolgar Kolgrim Marrok Eskild Farrgeld Gormund Haldur Ivgar Jorgrim Kragnar Lodvar Morgrim Nordar Osvald Rurgar
      Steinar Torgeld Ulmgar Varrik Agnar Brandur Dolgrim Grettir`),
    famille: mots(`Barkenstel Dormengrad Garrunhal Hammerdrak Kolbrand Steinvard Gruvenhald Brakkenmor Dunkelstig Eiserund Falkengrim
      Granithald Holmendur Karngard Morrundal Orbrekka Ruskendal Skarvend Tunderholm Vargstein Askendrum Bergundor Drammenhal
      Fjordrak Grimmendal Hordegard Kettelmund Marmorund Stallbrek Torrendak Ulmengard Vintergrund Brunnendal Kragenholt Lodenstig
      Norrenhald`),
    lieu: mots(`Barundal Karngrund Dormenhal Grimvard Holdrak Steinmor Kragenthal Brekkedun Morgrund Orvendal Skarngard Torrunhal
      Varngrim Duskendal Fallengrund Gruntheim Hallendrak Kettendun Marrendal Norgrund Runddal Stollengard Tundergrim Ulvendak
      Askengrund Borrenhal Drakkendun Eisenmor Garrendal Hordengrim`),
  },
  // Elfes : voyelles longues, liquides, peu de consonnes dures.
  elfe: {
    f: mots(`Aelith Silvane Ylanor Maelis Neriel Thalia Isirel Lorean Vaelis Elowane Naeris Syrelle Auriane Celiane Faelith
      Ilveris Liraelle Myriane Oriel Rhianel Saelis Tirielle Alearis Elianor Halisse Iliane Laureis Mirelle Nivael Ondine
      Seliane Tialys Uriel Velisane Ysaelle Aeriane Caelis Evanel Linaelle Soriane`),
    m: mots(`Aelian Saeron Thalior Ilvane Lorian Vaeril Eldorin Faelor Maeris Nerion Silvaron Theliar Aurelis Caladren Evaran
      Galaris Ithanel Laerion Mirendal Orelian Rhovan Sylarion Taeril Valeris Ysmael Aranis Coriel Elarion Haleris Isendor
      Lysandre Meloran Naelis Orion Selorin Thariel Uvarel Verion Alarien Dorelis`),
    famille: mots(`Aubelune Sylvarion Claireau Valombre Lisiere Ondelune Feuillarde Naelisar Orelune Saulaire Tiarelle Verelane
      Ailuvane Brisaelle Celondre Elorienne Faeluvane Galivelle Hauterive Islorane Laurelande Mirelonde Nivelune Ormelyre Rosaliane
      Selvaran Thaliandre Ulmaris Vaeluvane Yselande Alorane Clairelune Esteliane Florelande Loriande Sauvelune`),
    lieu: mots(`Aelunaire Silvarene Thalorane Valisere Lorelande Ylvanor Maelorne Orilande Nerelune Isilvane Elorande Faelirane
      Caelonde Aurelonde Vaelorne Selirande Mirelune Ilorane Taelivane Rhialonde Saelorne Oneiriane Lysarene Clairivane Aluvande
      Eserilune Galivane Naerolande Thelirane Ulvarene`),
  },
  // Halfelins : noms ronds, jardin et cuisine.
  halfelin: {
    f: mots(`Bichette Pomeline Nanette Tilly Rosalie Mirabelle Clochette Poppy Babette Finette Lilibelle Marjolaine Noisette
      Pervenche Rillette Sariette Toinette Violine Amandine Biscotte Cassis Doudette Églantine Fanchon Ginette Hélie Jonquille
      Lunette Manon Nichette Opaline Paquette Quenette Risette Suzon Tansy Vanille Zélie Annette Belline`),
    m: mots(`Tobin Pippolin Bodin Rollo Milot Perlin Babin Colas Dodin Fanfan Gobin Hobin Jolin Lolin Mirlin Nobin Olin Pollo
      Robinet Sablin Tibolin Ulin Vadin Bertolin Cadet Doublin Filou Grelot Hanselin Jacquot Lancelin Marlot Nicolin Oscarin
      Patelin Raffolin Toinot Valentin Wilkin Zacharin`),
    famille: mots(`Bonnefournée Tartelin Pommeraye Courtepaille Doucepanse Fèveroles Grandpain Jolivet Lentillon Miellerie Navetier
      Potiron Rondeau Sarrazin Tourtelle Verjusset Boutonnet Châtaignon Dorelot Fournier Groseillier Haricotin Jardinet Laitière
      Moutardier Noyelle Oseraie Panetier Quatrepommes Ravigote Safranier Terrinel Vinaigret Beurrelot Crémaillon Ruchelet`),
    lieu: mots(`Pommeray Tartelande Bonnecombe Courtilleul Douceval Fèverolles Jolimont Mielval Navetière Oseraille Potager Rondeval
      Tourtelande Vergeraie Boutonnière Châtaigneraie Fournille Groseillay Jardinelle Lentillère Moutardière Noyeraie Panetière
      Ruchelande Terrineuse Clochemeau Cressonnière Beurreval Crémeraie Poireley`),
  },
  // Gnomes : noms longs, rebondis, plein de i et de k.
  gnome: {
    f: mots(`Bimpnotte Filkabelle Nixa Tinka Zubette Dombelle Elkanie Fizzra Glimka Hipsie Jinkette Kiprilla Lumikette Minka
      Nimbrelle Orlika Pikrelle Quilka Rinsa Sprikette Tiblinka Ulikra Vikanelle Wimpra Zilka Brixelle Carlinka Delkie Finkra
      Grizette Izibelle Klikra Miskelle Noskette Piklie Riknelle Siskie Trixelle Valkinette Zimbra`),
    m: mots(`Bokkin Fibblin Gimplo Zubin Dabbick Erkin Fonkel Glimmick Hinkel Jebrick Kiprin Lumpkin Miklo Nubble Orbin Pimlick
      Quibbin Rimblo Skibrin Tockel Ulkin Vimblo Wizzin Zimbrick Alkin Brocklin Cobbrin Dinkel Fizzbin Gribbel Itchkin Klonkel
      Mizzrick Nobblin Pokkin Rikkel Spinkel Tibbrin Wockel Zilkin`),
    famille: mots(`Tournevrille Cliquetis Bobinard Pignolet Ressorel Engrenou Mécanis Vibrequin Boulonnier Sifflemine Lanternik
      Quartzille Bidulin Crépinel Dévidoir Étincelin Fusillon Grelottin Horlogin Juxtapin Loquetier Manivel Niveleur Oscillard
      Poulinel Quincaille Rivetin Soufflard Tringlet Virebrique Zigotin Aiguillon Balancin Carillard Doublecrik Fioletin`),
    lieu: mots(`Tintemine Cliquebourg Sifflecombe Bobinelle Engrenaille Pignonval Ressortine Quartzelle Lanternie Vibremont
      Boulonnière Crépitelle Étincelay Fusilleraie Grelotterie Horlogerie Loquetière Manivelle Oscillay Poulinière Quincaillon
      Rivetaille Soufflerie Tringlay Virevolte Zigzagay Aiguillay Balancelle Carillonne Minuscaille`),
  },
  // Demi-orcs : syllabes courtes et rauques ; la famille est le nom du clan.
  orc: {
    f: mots(`Baggrasha Urzhaka Shagdura Grotmara Murzhana Yargrisha Karzaga Ragdula Zugrana Hulgrasha Nurgasha Dorzaka Vashkura
      Brugdana Ghorzala Lagrusha Mogdara Rukkana Shargula Tugrisha Uldraga Vorgana Zarghula Ashkura Bolgrasha Druzhana Garzhura
      Ishkara Krodasha Margusha Nashkara Ougrana Prakkasha Skargana Targhisha Urshaga Volgrisha Yazgura Zhurgana Ovrakka`),
    m: mots(`Drugash Kargoth Murgol Thragar Borzug Gorbash Hurzog Kruzgal Ragash Shurkul Urgath Vargul Zograk Brukhar Dorgush
      Ghazrok Horgash Kurbag Lurzok Mograk Nargul Orbagul Rugdush Skorgul Turgash Ulgrok Vorzagar Yurgash Zurbag Argushal
      Bargrok Durzolar Grashuk Jorgath Kazrugal Morgashar Norzuk Ruzgol Trogash Uzgarok`),
    famille: mots(`Gorzakar Brashnagul Drakkomar Urgmashar Karzagoth Mordrashul Thraggomar Vorgashun Zurmakar Ashgorund Borgrashak
      Durzhamar Garnakul Harrgoshak Jurmagor Krashnomar Lurgashan Murzhakar Norgrashul Orzhamak Ragnomush Shargomar Turzhakan
      Ulmgorash Vashnagor Yarzakul Zograshun Bruzhmagar Drorgashan Ghormakul`),
    lieu: mots(`Gorzhak Brashnar Urgmoth Karzhul Morgash Thragmar Vorgund Zurmok Ashgor Borgrash Durzham Garnakh Harrgosh Jurmag
      Krashnom Lurgash Murzhak Norgrash Orzham Ragnosh Shargom Turzhak Ulmgor Vashnag Yarzak Zogrash Bruzhmag Drorgash Ghormak
      Skarzhol`),
  },
};
