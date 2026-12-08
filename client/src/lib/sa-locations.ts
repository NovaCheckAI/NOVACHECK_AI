export interface LocationData {
  [province: string]: {
    [municipality: string]: string[];
  };
}

export const SA_LOCATIONS: LocationData = {
  "Eastern Cape": {
    "Buffalo City (East London)": ["East London", "Bhisho", "King William's Town", "Mdantsane", "Beacon Bay", "Gonubie", "Nahoon", "Quigney", "Vincent", "Southernwood"],
    "Nelson Mandela Bay (Port Elizabeth)": ["Port Elizabeth", "Uitenhage", "Despatch", "Motherwell", "New Brighton", "KwaDwesi", "Gelvandale", "Algoa Park", "Walmer", "Summerstrand"],
    "O.R. Tambo (Mthatha)": ["Mthatha", "Mqanduli", "Ngqeleni", "Port St Johns", "Libode", "Bizana", "Lusikisiki"],
    "Amathole (Komani)": ["Komani (Queenstown)", "Alice", "King William's Town", "Stutterheim", "Cathcart"],
    "Chris Hani (Queenstown)": ["Queenstown", "Cofimvaba", "Cala", "Komani", "Lady Frere"],
    "Joe Gqabi (Aliwal North)": ["Aliwal North", "Burgersdorp", "Barkly East", "Sterkspruit"],
    "Alfred Nzo (Kokstad)": ["Kokstad", "Mount Frere", "Matatiele", "Mount Ayliff"],
    "Sarah Baartman (Kariega)": ["Kariega", "Grahamstown (Makhanda)", "Port Alfred", "Graaff-Reinet", "Cradock", "Somerset East", "Kirkwood"]
  },
  "Free State": {
    "Mangaung (Bloemfontein)": ["Bloemfontein", "Botshabelo", "Thaba Nchu", "Bainsvlei", "Langenhoven Park", "Brandwag", "Universitas", "Westdene"],
    "Fezile Dabi (Parys)": ["Parys", "Sasolburg", "Villiers", "Heilbron", "Edenville"],
    "Lejweleputswa (Welkom)": ["Welkom", "Virginia", "Odendaalsrus", "Hennenman", "Ventersburg"],
    "Thabo Mofutsanyana (Phuthaditjhaba)": ["Phuthaditjhaba", "Bethlehem", "Harrismith", "Senekal", "Reitz"],
    "Xhariep (Trompsburg)": ["Trompsburg", "Springfontein", "Jagersfontein", "Fauresmith", "Philippolis"]
  },
  "Gauteng": {
    "City of Johannesburg": ["Johannesburg CBD", "Sandton", "Randburg", "Roodepoort", "Soweto", "Alexandra", "Midrand", "Fourways", "Bryanston", "Parktown", "Melville", "Rosebank", "Norwood", "Greenside", "Kempton Park"],
    "City of Tshwane (Pretoria)": ["Pretoria CBD", "Centurion", "Soshanguve", "Mamelodi", "Hatfield", "Arcadia", "Menlyn", "Garsfontein", "Silverton", "Atteridgeville", "Waterkloof"],
    "Ekurhuleni": ["Germiston", "Benoni", "Boksburg", "Brakpan", "Springs", "Kempton Park", "Edenvale", "Alberton", "Thokoza", "Daveyton"],
    "Sedibeng (Vereeniging)": ["Vereeniging", "Vanderbijlpark", "Evaton", "Meyerton", "Heidelberg"],
    "West Rand (Krugersdorp)": ["Krugersdorp", "Randfontein", "Westonaria", "Carletonville", "Magaliesburg"]
  },
  "KwaZulu-Natal": {
    "eThekwini (Durban)": ["Durban CBD", "Umlazi", "Chatsworth", "Phoenix", "KwaMashu", "Inanda", "Pinetown", "Berea", "Glenwood", "Musgrave", "Morningside", "Westville", "Amanzimtoti", "Tongaat", "Verulam"],
    "uMgungundlovu (Pietermaritzburg)": ["Pietermaritzburg", "Howick", "Richmond", "Cato Ridge", "Imbali", "Edendale"],
    "King Cetshwayo (Empangeni)": ["Empangeni", "Richards Bay", "Eshowe", "Nkandla", "Mtubatuba"],
    "uThukela (Ladysmith)": ["Ladysmith", "Estcourt", "Bergville", "Colenso", "Weenen"],
    "Ilembe (KwaDukuza)": ["KwaDukuza (Stanger)", "Ballito", "Mandeni", "Maphumulo"],
    "Ugu (Port Shepstone)": ["Port Shepstone", "Scottburgh", "Margate", "Hibberdene", "Harding"],
    "uMzinyathi (Dundee)": ["Dundee", "Nquthu", "Msinga", "Pongola"],
    "Harry Gwala (Ixopo)": ["Ixopo", "Kokstad", "Umzimkhulu", "Creighton"],
    "Zululand (Ulundi)": ["Ulundi", "Vryheid", "Nongoma", "Paulpietersburg"],
    "Amajuba (Newcastle)": ["Newcastle", "Utrecht", "Dannhauser"]
  },
  "Limpopo": {
    "Polokwane (Capricorn)": ["Polokwane", "Mankweng", "Seshego", "Lebowakgomo", "Bochum", "Dendron"],
    "Vhembe (Thohoyandou)": ["Thohoyandou", "Louis Trichardt", "Musina", "Mutale", "Niani"],
    "Mopani (Tzaneen)": ["Tzaneen", "Phalaborwa", "Giyani", "Lephalale", "Hoedspruit"],
    "Sekhukhune (Groblersdal)": ["Groblersdal", "Marble Hall", "Burgersfort", "Praktiseer"],
    "Waterberg (Mokopane)": ["Mokopane", "Bela-Bela (Warmbaths)", "Lephalale (Ellisras)", "Nylstroom (Modimolle)"]
  },
  "Mpumalanga": {
    "Ehlanzeni (Nelspruit)": ["Nelspruit (Mbombela)", "White River", "Hazyview", "Komatipoort", "Barberton", "Malelane"],
    "Gert Sibande (Ermelo)": ["Ermelo", "Standerton", "Secunda", "Bethal", "Volksrust", "Piet Retief"],
    "Nkangala (Middelburg)": ["Middelburg (Steve Tshwete)", "Witbank (eMalahleni)", "Bronkhorstspruit", "KwaMhlanga", "Delmas"]
  },
  "Northern Cape": {
    "Frances Baard (Kimberley)": ["Kimberley", "Barkly West", "Hartswater", "Jan Kempdorp"],
    "ZF Mgcawu (Upington)": ["Upington", "Keimoes", "Kakamas", "Pofadder", "Kenhardt"],
    "John Taolo Gaetsewe (Kuruman)": ["Kuruman", "Postmasburg", "Danielskuil"],
    "Namakwa (Springbok)": ["Springbok", "Calvinia", "Loeriesfontein", "Williston"],
    "Pixley ka Seme (De Aar)": ["De Aar", "Prieska", "Victoria West", "Richmond", "Hanover"]
  },
  "North West": {
    "Bojanala (Rustenburg)": ["Rustenburg", "Phokeng", "Brits", "Mooinooi", "Swartruggens", "Madibeng"],
    "Dr Kenneth Kaunda (Klerksdorp)": ["Klerksdorp", "Potchefstroom", "Orkney", "Stilfontein", "Ventersdorp"],
    "Ngaka Modiri Molema (Mafikeng)": ["Mafikeng", "Zeerust", "Lichtenburg", "Delareyville", "Coligny"],
    "Dr Ruth Segomotsi Mompati (Vryburg)": ["Vryburg", "Taung", "Stella", "Schweizer-Reneke"]
  },
  "Western Cape": {
    "City of Cape Town": ["Cape Town CBD", "Bellville", "Mitchell's Plain", "Khayelitsha", "Mitchells Plain", "Gugulethu", "Athlone", "Paarl", "Stellenbosch", "Somerset West", "Strand", "Brackenfell", "Parow", "Goodwood", "Milnerton", "Green Point", "Sea Point", "Claremont", "Rondebosch", "Wynberg", "Constantia", "Hout Bay", "Fish Hoek"],
    "Cape Winelands (Stellenbosch)": ["Stellenbosch", "Paarl", "Franschhoek", "Wellington", "Worcester", "Robertson"],
    "Overberg (Hermanus)": ["Hermanus", "Bredasdorp", "Swellendam", "Caledon", "Agulhas"],
    "Garden Route (George)": ["George", "Knysna", "Mossel Bay", "Oudtshoorn", "Plettenberg Bay", "Wilderness"],
    "Central Karoo (Beaufort West)": ["Beaufort West", "Laingsburg", "Matjiesfontein", "Murraysburg"],
    "West Coast (Moorreesburg)": ["Moorreesburg", "Malmesbury", "Langebaan", "Saldanha", "Vredenburg", "Piketberg"]
  }
};
