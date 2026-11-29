import json
import random
from pathlib import Path

random.seed(2027)

COUNTRIES = [
    {"code": "ES", "name": "España", "flag": "🇪🇸"},
    {"code": "PE", "name": "Perú", "flag": "🇵🇪"},
    {"code": "AR", "name": "Argentina", "flag": "🇦🇷"},
    {"code": "BR", "name": "Brasil", "flag": "🇧🇷"},
    {"code": "FR", "name": "Francia", "flag": "🇫🇷"},
    {"code": "GB", "name": "Inglaterra", "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿"},
    {"code": "DE", "name": "Alemania", "flag": "🇩🇪"},
    {"code": "IT", "name": "Italia", "flag": "🇮🇹"},
    {"code": "PT", "name": "Portugal", "flag": "🇵🇹"},
    {"code": "CO", "name": "Colombia", "flag": "🇨🇴"},
    {"code": "UY", "name": "Uruguay", "flag": "🇺🇾"},
    {"code": "CL", "name": "Chile", "flag": "🇨🇱"},
    {"code": "MX", "name": "México", "flag": "🇲🇽"},
    {"code": "MA", "name": "Marruecos", "flag": "🇲🇦"},
    {"code": "NL", "name": "Países Bajos", "flag": "🇳🇱"},
    {"code": "BE", "name": "Bélgica", "flag": "🇧🇪"},
    {"code": "NO", "name": "Noruega", "flag": "🇳🇴"},
]

LEAGUES = [
    {"id": "es1", "name": "LaLiga EA Sports", "country": "España", "flag": "🇪🇸", "conf": "UEFA", "tier": 1},
    {"id": "es2", "name": "LaLiga Hypermotion", "country": "España", "flag": "🇪🇸", "conf": "UEFA", "tier": 2},
    {"id": "en1", "name": "Premier League", "country": "Inglaterra", "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "conf": "UEFA", "tier": 1},
    {"id": "it1", "name": "Serie A", "country": "Italia", "flag": "🇮🇹", "conf": "UEFA", "tier": 1},
    {"id": "de1", "name": "Bundesliga", "country": "Alemania", "flag": "🇩🇪", "conf": "UEFA", "tier": 1},
    {"id": "fr1", "name": "Ligue 1", "country": "Francia", "flag": "🇫🇷", "conf": "UEFA", "tier": 1},
    {"id": "pe1", "name": "Liga 1 Te Apuesto", "country": "Perú", "flag": "🇵🇪", "conf": "CONMEBOL", "tier": 1},
    {"id": "ar1", "name": "Liga Profesional", "country": "Argentina", "flag": "🇦🇷", "conf": "CONMEBOL", "tier": 1},
    {"id": "br1", "name": "Brasileirão Série A", "country": "Brasil", "flag": "🇧🇷", "conf": "CONMEBOL", "tier": 1},
]

FIRST_NAMES = ["Mateo","Lucas","Hugo","Diego","Carlos","Alejandro","Pablo","Adrián","Sergio","Daniel","Nicolás","Sebastián","Tomás","Joaquín","Gabriel","Thiago","Matías","Rodrigo","Bruno","Kevin"]
LAST_NAMES = ["García","López","Martínez","Sánchez","Pérez","Gómez","Rodríguez","Fernández","Torres","Ramírez","Flores","Silva","Costa","Santos","Rojas","Vargas","Castro","Mendoza","Morales","Ortega"]

def p(name, pos, age, ovr, pot, nat, contract=2029):
    val = round(max(0.15, ((ovr - 54) ** 1.7) * (0.16 if age <= 23 else 0.095)), 2)
    return {
        "name": name, "pos": pos, "age": age, "ovr": ovr, "pot": max(ovr, pot),
        "nat": nat, "value": val, "clause": round(val * 2.2, 2),
        "fitness": 96, "moral": 82, "goals": 0, "assists": 0,
        "yellows": 0, "suspended": 0, "injured": 0,
        "contract": contract, "transferListed": False, "loanListed": False
    }

def fill_squad(squad, base_ovr, nat):
    layout = ["POR","POR","DEF","DEF","DEF","DEF","DEF","DEF","MED","MED","MED","MED","MED","MED","DEL","DEL","DEL","DEL"]
    counts = {"POR":0,"DEF":0,"MED":0,"DEL":0}
    for pl in squad:
        counts[pl["pos"]] = counts.get(pl["pos"], 0) + 1
    res = list(squad)
    for pos in ["POR","DEF","MED","DEL"]:
        need = layout.count(pos) - counts[pos]
        for _ in range(max(0, need)):
            age = random.randint(19, 31)
            ovr = max(58, min(88, base_ovr + random.randint(-3, 2)))
            pot = max(ovr, min(90, ovr + (random.randint(4, 10) if age <= 22 else random.randint(0, 2))))
            name = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"
            contract = 2027 if random.random() < 0.2 else random.randint(2028, 2030)
            res.append(p(name, pos, age, ovr, pot, nat, contract))
    return res

# Import existing detailed clubs if needed, plus full 16-20 club lists per league
LEAGUE_TEAMS = {
    "es1": [
        ("rma","Real Madrid","RMA",175.0,96,86,"#f8fafc","#eab308"),
        ("fcb","FC Barcelona","FCB",135.0,94,85,"#2563eb","#dc2626"),
        ("atm","Atlético de Madrid","ATM",105.0,89,83,"#dc2626","#f8fafc"),
        ("ath","Athletic Club","ATH",45.0,84,80,"#ef4444","#f8fafc"),
        ("rso","Real Sociedad","RSO",42.0,82,79,"#0284c7","#f8fafc"),
        ("vil","Villarreal CF","VIL",38.0,80,79,"#eab308","#1e3a8a"),
        ("bet","Real Betis","BET",34.0,79,78,"#16a34a","#f8fafc"),
        ("gir","Girona FC","GIR",32.0,78,78,"#f43f5e","#f8fafc"),
        ("sev","Sevilla FC","SEV",30.0,79,77,"#e11d48","#f8fafc"),
        ("val","Valencia CF","VAL",26.0,77,76,"#f97316","#090d16"),
        ("osa","CA Osasuna","OSA",20.0,75,75,"#b91c1c","#1e3a8a"),
        ("cel","RC Celta","CEL",22.0,75,75,"#38bdf8","#f8fafc"),
        ("ray","Rayo Vallecano","RAY",16.0,73,74,"#f8fafc","#dc2626"),
        ("mal","RCD Mallorca","MAL",18.0,74,74,"#dc2626","#090d16"),
        ("get","Getafe CF","GET",17.0,73,74,"#1d4ed8","#f8fafc"),
        ("las","UD Las Palmas","LPA",14.0,72,73,"#facc15","#1d4ed8"),
        ("ala","Deportivo Alavés","ALA",15.0,72,73,"#1d4ed8","#f8fafc"),
        ("esp","RCD Espanyol","ESP",16.0,73,73,"#2563eb","#f8fafc"),
        ("leg","CD Leganés","LEG",13.0,71,72,"#3b82f6","#f8fafc"),
        ("vll","Real Valladolid","VLL",14.0,71,72,"#7c3aed","#f8fafc"),
    ],
    "es2": [
        ("zar","Real Zaragoza","ZAR",4.5,70,70,"#0284c7","#f8fafc"),
        ("ovi","Real Oviedo","OVI",4.2,69,70,"#1e40af","#f8fafc"),
        ("rac","Racing Santander","RAC",3.8,68,70,"#15803d","#f8fafc"),
        ("dep","RC Deportivo","DEP",3.5,68,69,"#2563eb","#f8fafc"),
        ("spo","Sporting Gijón","SPO",3.6,68,69,"#dc2626","#f8fafc"),
        ("lev","Levante UD","LEV",4.0,69,70,"#991b1b","#1e3a8a"),
        ("elc","Elche CF","ELC",3.8,68,69,"#16a34a","#f8fafc"),
        ("alm","UD Almería","ALM",5.0,70,70,"#ef4444","#f8fafc"),
        ("cad","Cádiz CF","CAD",4.2,69,69,"#eab308","#1e3a8a"),
        ("gra","Granada CF","GRA",4.5,69,70,"#e11d48","#f8fafc"),
        ("eib","SD Eibar","EIB",3.2,68,69,"#991b1b","#1d4ed8"),
        ("hue","SD Huesca","HUE",2.5,67,68,"#1e3a8a","#dc2626"),
        ("bur","Burgos CF","BUR",2.4,67,68,"#f8fafc","#090d16"),
        ("mir","CD Mirandés","MIR",2.0,66,68,"#dc2626","#090d16"),
        ("alb","Albacete BP","ALB",2.3,67,68,"#f8fafc","#090d16"),
        ("ten","CD Tenerife","TEN",2.8,67,68,"#1d4ed8","#f8fafc"),
        ("mlg","Málaga CF","MLG",3.0,68,68,"#0ea5e9","#f8fafc"),
        ("cor","Córdoba CF","COR",2.2,66,67,"#16a34a","#f8fafc"),
        ("cas","CD Castellón","CAS",2.1,66,67,"#090d16","#f8fafc"),
        ("eld","CD Eldense","ELD",1.8,65,66,"#1d4ed8","#dc2626"),
    ],
    "en1": [
        ("mci","Manchester City","MCI",180.0,95,86,"#38bdf8","#f8fafc"),
        ("ars","Arsenal","ARS",145.0,91,85,"#dc2626","#f8fafc"),
        ("liv","Liverpool","LIV",140.0,92,85,"#b91c1c","#f8fafc"),
        ("che","Chelsea","CHE",130.0,87,83,"#1d4ed8","#f8fafc"),
        ("mun","Manchester United","MUN",115.0,87,81,"#dc2626","#090d16"),
        ("tot","Tottenham Hotspur","TOT",90.0,84,81,"#f8fafc","#1e3a8a"),
        ("new","Newcastle United","NEW",85.0,83,81,"#090d16","#f8fafc"),
        ("avl","Aston Villa","AVL",75.0,82,80,"#7c2d12","#38bdf8"),
        ("bha","Brighton","BHA",55.0,79,78,"#0284c7","#f8fafc"),
        ("whu","West Ham","WHU",50.0,78,77,"#7c2d12","#38bdf8"),
        ("ful","Fulham","FUL",42.0,76,76,"#f8fafc","#090d16"),
        ("bre","Brentford","BRE",38.0,76,76,"#dc2626","#f8fafc"),
        ("bou","Bournemouth","BOU",36.0,75,76,"#dc2626","#090d16"),
        ("nfo","Nottingham Forest","NFO",40.0,76,76,"#dc2626","#f8fafc"),
        ("cry","Crystal Palace","CRY",35.0,75,75,"#1d4ed8","#dc2626"),
        ("eve","Everton","EVE",34.0,75,75,"#1d4ed8","#f8fafc"),
        ("wol","Wolverhampton","WOL",32.0,74,75,"#eab308","#090d16"),
        ("lei","Leicester City","LEI",28.0,73,74,"#1d4ed8","#f8fafc"),
        ("ips","Ipswich Town","IPS",24.0,72,73,"#1d4ed8","#f8fafc"),
        ("sou","Southampton","SOU",22.0,72,73,"#dc2626","#f8fafc"),
    ],
    "it1": [
        ("int","Inter de Milán","INT",95.0,90,84,"#1d4ed8","#090d16"),
        ("acm","AC Milan","ACM",80.0,88,82,"#dc2626","#090d16"),
        ("juv","Juventus","JUV",85.0,88,82,"#f8fafc","#090d16"),
        ("nap","SSC Napoli","NAP",75.0,85,81,"#0284c7","#f8fafc"),
        ("ata","Atalanta","ATA",65.0,83,81,"#1d4ed8","#090d16"),
        ("rom","AS Roma","ROM",55.0,81,79,"#991b1b","#eab308"),
        ("laz","SS Lazio","LAZ",48.0,80,79,"#38bdf8","#f8fafc"),
        ("fio","Fiorentina","FIO",42.0,78,78,"#7c3aed","#f8fafc"),
        ("bol","Bologna","BOL",38.0,77,77,"#991b1b","#1e3a8a"),
        ("tor","Torino","TOR",30.0,75,76,"#7c2d12","#f8fafc"),
        ("udi","Udinese","UDI",25.0,74,75,"#f8fafc","#090d16"),
        ("gen","Genoa","GEN",24.0,74,74,"#dc2626","#1e3a8a"),
        ("par","Parma","PAR",22.0,73,74,"#eab308","#1e3a8a"),
        ("com","Como 1907","COM",26.0,73,74,"#1d4ed8","#f8fafc"),
        ("emp","Empoli","EMP",18.0,72,73,"#2563eb","#f8fafc"),
        ("cag","Cagliari","CAG",19.0,72,73,"#991b1b","#1e3a8a"),
        ("ver","Hellas Verona","VER",18.0,72,72,"#eab308","#1e3a8a"),
        ("lec","US Lecce","LEC",17.0,71,72,"#eab308","#dc2626"),
        ("monz","AC Monza","MONZ",19.0,72,72,"#dc2626","#f8fafc"),
        ("ven","Venezia FC","VEN",16.0,71,71,"#f97316","#16a34a"),
    ],
    "de1": [
        ("bay","Bayern Múnich","BAY",155.0,94,85,"#dc2626","#f8fafc"),
        ("lev","Bayer Leverkusen","LEV",85.0,87,83,"#dc2626","#090d16"),
        ("bvb","Borussia Dortmund","BVB",75.0,86,82,"#eab308","#090d16"),
        ("rbl","RB Leipzig","RBL",70.0,84,81,"#f8fafc","#dc2626"),
        ("stu","VfB Stuttgart","STU",45.0,80,79,"#f8fafc","#dc2626"),
        ("sge","Eintracht Frankfurt","SGE",42.0,79,78,"#dc2626","#090d16"),
        ("scf","SC Freiburg","SCF",30.0,77,76,"#dc2626","#090d16"),
        ("wob","VfL Wolfsburg","WOB",34.0,76,76,"#16a34a","#f8fafc"),
        ("bmg","Borussia M'gladbach","BMG",28.0,75,75,"#f8fafc","#16a34a"),
        ("tsg","TSG Hoffenheim","TSG",26.0,75,75,"#1d4ed8","#f8fafc"),
        ("svw","Werder Bremen","SVW",24.0,74,75,"#16a34a","#f8fafc"),
        ("m05","Mainz 05","M05",22.0,74,74,"#dc2626","#f8fafc"),
        ("fca","FC Augsburg","FCA",20.0,73,74,"#dc2626","#16a34a"),
        ("fcu","Union Berlin","FCU",22.0,74,74,"#dc2626","#f8fafc"),
        ("hdh","1. FC Heidenheim","HDH",16.0,72,73,"#1e3a8a","#dc2626"),
        ("stp","FC St. Pauli","STP",15.0,71,72,"#7c2d12","#f8fafc"),
        ("boc1","VfL Bochum","BOC1",14.0,71,72,"#1d4ed8","#f8fafc"),
        ("kie","Holstein Kiel","KIE",12.0,70,71,"#1d4ed8","#dc2626"),
    ],
    "fr1": [
        ("psg","Paris Saint-Germain","PSG",170.0,92,85,"#1e3a8a","#dc2626"),
        ("mon","AS Mónaco","MON",55.0,82,80,"#dc2626","#f8fafc"),
        ("om","Olympique Marsella","OM",52.0,81,79,"#38bdf8","#f8fafc"),
        ("los","Lille OSC","LOS",44.0,80,79,"#dc2626","#1e3a8a"),
        ("ol","Olympique Lyon","OL",46.0,80,78,"#f8fafc","#1d4ed8"),
        ("nic","OGC Nice","NIC",36.0,78,77,"#dc2626","#090d16"),
        ("len","RC Lens","LEN",34.0,77,77,"#eab308","#dc2626"),
        ("ren","Stade Rennais","REN",35.0,77,76,"#dc2626","#090d16"),
        ("bre2","Stade Brestois","BRE2",24.0,75,75,"#dc2626","#f8fafc"),
        ("str","RC Strasbourg","STR",26.0,74,75,"#0284c7","#f8fafc"),
        ("rei","Stade de Reims","REI",22.0,74,74,"#dc2626","#f8fafc"),
        ("tou","Toulouse FC","TOU",20.0,73,74,"#7c3aed","#f8fafc"),
        ("fcn","FC Nantes","FCN",19.0,73,73,"#eab308","#16a34a"),
        ("aux","AJ Auxerre","AUX",16.0,72,73,"#2563eb","#f8fafc"),
        ("ang","Angers SCO","ANG",14.0,71,72,"#090d16","#f8fafc"),
        ("ste","AS Saint-Étienne","STE",18.0,72,72,"#16a34a","#f8fafc"),
        ("leh","Le Havre AC","LEH",14.0,71,71,"#38bdf8","#1e3a8a"),
        ("mtp","Montpellier HSC","MTP",16.0,72,72,"#f97316","#1e3a8a"),
    ],
    "pe1": [
        ("sba","Sport Boys","SBA",0.65,65,65,"#ec4899","#090d16"),
        ("uni","Universitario","UNI",2.4,74,71,"#fef3c7","#991b1b"),
        ("ali","Alianza Lima","ALI",2.5,74,71,"#1e3a8a","#f8fafc"),
        ("cri","Sporting Cristal","CRI",2.2,73,70,"#38bdf8","#f8fafc"),
        ("mel","FBC Melgar","MEL",1.8,71,69,"#dc2626","#090d16"),
        ("cie","Cienciano","CIE",1.2,69,67,"#dc2626","#f8fafc"),
        ("cus","Cusco FC","CUS",1.1,68,67,"#eab308","#090d16"),
        ("adt","ADT Tarma","ADT",0.9,67,66,"#38bdf8","#f8fafc"),
        ("gar","Deportivo Garcilaso","GAR",0.95,67,66,"#0284c7","#f8fafc"),
        ("gra2","Atlético Grau","GRA2",0.85,66,66,"#f8fafc","#eab308"),
        ("shu","Sport Huancayo","SHU",0.9,67,66,"#dc2626","#16a34a"),
        ("ucv","César Vallejo","UCV",1.1,67,66,"#f97316","#1e3a8a"),
        ("man","Carlos A. Mannucci","MAN",0.75,65,65,"#1d4ed8","#dc2626"),
        ("utc","UTC Cajamarca","UTC",0.7,65,65,"#eab308","#1e3a8a"),
        ("aal","Alianza Atlético","AAL",0.65,64,64,"#f8fafc","#1d4ed8"),
        ("chk","Los Chankas","CHK",0.6,64,64,"#991b1b","#f8fafc"),
    ],
    "ar1": [
        ("riv","River Plate","RIV",24.0,84,78,"#f8fafc","#dc2626"),
        ("boc","Boca Juniors","BOC",22.0,84,77,"#1e3a8a","#eab308"),
        ("rac2","Racing Club","RAC2",16.0,80,76,"#38bdf8","#f8fafc"),
        ("ind","Independiente","IND",12.0,78,74,"#dc2626","#f8fafc"),
        ("slo","San Lorenzo","SLO",10.0,76,73,"#1e3a8a","#dc2626"),
        ("vel","Vélez Sarsfield","VEL",14.0,78,75,"#1d4ed8","#f8fafc"),
        ("est","Estudiantes LP","EST",13.0,78,75,"#dc2626","#f8fafc"),
        ("tal","Talleres","TAL",14.0,78,75,"#1e3a8a","#f8fafc"),
        ("hur","Huracán","HUR",8.5,74,73,"#f8fafc","#dc2626"),
        ("lan","Lanús","LAN",9.0,75,73,"#7c2d12","#f8fafc"),
        ("arg","Argentinos Juniors","ARG",9.5,75,73,"#dc2626","#f8fafc"),
        ("def","Defensa y Justicia","DEF",8.0,74,72,"#16a34a","#eab308"),
        ("ros","Rosario Central","ROS",10.0,75,73,"#eab308","#1e3a8a"),
        ("nob","Newell's Old Boys","NOB",9.0,74,72,"#dc2626","#090d16"),
        ("bel","Belgrano","BEL",7.5,73,72,"#38bdf8","#f8fafc"),
        ("god","Godoy Cruz","GOD",8.0,74,72,"#1d4ed8","#f8fafc"),
        ("uni2","Unión Santa Fe","UNI2",6.5,72,71,"#dc2626","#f8fafc"),
        ("pla","Platense","PLA",6.0,71,71,"#7c2d12","#f8fafc"),
        ("ban","Banfield","BAN",6.0,71,71,"#16a34a","#f8fafc"),
        ("tig","Tigre","TIG",6.5,71,71,"#1d4ed8","#dc2626"),
    ],
    "br1": [
        ("fla","Flamengo","FLA",28.0,85,79,"#dc2626","#090d16"),
        ("pal","Palmeiras","PAL",26.0,85,79,"#15803d","#f8fafc"),
        ("bot","Botafogo","BOT",24.0,83,78,"#090d16","#f8fafc"),
        ("spa","São Paulo","SPA",20.0,82,77,"#dc2626","#090d16"),
        ("cam","Atlético Mineiro","CAM",21.0,82,77,"#090d16","#f8fafc"),
        ("flu","Fluminense","FLU",18.0,80,76,"#991b1b","#15803d"),
        ("int2","Internacional","INT2",19.0,81,77,"#dc2626","#f8fafc"),
        ("cor2","Corinthians","COR2",20.0,81,76,"#f8fafc","#090d16"),
        ("gre","Grêmio","GRE",17.0,79,76,"#0284c7","#090d16"),
        ("cru","Cruzeiro","CRU",18.0,79,76,"#1d4ed8","#f8fafc"),
        ("bah","Bahia","BAH",16.0,78,75,"#1d4ed8","#dc2626"),
        ("for","Fortaleza","FOR",15.0,78,76,"#1d4ed8","#dc2626"),
        ("vas","Vasco da Gama","VAS",14.0,76,74,"#090d16","#f8fafc"),
        ("san","Santos FC","SAN",16.0,77,75,"#f8fafc","#090d16"),
        ("rbb","RB Bragantino","RBB",14.0,76,74,"#f8fafc","#dc2626"),
        ("cap","Athletico-PR","CAP",14.0,76,74,"#dc2626","#090d16"),
        ("vit","EC Vitória","VIT",10.0,73,72,"#dc2626","#090d16"),
        ("juv2","Juventude","JUV2",9.0,72,71,"#16a34a","#f8fafc"),
        ("cea","Ceará SC","CEA",9.5,72,71,"#090d16","#f8fafc"),
        ("spt","Sport Recife","SPT",9.5,72,71,"#dc2626","#090d16"),
    ]
}

# Plantillas nominales reales para clubes clave (Sport Boys, Barça, Madrid, etc.)
STAR_SQUADS = {
    "rma": [
        p("Thibaut Courtois","POR",34,89,89,"BE"), p("Andriy Lunin","POR",27,82,84,"UA"),
        p("Trent Alexander-Arnold","DEF",28,86,87,"GB"), p("Éder Militão","DEF",28,86,87,"BR"), p("Antonio Rüdiger","DEF",33,86,86,"DE"), p("Ferland Mendy","DEF",31,82,82,"FR"), p("Dean Huijsen","DEF",21,81,88,"ES"), p("Fran García","DEF",27,78,79,"ES"),
        p("Federico Valverde","MED",28,89,89,"UY"), p("Jude Bellingham","MED",23,91,94,"GB"), p("Aurélien Tchouaméni","MED",26,85,87,"FR"), p("Eduardo Camavinga","MED",24,84,88,"FR"), p("Arda Güler","MED",21,83,90,"TR"),
        p("Kylian Mbappé","DEL",27,91,92,"FR"), p("Vinícius Júnior","DEL",26,91,92,"BR"), p("Rodrygo","DEL",25,86,88,"BR"), p("Endrick","DEL",20,81,90,"BR"), p("Brahim Díaz","DEL",27,82,83,"MA")
    ],
    "fcb": [
        p("Marc-André ter Stegen","POR",34,87,87,"DE"), p("Iñaki Peña","POR",27,78,79,"ES"),
        p("Jules Koundé","DEF",28,86,87,"FR"), p("Pau Cubarsí","DEF",19,84,91,"ES"), p("Ronald Araújo","DEF",27,85,87,"UY"), p("Alejandro Balde","DEF",23,83,88,"ES"), p("Iñigo Martínez","DEF",35,80,80,"ES"), p("Eric García","DEF",25,79,81,"ES"),
        p("Pedri González","MED",24,89,92,"ES"), p("Gavi Páez","MED",22,85,90,"ES"), p("Frenkie de Jong","MED",29,86,86,"NL"), p("Dani Olmo","MED",28,85,86,"ES"), p("Marc Casadó","MED",23,81,86,"ES"), p("Fermín López","MED",23,81,86,"ES"),
        p("Lamine Yamal","DEL",19,89,95,"ES"), p("Raphinha","DEL",29,87,87,"BR"), p("Robert Lewandowski","DEL",38,85,85,"PL"), p("Ferran Torres","DEL",26,81,82,"ES")
    ],
    "sba": [
        p("Steven Rivadeneyra","POR",32,67,67,"PE"), p("Emile Franco","POR",26,62,66,"PE"),
        p("Renzo Salazar","DEF",27,65,67,"PE"), p("Christian Ramos","DEF",38,65,65,"PE"), p("Maximiliano Amondarain","DEF",33,66,66,"UY"), p("Cristian Carbajal","DEF",27,65,67,"PE"), p("Werner Schuler","DEF",36,64,64,"PE"),
        p("Juan Morales","MED",37,65,65,"PE"), p("Jesús Barco","MED",29,67,68,"PE"), p("Jorge Ríos","MED",26,66,69,"PE"), p("Brandon Palacios","MED",28,66,67,"PE"), p("Gilmar Paredes","MED",23,64,72,"PE"),
        p("Pablo Bueno","DEL",36,67,67,"AR"), p("Fabrizio Roca","DEL",24,66,73,"PE"), p("Cristian Techera","DEL",34,66,66,"UY"), p("Víctor Flores","DEL",20,61,75,"PE")
    ]
}

NAT_BY_LEAGUE = {"es1":"ES","es2":"ES","en1":"GB","it1":"IT","de1":"DE","fr1":"FR","pe1":"PE","ar1":"AR","br1":"BR"}

def main():
    clubs = []
    for lg_id, team_list in LEAGUE_TEAMS.items():
        nat = NAT_BY_LEAGUE[lg_id]
        for cid, name, short, budget, prestige, base_ovr, c1, c2 in team_list:
            base_sq = STAR_SQUADS.get(cid, [])
            full_sq = fill_squad(base_sq, base_ovr, nat)
            clubs.append({
                "id": cid, "name": name, "short": short, "league": lg_id,
                "budget": budget, "prestige": prestige, "color": c1, "color2": c2,
                "squad": full_sq
            })

    out = Path(r"C:\Proyectos\Webs_Imperio\futboldeoro\career_db.js")
    data = {"COUNTRIES": COUNTRIES, "LEAGUES": LEAGUES, "CLUBS": clubs}
    out.write_text(f"// career_db.js — 9 ligas completas (16-20 clubes/liga, Temporada 2026/2027)\nwindow.CareerDB = {json.dumps(data, ensure_ascii=False)};\n", encoding="utf-8")
    for lg in LEAGUES:
        cnt = sum(1 for c in clubs if c["league"] == lg["id"])
        print(f"- {lg['name']} ({lg['id']}): {cnt} equipos")
    print(f"Total clubes: {len(clubs)}")

if __name__ == "__main__":
    main()
