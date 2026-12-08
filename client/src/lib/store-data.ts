export const storeData = {
  provinces: [
    "Eastern Cape",
    "Free State", 
    "Gauteng",
    "KwaZulu-Natal",
    "Limpopo",
    "Mpumalanga",
    "Northern Cape",
    "North West",
    "Western Cape"
  ],
  
  cities: {
    "Gauteng": ["Johannesburg", "Pretoria", "Sandton", "Rosebank", "Fourways", "Centurion", "Kempton Park", "Germiston", "Benoni", "Boksburg", "Springs", "Vanderbijlpark", "Vereeniging", "Alberton", "Edenvale", "Randburg", "Roodepoort", "Soweto", "Alexandra", "Midrand"],
    "Western Cape": ["Cape Town", "Stellenbosch", "Paarl", "Bellville", "Somerset West", "Goodwood", "Worcester", "George", "Mossel Bay", "Oudtshoorn", "Knysna", "Hermanus", "Swellendam", "Caledon", "Bredasdorp", "Robertson", "Montagu", "Ceres", "Tulbagh", "Wellington", "Franschhoek", "Grabouw", "Strand", "Kuils River", "Brackenfell", "Durbanville", "Malmesbury", "Vredenburg", "Saldanha", "Langebaan"],
    "KwaZulu-Natal": ["Durban", "Pietermaritzburg", "Newcastle", "Richards Bay", "Pinetown", "Empangeni", "Vryheid", "Ladysmith", "Dundee", "Estcourt", "Kokstad", "Port Shepstone", "Margate", "Scottburgh", "Amanzimtoti", "Chatsworth", "Phoenix", "Umlazi", "Inanda", "KwaMashu", "Tongaat", "Stanger", "Verulam", "Cato Ridge", "Howick", "Mooi River", "Greytown", "Ixopo", "Underberg", "Himeville"],
    "Eastern Cape": ["Port Elizabeth", "East London", "Uitenhage", "King William's Town", "Mdantsane", "Grahamstown", "Queenstown", "Mthatha", "Butterworth", "Fort Beaufort", "Adelaide", "Bedford", "Cathcart", "Cradock", "Graaff-Reinet", "Middelburg", "Noupoort", "Steynsburg", "Aliwal North", "Barkly East", "Elliot", "Maclear", "Rhodes", "Ugie", "Lady Frere", "Komani", "Cofimvaba", "Tsomo", "Willowvale", "Centane"],
    "Free State": ["Bloemfontein", "Welkom", "Kroonstad", "Bethlehem", "Sasolburg", "Parys", "Bothaville", "Virginia", "Odendaalsrus", "Hennenman", "Theunissen", "Winburg", "Senekal", "Ficksburg", "Ladybrand", "Fouriesburg", "Clarens", "Kestell", "Harrismith", "Phuthaditjhaba", "Vrede", "Memel", "Warden", "Villiers", "Frankfort", "Heilbron", "Petrus Steyn", "Boshof", "Dealesville", "Hoopstad"],
    "Limpopo": ["Polokwane", "Tzaneen", "Thohoyandou", "Mokopane", "Musina", "Louis Trichardt", "Giyani", "Lebowakgomo", "Modimolle", "Bela-Bela", "Thabazimbi", "Lephalale", "Marken", "Burgersfort", "Sekhukhune", "Ga-Kgapane", "Dendron", "Bandelierkop", "Naboomspruit", "Vaalwater", "Marble Hall", "Groblersdal", "Jane Furse", "Praktiseer", "Chuniespoort", "Roedtan", "Steelpoort", "Ohrigstad", "Hoedspruit"],
    "Mpumalanga": ["Nelspruit", "Witbank", "Secunda", "Middelburg", "Standerton", "Ermelo", "Piet Retief", "Volksrust", "Wakkerstroom", "Amersfoort", "Balfour", "Bethal", "Delmas", "Kriel", "Ogies", "Phola", "eMbalenhle", "Trichardt", "Evander", "Kinross", "Leslie", "Carolina", "Badplaas", "Barberton", "Kaapmuiden", "Malelane", "Komatipoort", "Hazyview", "Sabie", "Graskop", "Lydenburg", "Dullstroom", "Belfast", "Machadodorp", "Waterval Boven", "Waterval Onder"],
    "Northern Cape": ["Kimberley", "Upington", "Springbok", "De Aar", "Kuruman", "Postmasburg", "Kathu", "Sishen", "Olifantshoek", "Hotazel", "Danielskuil", "Taung", "Vryburg", "Schweizer-Reneke", "Ganyesa", "Stella", "Tosca", "Reivilo", "Amalia", "Sannieshof", "Delareyville", "Lichtenburg", "Coligny", "Swartruggens", "Koster", "Derby", "Hartbeespoort", "Brits", "Madibeng", "Groot Marico", "Zeerust", "Ramotshere Moiloa", "Mahikeng", "Mmabatho", "Lichtenburg", "Schweizer-Reneke"],
    "North West": ["Rustenburg", "Potchefstroom", "Klerksdorp", "Mafikeng", "Brits", "Hartbeespoort", "Zeerust", "Lichtenburg", "Schweizer-Reneke", "Vryburg", "Taung", "Mmabatho", "Groot Marico", "Koster", "Swartruggens", "Coligny", "Delareyville", "Sannieshof", "Stella", "Ganyesa", "Amalia", "Tosca", "Reivilo", "Derby", "Madibeng", "Moretele", "Nokeng tsa Taemane", "Kgetlengrivier", "Moses Kotane", "Rustenburg Local Municipality", "Bojanala Platinum District", "Ngaka Modiri Molema District", "Dr Ruth Segomotsi Mompati District", "Dr Kenneth Kaunda District"]
  },
  
  stores: {
    retail: {
      "Gauteng": {
        "Johannesburg": ["Dischem - Sandton City", "Dischem - Eastgate Shopping Centre", "Dischem - Cresta Shopping Centre", "Clicks - Rosebank Mall", "Clicks - Southgate Mall", "Clicks - Eastgate Shopping Centre", "Pick n Pay - Hyde Park Corner", "Pick n Pay - Melrose Arch", "Pick n Pay - Eastgate", "Checkers - Greenstone Shopping Centre", "Checkers - Mall of Africa", "Checkers - Eastgate"],
        "Pretoria": ["Dischem - Menlyn Park Shopping Centre", "Dischem - Brooklyn Mall", "Dischem - Wonderpark Shopping Centre", "Clicks - Centurion Mall", "Clicks - Wonderpark Shopping Centre", "Clicks - Menlyn Park", "Pick n Pay - Menlyn Park", "Pick n Pay - Brooklyn Mall", "Checkers - Woodlands Boulevard", "Checkers - Menlyn Park"],
        "Sandton": ["Dischem - Sandton City", "Clicks - Nelson Mandela Square", "Pick n Pay - Sandton City"],
        "Soweto": ["Clicks - Maponya Mall", "Pick n Pay - Maponya Mall", "Checkers - Maponya Mall"],
        "Kempton Park": ["Dischem - Festival Mall", "Clicks - Festival Mall", "Pick n Pay - Festival Mall"],
        "Benoni": ["Clicks - Lakeside Mall", "Pick n Pay - Lakeside Mall", "Checkers - Benoni"],
        "Germiston": ["Clicks - Eastgate", "Pick n Pay - Germiston", "Checkers - Germiston"],
        "Roodepoort": ["Clicks - Clearwater Mall", "Pick n Pay - Clearwater Mall", "Checkers - Roodepoort"],
        "Springs": ["Clicks - Springs Mall", "Pick n Pay - Springs", "Checkers - Springs"],
        "Vanderbijlpark": ["Clicks - River Square", "Pick n Pay - Vanderbijlpark", "Checkers - Vanderbijlpark"],
        "Vereeniging": ["Clicks - River Square Vereeniging", "Pick n Pay - Vereeniging", "Checkers - Vereeniging"]
      },
      "Western Cape": {
        "Cape Town": ["Dischem - V&A Waterfront", "Dischem - Canal Walk Shopping Centre", "Dischem - Cavendish Square", "Clicks - V&A Waterfront", "Clicks - Cavendish Square", "Clicks - Canal Walk", "Pick n Pay - V&A Waterfront", "Pick n Pay - Cavendish Square", "Checkers - Tyger Valley Centre", "Checkers - Canal Walk"],
        "Stellenbosch": ["Clicks - Eikestad Mall", "Pick n Pay - Stellenbosch", "Checkers - Stellenbosch"],
        "Paarl": ["Clicks - Paarl Mall", "Pick n Pay - Paarl", "Checkers - Paarl"],
        "George": ["Dischem - Garden Route Mall", "Clicks - Garden Route Mall", "Pick n Pay - George", "Checkers - George"],
        "Worcester": ["Clicks - Golden Valley", "Pick n Pay - Worcester", "Checkers - Worcester"],
        "Mossel Bay": ["Clicks - Langeberg Mall", "Pick n Pay - Mossel Bay", "Checkers - Mossel Bay"],
        "Oudtshoorn": ["Clicks - Bridgton Square", "Pick n Pay - Oudtshoorn", "Checkers - Oudtshoorn"],
        "Hermanus": ["Clicks - Hermanus Village Square", "Pick n Pay - Hermanus", "Checkers - Hermanus"],
        "Knysna": ["Clicks - Knysna Mall", "Pick n Pay - Knysna", "Checkers - Knysna"],
        "Bellville": ["Dischem - Tyger Valley", "Clicks - Tyger Valley", "Pick n Pay - Bellville", "Checkers - Bellville"],
        "Somerset West": ["Clicks - Somerset Mall", "Pick n Pay - Somerset West", "Checkers - Somerset Mall"]
      },
      "KwaZulu-Natal": {
        "Durban": ["Dischem - Gateway Theatre of Shopping", "Dischem - The Pavilion", "Clicks - The Pavilion", "Clicks - Gateway", "Pick n Pay - Westville", "Pick n Pay - Gateway", "Checkers - Musgrave Centre", "Checkers - Gateway"],
        "Pietermaritzburg": ["Dischem - Liberty Midlands Mall", "Clicks - Liberty Midlands Mall", "Pick n Pay - Pietermaritzburg", "Checkers - Pietermaritzburg"],
        "Newcastle": ["Clicks - Newcastle Mall", "Pick n Pay - Newcastle", "Checkers - Newcastle"],
        "Richards Bay": ["Clicks - Boardwalk Mall", "Pick n Pay - Richards Bay", "Checkers - Richards Bay"],
        "Empangeni": ["Clicks - Empangeni", "Pick n Pay - Empangeni", "Checkers - Empangeni"],
        "Vryheid": ["Clicks - Vryheid", "Pick n Pay - Vryheid", "Checkers - Vryheid"],
        "Ladysmith": ["Clicks - Ladysmith", "Pick n Pay - Ladysmith", "Checkers - Ladysmith"],
        "Port Shepstone": ["Clicks - Shelly Centre", "Pick n Pay - Port Shepstone", "Checkers - Port Shepstone"],
        "Margate": ["Clicks - Margate", "Pick n Pay - Margate", "Checkers - Margate"],
        "Phoenix": ["Clicks - Phoenix Plaza", "Pick n Pay - Phoenix", "Checkers - Phoenix"],
        "Chatsworth": ["Clicks - Chatsworth Centre", "Pick n Pay - Chatsworth", "Checkers - Chatsworth"]
      },
      "Eastern Cape": {
        "Port Elizabeth": ["Dischem - Baywest Mall", "Dischem - The Bridge", "Clicks - Baywest Mall", "Clicks - The Bridge", "Pick n Pay - Baywest", "Pick n Pay - Greenacres", "Checkers - Baywest Mall", "Checkers - The Bridge"],
        "East London": ["Dischem - Hemingways Mall", "Clicks - Hemingways Mall", "Pick n Pay - East London", "Checkers - Hemingways"],
        "Uitenhage": ["Clicks - Uitenhage", "Pick n Pay - Uitenhage", "Checkers - Uitenhage"],
        "King William's Town": ["Clicks - King William's Town", "Pick n Pay - King William's Town", "Checkers - King William's Town"],
        "Grahamstown": ["Clicks - Pepper Grove Mall", "Pick n Pay - Grahamstown", "Checkers - Grahamstown"],
        "Queenstown": ["Clicks - Queenstown", "Pick n Pay - Queenstown", "Checkers - Queenstown"],
        "Mthatha": ["Clicks - Mthatha Plaza", "Pick n Pay - Mthatha", "Checkers - Mthatha"],
        "Butterworth": ["Clicks - Butterworth", "Pick n Pay - Butterworth", "Checkers - Butterworth"],
        "Mdantsane": ["Clicks - Mdantsane", "Pick n Pay - Mdantsane", "Checkers - Mdantsane"]
      },
      "Free State": {
        "Bloemfontein": ["Dischem - Mimosa Mall", "Dischem - Waterfront", "Clicks - Mimosa Mall", "Clicks - Waterfront", "Pick n Pay - Bloemfontein", "Pick n Pay - Mimosa Mall", "Checkers - Mimosa Mall", "Checkers - Waterfront"],
        "Welkom": ["Clicks - Goldfields Mall", "Pick n Pay - Welkom", "Checkers - Welkom"],
        "Kroonstad": ["Clicks - Kroonstad", "Pick n Pay - Kroonstad", "Checkers - Kroonstad"],
        "Bethlehem": ["Clicks - Bethlehem", "Pick n Pay - Bethlehem", "Checkers - Bethlehem"],
        "Sasolburg": ["Clicks - Sasolburg", "Pick n Pay - Sasolburg", "Checkers - Sasolburg"],
        "Virginia": ["Clicks - Virginia", "Pick n Pay - Virginia", "Checkers - Virginia"],
        "Harrismith": ["Clicks - Harrismith", "Pick n Pay - Harrismith", "Checkers - Harrismith"],
        "Parys": ["Clicks - Parys", "Pick n Pay - Parys", "Checkers - Parys"]
      },
      "Limpopo": {
        "Polokwane": ["Dischem - Mall of the North", "Clicks - Mall of the North", "Clicks - Savannah Mall", "Pick n Pay - Polokwane", "Pick n Pay - Mall of the North", "Checkers - Mall of the North"],
        "Tzaneen": ["Clicks - Tzaneen Lifestyle Centre", "Pick n Pay - Tzaneen", "Checkers - Tzaneen"],
        "Thohoyandou": ["Clicks - Thavhani Mall", "Pick n Pay - Thohoyandou", "Checkers - Thohoyandou"],
        "Mokopane": ["Clicks - Mokopane", "Pick n Pay - Mokopane", "Checkers - Mokopane"],
        "Louis Trichardt": ["Clicks - Louis Trichardt", "Pick n Pay - Louis Trichardt", "Checkers - Louis Trichardt"],
        "Musina": ["Clicks - Musina", "Pick n Pay - Musina", "Checkers - Musina"],
        "Giyani": ["Clicks - Giyani", "Pick n Pay - Giyani", "Checkers - Giyani"],
        "Bela-Bela": ["Clicks - Bela-Bela", "Pick n Pay - Bela-Bela", "Checkers - Bela-Bela"]
      },
      "Mpumalanga": {
        "Nelspruit": ["Dischem - Riverside Mall", "Clicks - Riverside Mall", "Clicks - I'langa Mall", "Pick n Pay - Nelspruit", "Pick n Pay - Riverside Mall", "Checkers - Riverside Mall"],
        "Witbank": ["Clicks - Highveld Mall", "Pick n Pay - Witbank", "Checkers - Witbank"],
        "Secunda": ["Clicks - Secunda", "Pick n Pay - Secunda", "Checkers - Secunda"],
        "Middelburg": ["Clicks - Middelburg Mall", "Pick n Pay - Middelburg", "Checkers - Middelburg"],
        "Ermelo": ["Clicks - Ermelo", "Pick n Pay - Ermelo", "Checkers - Ermelo"],
        "Standerton": ["Clicks - Standerton", "Pick n Pay - Standerton", "Checkers - Standerton"],
        "Barberton": ["Clicks - Barberton", "Pick n Pay - Barberton", "Checkers - Barberton"],
        "Hazyview": ["Clicks - Hazyview", "Pick n Pay - Hazyview", "Checkers - Hazyview"]
      },
      "Northern Cape": {
        "Kimberley": ["Dischem - Diamond Pavilion", "Clicks - Diamond Pavilion", "Pick n Pay - Kimberley", "Checkers - Kimberley"],
        "Upington": ["Clicks - Kalahari Mall", "Pick n Pay - Upington", "Checkers - Upington"],
        "Springbok": ["Clicks - Springbok", "Pick n Pay - Springbok", "Checkers - Springbok"],
        "Kuruman": ["Clicks - Kuruman", "Pick n Pay - Kuruman", "Checkers - Kuruman"],
        "De Aar": ["Clicks - De Aar", "Pick n Pay - De Aar", "Checkers - De Aar"],
        "Postmasburg": ["Clicks - Postmasburg", "Pick n Pay - Postmasburg", "Checkers - Postmasburg"]
      },
      "North West": {
        "Rustenburg": ["Dischem - Waterfall Mall", "Clicks - Waterfall Mall", "Pick n Pay - Rustenburg", "Checkers - Rustenburg"],
        "Potchefstroom": ["Clicks - Mooirivier Mall", "Pick n Pay - Potchefstroom", "Checkers - Potchefstroom"],
        "Klerksdorp": ["Clicks - City Mall", "Pick n Pay - Klerksdorp", "Checkers - Klerksdorp"],
        "Mafikeng": ["Clicks - Mega City", "Pick n Pay - Mafikeng", "Checkers - Mafikeng"],
        "Brits": ["Clicks - Brits", "Pick n Pay - Brits", "Checkers - Brits"],
        "Lichtenburg": ["Clicks - Lichtenburg", "Pick n Pay - Lichtenburg", "Checkers - Lichtenburg"]
      }
    },
    
    pharmacy: {
      "Gauteng": {
        "Johannesburg": ["The Local Choice Pharmacy - Doornfontein (Davies St)", "The Local Choice Pharmacy - Fourways", "The Local Choice Pharmacy - Randburg", "The Local Choice Pharmacy - Nevada", "AlphaPharm - Sandton City", "AlphaPharm - Eastgate", "AlphaPharm - Roodepoort", "AlphaPharm - Soweto Maponya", "AlphaPharm - Hyde Park", "Independent Pharmacy - Melville", "Independent Pharmacy - Parktown", "Medirite Pharmacy - Cresta", "Link Pharmacy - Alexandra"],
        "Pretoria": ["The Local Choice Pharmacy - Centurion", "The Local Choice Pharmacy - Roodeplaat (Zambezi Centre)", "The Local Choice Pharmacy - Wonderpark", "AlphaPharm - Hatfield", "AlphaPharm - Brooklyn Mall", "AlphaPharm - Menlyn Park", "AlphaPharm - Montana", "Independent Pharmacy - Silverton", "Medirite Pharmacy - Mamelodi", "Link Pharmacy - Soshanguve"],
        "Bronkhorstspruit": ["The Local Choice Pharmacy - Church Street (Prazeres Building)", "AlphaPharm - Bronkhorstspruit", "Independent Pharmacy - Bronkhorstspruit"],
        "Brakpan": ["The Local Choice Pharmacy - Brakpan", "AlphaPharm - Brakpan Central", "Independent Pharmacy - Brakpan"],
        "Evaton": ["The Local Choice Pharmacy - Evaton", "AlphaPharm - Evaton Plaza", "Community Pharmacy - Evaton"],
        "Benoni": ["The Local Choice Pharmacy - Benoni", "AlphaPharm - Lakeside Mall", "Medirite Pharmacy - Benoni", "Independent Pharmacy - Benoni"],
        "Germiston": ["The Local Choice Pharmacy - Germiston", "AlphaPharm - Germiston City", "Link Pharmacy - Germiston", "Independent Pharmacy - Germiston"],
        "Springs": ["The Local Choice Pharmacy - Springs", "AlphaPharm - Springs Mall", "Medirite Pharmacy - Springs", "Independent Pharmacy - Springs"],
        "Boksburg": ["The Local Choice Pharmacy - Boksburg", "AlphaPharm - East Rand Mall", "Independent Pharmacy - Boksburg"],
        "Kempton Park": ["The Local Choice Pharmacy - Kempton Park", "AlphaPharm - Festival Mall", "Independent Pharmacy - Kempton Park"],
        "Vanderbijlpark": ["The Local Choice Pharmacy - Vanderbijlpark", "AlphaPharm - River Square", "Independent Pharmacy - Vanderbijlpark"],
        "Vereeniging": ["The Local Choice Pharmacy - Vereeniging", "AlphaPharm - Three Rivers", "Independent Pharmacy - Vereeniging"],
        "Alberton": ["The Local Choice Pharmacy - Alberton", "AlphaPharm - Alberton City", "Independent Pharmacy - Alberton"],
        "Edenvale": ["The Local Choice Pharmacy - Edenvale", "AlphaPharm - Greenstone", "Independent Pharmacy - Edenvale"]
      },
      "Western Cape": {
        "Cape Town": ["The Local Choice Pharmacy - Sea Point", "The Local Choice Pharmacy - Bellville", "The Local Choice Pharmacy - Goodwood", "The Local Choice Pharmacy - Athlone", "AlphaPharm - Claremont", "AlphaPharm - V&A Waterfront", "AlphaPharm - Canal Walk", "AlphaPharm - Cavendish Square", "AlphaPharm - Tyger Valley", "AlphaPharm - Blue Route Mall", "Independent Pharmacy - Observatory", "Medirite Pharmacy - Mitchells Plain", "Link Pharmacy - Khayelitsha", "Community Pharmacy - Gugulethu"],
        "Stellenbosch": ["The Local Choice Pharmacy - Stellenbosch (Piet Retief St)", "AlphaPharm - Eikestad Mall", "AlphaPharm - Stellenbosch Central", "Independent Pharmacy - Stellenbosch", "Medirite Pharmacy - Stellenbosch"],
        "Paarl": ["The Local Choice Pharmacy - Paarl", "AlphaPharm - Paarl Mall", "AlphaPharm - Main Road Paarl", "Link Pharmacy - Paarl", "Independent Pharmacy - Paarl"],
        "George": ["The Local Choice Pharmacy - George (Courtenay & Wellington)", "AlphaPharm - Garden Route Mall", "AlphaPharm - George Central", "Medirite Pharmacy - George", "Independent Pharmacy - George"],
        "Worcester": ["The Local Choice Pharmacy - Worcester (Queenet's)", "AlphaPharm - Golden Valley", "AlphaPharm - Worcester Central", "Community Pharmacy - Worcester", "Independent Pharmacy - Worcester"],
        "Somerset West": ["The Local Choice Pharmacy - Somerset West (Heldervue)", "AlphaPharm - Somerset Mall", "Independent Pharmacy - Somerset West"],
        "Hermanus": ["The Local Choice Pharmacy - Hermanus", "AlphaPharm - Hermanus Village Square", "Independent Pharmacy - Hermanus", "Link Pharmacy - Hermanus"],
        "Mossel Bay": ["The Local Choice Pharmacy - Mossel Bay", "AlphaPharm - Langeberg Mall", "Independent Pharmacy - Mossel Bay"],
        "Oudtshoorn": ["The Local Choice Pharmacy - Oudtshoorn", "AlphaPharm - Bridgton Square", "Independent Pharmacy - Oudtshoorn"],
        "Knysna": ["The Local Choice Pharmacy - Knysna", "AlphaPharm - Knysna Mall", "Independent Pharmacy - Knysna"],
        "Still Bay": ["The Local Choice Pharmacy - Still Bay", "AlphaPharm - Still Bay", "Independent Pharmacy - Still Bay"],
        "Swellendam": ["The Local Choice Pharmacy - Swellendam", "AlphaPharm - Swellendam", "Independent Pharmacy - Swellendam"],
        "Caledon": ["The Local Choice Pharmacy - Caledon", "AlphaPharm - Caledon", "Independent Pharmacy - Caledon"],
        "Bredasdorp": ["The Local Choice Pharmacy - Bredasdorp", "AlphaPharm - Bredasdorp", "Independent Pharmacy - Bredasdorp"]
      },
      "KwaZulu-Natal": {
        "Durban": ["The Local Choice Pharmacy - Durban North (Umhlanga Rocks)", "The Local Choice Pharmacy - Chatsworth (Lenny Naidu Dr)", "The Local Choice Pharmacy - KwaMashu (Bridge City)", "AlphaPharm - Westville", "AlphaPharm - Gateway Mall", "AlphaPharm - The Pavilion", "AlphaPharm - Musgrave Centre", "AlphaPharm - Phoenix Plaza", "Independent Pharmacy - Pinetown", "Medirite Pharmacy - Umlazi", "Link Pharmacy - Cato Manor", "Community Pharmacy - Inanda"],
        "Pietermaritzburg": ["The Local Choice Pharmacy - Pietermaritzburg", "AlphaPharm - Liberty Midlands Mall", "AlphaPharm - Pietermaritzburg Central", "Independent Pharmacy - Edendale", "Medirite Pharmacy - Pietermaritzburg"],
        "Newcastle": ["The Local Choice Pharmacy - Newcastle", "AlphaPharm - Newcastle Mall", "Link Pharmacy - Newcastle", "Independent Pharmacy - Newcastle"],
        "Richards Bay": ["The Local Choice Pharmacy - Richards Bay", "AlphaPharm - Boardwalk Mall", "Medirite Pharmacy - Richards Bay", "Independent Pharmacy - eSikhaleni"],
        "Empangeni": ["The Local Choice Pharmacy - Empangeni", "AlphaPharm - Empangeni Central", "Community Pharmacy - Empangeni", "Independent Pharmacy - Empangeni"],
        "Vryheid": ["The Local Choice Pharmacy - Vryheid", "AlphaPharm - Vryheid", "Independent Pharmacy - Vryheid"],
        "Ladysmith": ["The Local Choice Pharmacy - Ladysmith", "AlphaPharm - Ladysmith", "Independent Pharmacy - Ladysmith"],
        "Dundee": ["The Local Choice Pharmacy - Dundee", "AlphaPharm - Dundee", "Independent Pharmacy - Dundee"],
        "Estcourt": ["The Local Choice Pharmacy - Estcourt", "AlphaPharm - Estcourt", "Independent Pharmacy - Estcourt"],
        "Port Shepstone": ["The Local Choice Pharmacy - Port Shepstone", "AlphaPharm - Shelly Centre", "Independent Pharmacy - Port Shepstone"],
        "Margate": ["The Local Choice Pharmacy - Margate", "AlphaPharm - Margate", "Independent Pharmacy - Margate"],
        "Scottburgh": ["The Local Choice Pharmacy - Scottburgh", "AlphaPharm - Scottburgh", "Independent Pharmacy - Scottburgh"]
      },
      "Eastern Cape": {
        "Port Elizabeth": ["The Local Choice Pharmacy - Port Elizabeth", "The Local Choice Pharmacy - Uitenhage", "AlphaPharm - Baywest Mall", "AlphaPharm - The Bridge", "AlphaPharm - Greenacres", "Independent Pharmacy - Walmer", "Medirite Pharmacy - Motherwell"],
        "East London": ["The Local Choice Pharmacy - East London", "AlphaPharm - Hemingways Mall", "AlphaPharm - Vincent Park", "Independent Pharmacy - Beacon Bay", "Medirite Pharmacy - Mdantsane", "Link Pharmacy - Duncan Village"],
        "Grahamstown": ["The Local Choice Pharmacy - Grahamstown", "AlphaPharm - Pepper Grove Mall", "Independent Pharmacy - Grahamstown", "Community Pharmacy - Rini"],
        "King William's Town": ["The Local Choice Pharmacy - King William's Town", "AlphaPharm - King William's Town", "Independent Pharmacy - King William's Town"],
        "Queenstown": ["The Local Choice Pharmacy - Queenstown", "AlphaPharm - Queenstown", "Link Pharmacy - Mlungisi", "Independent Pharmacy - Queenstown"],
        "Mthatha": ["The Local Choice Pharmacy - Mthatha", "AlphaPharm - Mthatha Plaza", "Community Pharmacy - Mqanduli", "Independent Pharmacy - Libode"],
        "Butterworth": ["The Local Choice Pharmacy - Butterworth", "AlphaPharm - Butterworth", "Independent Pharmacy - Butterworth"]
      },
      "Free State": {
        "Bloemfontein": ["The Local Choice Pharmacy - Bloemfontein", "AlphaPharm - Mimosa Mall", "AlphaPharm - Waterfront", "AlphaPharm - Universitas", "Independent Pharmacy - Heidedal", "Medirite Pharmacy - Mangaung"],
        "Welkom": ["The Local Choice Pharmacy - Welkom", "AlphaPharm - Goldfields Mall", "Independent Pharmacy - Thabong", "Link Pharmacy - Welkom"],
        "Kroonstad": ["The Local Choice Pharmacy - Kroonstad", "AlphaPharm - Kroonstad", "Community Pharmacy - Maokeng", "Independent Pharmacy - Kroonstad"],
        "Bethlehem": ["The Local Choice Pharmacy - Bethlehem", "AlphaPharm - Bethlehem", "Independent Pharmacy - Bohlokong", "Link Pharmacy - Bethlehem"],
        "Sasolburg": ["The Local Choice Pharmacy - Sasolburg", "AlphaPharm - Sasolburg", "Independent Pharmacy - Sasolburg"],
        "Virginia": ["The Local Choice Pharmacy - Virginia", "AlphaPharm - Virginia", "Independent Pharmacy - Virginia"],
        "Parys": ["The Local Choice Pharmacy - Parys", "AlphaPharm - Parys", "Independent Pharmacy - Parys"]
      },
      "Limpopo": {
        "Polokwane": ["The Local Choice Pharmacy - Polokwane", "AlphaPharm - Mall of the North", "AlphaPharm - Savannah Mall", "Independent Pharmacy - Seshego", "Medirite Pharmacy - Mankweng"],
        "Tzaneen": ["The Local Choice Pharmacy - Tzaneen", "AlphaPharm - Tzaneen Lifestyle Centre", "Independent Pharmacy - Lenyenye", "Link Pharmacy - Giyani"],
        "Thohoyandou": ["The Local Choice Pharmacy - Thohoyandou", "AlphaPharm - Thavhani Mall", "Community Pharmacy - Sibasa", "Independent Pharmacy - Mutale"],
        "Mokopane": ["The Local Choice Pharmacy - Mokopane", "AlphaPharm - Mokopane", "Independent Pharmacy - Mahwelereng", "Link Pharmacy - Zebediela"],
        "Louis Trichardt": ["The Local Choice Pharmacy - Louis Trichardt", "AlphaPharm - Louis Trichardt", "Independent Pharmacy - Louis Trichardt"],
        "Musina": ["The Local Choice Pharmacy - Musina", "AlphaPharm - Musina", "Independent Pharmacy - Musina"],
        "Giyani": ["The Local Choice Pharmacy - Giyani", "AlphaPharm - Giyani", "Independent Pharmacy - Giyani"]
      },
      "Mpumalanga": {
        "Nelspruit": ["The Local Choice Pharmacy - Nelspruit", "AlphaPharm - Riverside Mall", "AlphaPharm - I'langa Mall", "Independent Pharmacy - Mbombela", "Medirite Pharmacy - KaBokweni"],
        "Witbank": ["The Local Choice Pharmacy - Witbank (Beatty Ave)", "The Local Choice Pharmacy - Witbank (Watermeyer St)", "AlphaPharm - Highveld Mall", "Independent Pharmacy - KwaGuqa", "Link Pharmacy - Phola"],
        "Secunda": ["The Local Choice Pharmacy - Secunda (Horwood St)", "AlphaPharm - Secunda", "Community Pharmacy - Embalenhle", "Independent Pharmacy - Secunda"],
        "Delmas": ["The Local Choice Pharmacy - Delmas (Original Store)", "AlphaPharm - Delmas", "Independent Pharmacy - Delmas"],
        "Middelburg": ["The Local Choice Pharmacy - Middelburg", "AlphaPharm - Middelburg Mall", "Independent Pharmacy - Mhluzi", "Link Pharmacy - Middelburg"],
        "Ermelo": ["The Local Choice Pharmacy - Ermelo", "AlphaPharm - Ermelo", "Independent Pharmacy - Ermelo"],
        "Hazyview": ["The Local Choice Pharmacy - Hazyview (Junction Centre)", "AlphaPharm - Hazyview", "Independent Pharmacy - Hazyview"],
        "Evander": ["The Local Choice Pharmacy - Evander (Bologna Rd)", "AlphaPharm - Evander", "Independent Pharmacy - Evander"],
        "Embalenhle": ["The Local Choice Pharmacy - Embalenhle (Ekhaya Mall)", "AlphaPharm - Embalenhle", "Independent Pharmacy - Embalenhle"],
        "Kwamhlanga": ["The Local Choice Pharmacy - Kwamhlanga (Crossroads Plaza)", "AlphaPharm - Kwamhlanga", "Independent Pharmacy - Kwamhlanga"]
      },
      "Northern Cape": {
        "Kimberley": ["The Local Choice Pharmacy - Kimberley", "AlphaPharm - Diamond Pavilion", "AlphaPharm - Galeshewe", "Independent Pharmacy - Ritchie", "Medirite Pharmacy - Greenpoint"],
        "Upington": ["The Local Choice Pharmacy - Upington", "AlphaPharm - Kalahari Mall", "Independent Pharmacy - Paballelo", "Link Pharmacy - Keimoes"],
        "Springbok": ["The Local Choice Pharmacy - Springbok", "AlphaPharm - Springbok", "Community Pharmacy - Steinkopf", "Independent Pharmacy - Concordia"],
        "Kuruman": ["The Local Choice Pharmacy - Kuruman", "AlphaPharm - Kuruman", "Independent Pharmacy - Kuruman"],
        "De Aar": ["The Local Choice Pharmacy - De Aar", "AlphaPharm - De Aar", "Independent Pharmacy - De Aar"],
        "Postmasburg": ["The Local Choice Pharmacy - Postmasburg", "AlphaPharm - Postmasburg", "Independent Pharmacy - Postmasburg"]
      },
      "North West": {
        "Rustenburg": ["The Local Choice Pharmacy - Rustenburg", "AlphaPharm - Waterfall Mall", "AlphaPharm - Boitekong", "Independent Pharmacy - Tlhabane", "Medirite Pharmacy - Rustenburg"],
        "Potchefstroom": ["The Local Choice Pharmacy - Potchefstroom (Groen Akker Centre)", "AlphaPharm - Mooirivier Mall", "Independent Pharmacy - Ikageng", "Link Pharmacy - Potchefstroom"],
        "Klerksdorp": ["The Local Choice Pharmacy - Klerksdorp", "AlphaPharm - City Mall", "Community Pharmacy - Jouberton", "Independent Pharmacy - Klerksdorp"],
        "Mafikeng": ["The Local Choice Pharmacy - Mafikeng", "AlphaPharm - Mega City", "Independent Pharmacy - Mmabatho", "Link Pharmacy - Rooigrond"],
        "Brits": ["The Local Choice Pharmacy - Brits", "AlphaPharm - Brits", "Independent Pharmacy - Brits"],
        "Lichtenburg": ["The Local Choice Pharmacy - Lichtenburg", "AlphaPharm - Lichtenburg", "Independent Pharmacy - Lichtenburg"],
        "Sun City": ["The Local Choice Pharmacy - Sun City (Entertainment Centre)", "AlphaPharm - Sun City Resort", "Independent Pharmacy - Sun City"],
        "Lehurutshe": ["The Local Choice Pharmacy - Lehurutshe (Baitiredi Building)", "AlphaPharm - Lehurutshe", "Independent Pharmacy - Lehurutshe"]
      }
    },
    
    clinic: {
      "Gauteng": {
        "Johannesburg": ["Unjani Clinic - Alexandra", "Unjani Clinic - Soweto Orlando", "Unjani Clinic - Orange Farm", "Unjani Clinic - Diepkloof", "Private Clinic - Sandton", "Private Clinic - Rosebank", "Community Health Centre - Eldorado Park", "Mobile Clinic - Ivory Park"],
        "Pretoria": ["Unjani Clinic - Mamelodi", "Unjani Clinic - Soshanguve", "Unjani Clinic - Atteridgeville", "Private Clinic - Centurion", "Community Health Centre - Hammanskraal", "Mobile Clinic - Ga-Rankuwa"],
        "Benoni": ["Community Health Centre - Benoni", "Private Clinic - Benoni"],
        "Germiston": ["Community Health Centre - Germiston", "Mobile Clinic - Katorus"],
        "Roodepoort": ["Community Health Centre - Roodepoort", "Unjani Clinic - Dobsonville"]
      },
      "Western Cape": {
        "Cape Town": ["Unjani Clinic - Khayelitsha", "Unjani Clinic - Gugulethu", "Unjani Clinic - Mitchells Plain", "Private Clinic - Sea Point", "Community Health Centre - Langa", "Mobile Clinic - Nyanga", "Community Health Centre - Manenberg"],
        "Stellenbosch": ["Community Health Centre - Stellenbosch", "Private Clinic - Stellenbosch"],
        "Paarl": ["Community Health Centre - Paarl", "Mobile Clinic - Mbekweni"],
        "George": ["Community Health Centre - George", "Private Clinic - George"],
        "Worcester": ["Community Health Centre - Worcester", "Mobile Clinic - Zwelethemba"]
      },
      "KwaZulu-Natal": {
        "Durban": ["Unjani Clinic - Umlazi", "Unjani Clinic - KwaMashu", "Unjani Clinic - Chatsworth", "Community Health Centre - Inanda", "Private Clinic - Westville", "Mobile Clinic - Cato Manor"],
        "Pietermaritzburg": ["Community Health Centre - Pietermaritzburg", "Unjani Clinic - Edendale", "Private Clinic - Pietermaritzburg"],
        "Newcastle": ["Community Health Centre - Newcastle", "Private Clinic - Newcastle"],
        "Richards Bay": ["Community Health Centre - Richards Bay", "Mobile Clinic - eSikhaleni"],
        "Empangeni": ["Community Health Centre - Empangeni", "Mobile Clinic - Empangeni"]
      },
      "Eastern Cape": {
        "Port Elizabeth": ["Unjani Clinic - Motherwell", "Community Health Centre - New Brighton", "Private Clinic - Summerstrand", "Mobile Clinic - Zwide"],
        "East London": ["Unjani Clinic - Mdantsane", "Community Health Centre - Duncan Village", "Private Clinic - Vincent", "Mobile Clinic - Scenery Park"],
        "Mthatha": ["Community Health Centre - Mthatha", "Mobile Clinic - Mqanduli", "Rural Clinic - Libode"],
        "Queenstown": ["Community Health Centre - Queenstown", "Mobile Clinic - Mlungisi"],
        "Grahamstown": ["Community Health Centre - Grahamstown", "Mobile Clinic - Rini"]
      },
      "Free State": {
        "Bloemfontein": ["Unjani Clinic - Mangaung", "Community Health Centre - Heidedal", "Private Clinic - Universitas", "Mobile Clinic - Botshabelo"],
        "Welkom": ["Community Health Centre - Welkom", "Mobile Clinic - Thabong"],
        "Kroonstad": ["Community Health Centre - Kroonstad", "Mobile Clinic - Maokeng"],
        "Bethlehem": ["Community Health Centre - Bethlehem", "Rural Clinic - Bohlokong"]
      },
      "Limpopo": {
        "Polokwane": ["Unjani Clinic - Seshego", "Community Health Centre - Mankweng", "Private Clinic - Polokwane", "Mobile Clinic - Ga-Dikgale"],
        "Tzaneen": ["Community Health Centre - Tzaneen", "Mobile Clinic - Lenyenye", "Rural Clinic - Giyani"],
        "Thohoyandou": ["Community Health Centre - Thohoyandou", "Mobile Clinic - Sibasa", "Rural Clinic - Mutale"],
        "Mokopane": ["Community Health Centre - Mokopane", "Mobile Clinic - Mahwelereng", "Rural Clinic - Zebediela"]
      },
      "Mpumalanga": {
        "Nelspruit": ["Unjani Clinic - KaBokweni", "Community Health Centre - Mbombela", "Private Clinic - Nelspruit", "Mobile Clinic - Matsulu"],
        "Witbank": ["Community Health Centre - Witbank", "Mobile Clinic - KwaGuqa", "Rural Clinic - Phola"],
        "Secunda": ["Community Health Centre - Secunda", "Mobile Clinic - Embalenhle"],
        "Middelburg": ["Community Health Centre - Middelburg", "Mobile Clinic - Mhluzi"]
      },
      "Northern Cape": {
        "Kimberley": ["Unjani Clinic - Galeshewe", "Community Health Centre - Ritchie", "Private Clinic - Kimberley", "Mobile Clinic - Greenpoint"],
        "Upington": ["Community Health Centre - Upington", "Mobile Clinic - Paballelo", "Rural Clinic - Keimoes"],
        "Springbok": ["Community Health Centre - Springbok", "Mobile Clinic - Steinkopf", "Rural Clinic - Concordia"]
      },
      "North West": {
        "Rustenburg": ["Unjani Clinic - Boitekong", "Community Health Centre - Rustenburg", "Private Clinic - Rustenburg", "Mobile Clinic - Tlhabane"],
        "Potchefstroom": ["Community Health Centre - Potchefstroom", "Mobile Clinic - Ikageng"],
        "Klerksdorp": ["Community Health Centre - Klerksdorp", "Mobile Clinic - Jouberton"],
        "Mafikeng": ["Community Health Centre - Mafikeng", "Mobile Clinic - Mmabatho", "Rural Clinic - Rooigrond"]
      }
    },
    
    hospital: {
      public: {
      "Gauteng": {
        "Johannesburg": ["Charlotte Maxeke Johannesburg Academic Hospital", "Helen Joseph Hospital", "Rahima Moosa Mother and Child Hospital", "Johannesburg Hospital", "Chris Hani Baragwanath Academic Hospital", "Leratong Hospital", "Tambo Memorial Hospital", "Kopanong Hospital"],
        "Pretoria": ["Steve Biko Academic Hospital", "Kalafong Provincial Tertiary Hospital", "Pretoria West Hospital", "1 Military Hospital", "Weskoppies Psychiatric Hospital", "Dr George Mukhari Academic Hospital"],
        "Germiston": ["Arwyp Medical Centre", "Germiston Hospital"],
        "Benoni": ["Benoni Hospital", "Far East Rand Hospital"],
        "Springs": ["Springs Hospital", "Selby Hospital"]
      },
      "Western Cape": {
        "Cape Town": ["Groote Schuur Hospital", "Tygerberg Hospital", "Red Cross War Memorial Children's Hospital", "New Somerset Hospital", "Victoria Hospital", "Lentegeur Psychiatric Hospital", "Eerste River Hospital", "Karl Bremer Hospital"],
        "George": ["George Hospital", "Mossel Bay Hospital"],
        "Worcester": ["Worcester Hospital", "Paarl Hospital"],
        "Stellenbosch": ["Stellenbosch Hospital", "Caledon Hospital"],
        "Hermanus": ["Hermanus Hospital", "Grabouw District Hospital"]
      },
      "KwaZulu-Natal": {
        "Durban": ["Inkosi Albert Luthuli Central Hospital", "King Edward VIII Hospital", "Addington Hospital", "Prince Mshiyeni Memorial Hospital", "R.K. Khan Hospital", "Wentworth Hospital"],
        "Pietermaritzburg": ["Edendale Hospital", "Grey's Hospital", "Northdale Hospital"],
        "Newcastle": ["Newcastle Hospital", "Madadeni Hospital"],
        "Richards Bay": ["Ngwelezane Hospital", "Empangeni Hospital"],
        "Ladysmith": ["Ladysmith Hospital", "All Saints Hospital"]
      },
      "Eastern Cape": {
        "Port Elizabeth": ["Livingstone Hospital", "Dora Nginza Hospital", "Provincial Hospital"],
        "East London": ["Frere Hospital", "Cecilia Makiwane Hospital", "Buffalo City Metro Hospital"],
        "Mthatha": ["Nelson Mandela Academic Hospital", "Umtata General Hospital"],
        "Queenstown": ["Frontier Hospital", "Queenstown Hospital"],
        "Grahamstown": ["Settlers Hospital", "Fort England Hospital"],
        "King William's Town": ["Grey Hospital", "Victoria Hospital"]
      },
      "Free State": {
        "Bloemfontein": ["Universitas Academic Hospital", "National Hospital", "Pelonomi Hospital", "Bongani Hospital"],
        "Welkom": ["Welkom Hospital", "Ernest Oppenheimer Hospital"],
        "Kroonstad": ["Elizabeth Ross Hospital", "Kroonstad Hospital"],
        "Bethlehem": ["Dihlabeng Hospital", "Bethlehem Hospital"]
      },
      "Limpopo": {
        "Polokwane": ["Pietersburg Hospital", "Mankweng Hospital", "Seshego Hospital"],
        "Tzaneen": ["Letaba Hospital", "Malamulele Hospital"],
        "Thohoyandou": ["Tshilidzini Hospital", "Donald Fraser Hospital"],
        "Mokopane": ["Voortrekker Hospital", "Mokopane Hospital"]
      },
      "Mpumalanga": {
        "Nelspruit": ["Rob Ferreira Hospital", "Matikwana Hospital", "Themba Hospital"],
        "Witbank": ["Witbank Hospital", "Middelburg Hospital"],
        "Secunda": ["Secunda Hospital", "Evander Hospital"],
        "Standerton": ["Standerton Hospital", "Gert Sibande Hospital"]
      },
      "Northern Cape": {
        "Kimberley": ["Kimberley Hospital", "Robert Mangaliso Sobukwe Hospital", "Galeshewe Day Hospital"],
        "Upington": ["Upington Provincial Hospital", "Gordonia Hospital"],
        "Springbok": ["Springbok Hospital", "Namaqualand Hospital"]
      },
      "North West": {
        "Rustenburg": ["Job Shimankana Tabane Hospital", "Rustenburg Hospital"],
        "Potchefstroom": ["Potchefstroom Hospital", "Klerksdorp Hospital"],
        "Mafikeng": ["Mafikeng Provincial Hospital", "Bophelong Hospital"],
        "Klerksdorp": ["Tshepong Hospital", "Klerksdorp Hospital"]
      }
      },
      
      private: {
        "Gauteng": {
          "Johannesburg": ["Netcare Milpark Hospital", "Life Fourways Hospital", "Mediclinic Sandton", "Netcare Rosebank Hospital", "Life Wilgeheuwel Hospital", "Mediclinic Morningside", "Netcare Greenacres Hospital", "Life Eugene Marais Hospital"],
          "Pretoria": ["Netcare Jakaranda Hospital", "Life Groenkloof Hospital", "Mediclinic Muelmed", "Netcare Montana Hospital", "Life Wilgers Hospital", "Mediclinic Heart Hospital", "Netcare Femina Hospital", "Life The Renal Care Centre"],
          "Sandton": ["Mediclinic Sandton", "Netcare Rosebank Hospital", "Life Fourways Hospital"],
          "Centurion": ["Netcare Unitas Hospital", "Mediclinic Kloof Hospital"],
          "Germiston": ["Life Suikerbosrand Hospital", "Netcare Union Hospital"],
          "Benoni": ["Netcare Benoni Hospital", "Life Suikerbosrand Hospital"],
          "Roodepoort": ["Life Wilgeheuwel Hospital", "Netcare Krugersdorp Hospital"]
        },
        "Western Cape": {
          "Cape Town": ["Mediclinic Cape Town", "Netcare Christiaan Barnard Memorial Hospital", "Life Vincent Pallotti Hospital", "Mediclinic Panorama", "Life Kingsbury Hospital", "Netcare N1 City Hospital", "Mediclinic Durbanville", "Life Bay View Private Hospital"],
          "Stellenbosch": ["Mediclinic Stellenbosch", "Life Medi-Clinic Stellenbosch"],
          "Paarl": ["Mediclinic Paarl", "Life Anncron Hospital"],
          "George": ["Mediclinic George", "Life Garden Route Hospital"],
          "Somerset West": ["Mediclinic Vergelegen", "Life Helderberg Hospital"],
          "Hermanus": ["Mediclinic Hermanus", "Life Bay View Hospital"]
        },
        "KwaZulu-Natal": {
          "Durban": ["Netcare St Augustine's Hospital", "Life Entabeni Hospital", "Mediclinic Durban", "Netcare Umhlanga Hospital", "Life Westville Hospital", "Mediclinic Newcastle", "Netcare Parklands Hospital"],
          "Pietermaritzburg": ["Mediclinic Pietermaritzburg", "Life Hilton Hospital", "Netcare St Anne's Hospital"],
          "Newcastle": ["Mediclinic Newcastle", "Life Hilton Private Hospital"],
          "Richards Bay": ["Mediclinic Richards Bay", "Life Bay Hospital"],
          "Empangeni": ["Mediclinic Empangeni", "Life Empangeni Hospital"]
        },
        "Eastern Cape": {
          "Port Elizabeth": ["Netcare Greenacres Hospital", "Mediclinic Port Elizabeth", "Life St George's Hospital", "Netcare Cuyler Hospital"],
          "East London": ["Mediclinic East London", "Life St Dominic's Hospital", "Netcare St George's Hospital"],
          "Grahamstown": ["Mediclinic Grahamstown", "Life St Mary's Hospital"],
          "Uitenhage": ["Mediclinic Uitenhage", "Life Bay Hospital"]
        },
        "Free State": {
          "Bloemfontein": ["Mediclinic Bloemfontein", "Life Rosepark Hospital", "Netcare Universitas Hospital", "Life Bougainvilla Hospital"],
          "Welkom": ["Mediclinic Welkom", "Life Renal Care Centre"],
          "Kroonstad": ["Mediclinic Kroonstad", "Life Sasolburg Hospital"],
          "Bethlehem": ["Mediclinic Bethlehem", "Life Renal Care Centre"]
        },
        "Limpopo": {
          "Polokwane": ["Mediclinic Limpopo", "Life Groenkloof Hospital", "Netcare Pholoso Hospital"],
          "Tzaneen": ["Mediclinic Tzaneen", "Life Lowveld Hospital"],
          "Thohoyandou": ["Mediclinic Thohoyandou", "Life Renal Care Centre"],
          "Mokopane": ["Mediclinic Mokopane", "Life Groenkloof Hospital"]
        },
        "Mpumalanga": {
          "Nelspruit": ["Mediclinic Nelspruit", "Life Cosmos Hospital", "Netcare Pienaar Hospital"],
          "Witbank": ["Mediclinic Highveld", "Life Cosmos Hospital"],
          "Secunda": ["Mediclinic Secunda", "Life Cosmos Hospital"],
          "Middelburg": ["Mediclinic Middelburg", "Life Cosmos Hospital"]
        },
        "Northern Cape": {
          "Kimberley": ["Mediclinic Kimberley", "Life Griekwastad Hospital"],
          "Upington": ["Mediclinic Upington", "Life Griekwastad Hospital"],
          "Springbok": ["Mediclinic Springbok", "Life Northern Cape Hospital"]
        },
        "North West": {
          "Rustenburg": ["Mediclinic Rustenburg", "Life Peglerae Hospital", "Netcare Ferncrest Hospital"],
          "Potchefstroom": ["Mediclinic Potchefstroom", "Life Anncron Hospital"],
          "Klerksdorp": ["Mediclinic Klerksdorp", "Life Anncron Hospital"],
          "Mafikeng": ["Mediclinic Mafikeng", "Life Anncron Hospital"]
        }
      }
    }
  }
};
