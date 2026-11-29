import json
import random
from pathlib import Path

random.seed(20275)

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
    {"code": "NL", "name": "Países Bajos", "flag": "🇳🇱"},
    {"code": "TR", "name": "Turquía", "flag": "🇹🇷"},
    {"code": "SC", "name": "Escocia", "flag": "🏴󠁧󠁢󠁳󠁣󠁴󠁿"},
    {"code": "CO", "name": "Colombia", "flag": "🇨🇴"},
    {"code": "CL", "name": "Chile", "flag": "🇨🇱"},
    {"code": "EC", "name": "Ecuador", "flag": "🇪🇨"},
    {"code": "US", "name": "Estados Unidos", "flag": "🇺🇸"},
    {"code": "MX", "name": "México", "flag": "🇲🇽"},
    {"code": "SA", "name": "Arabia Saudí", "flag": "🇸🇦"},
    {"code": "JP", "name": "Japón", "flag": "🇯🇵"},
    {"code": "KR", "name": "Corea del Sur", "flag": "🇰🇷"},
    {"code": "EG", "name": "Egipto", "flag": "🇪🇬"},
    {"code": "MA", "name": "Marruecos", "flag": "🇲🇦"},
]

LEAGUES = [
    # Europa (11)
    {"id": "es1", "name": "LaLiga EA Sports", "country": "España", "flag": "🇪🇸", "conf": "UEFA", "count": 20, "nat": "ES", "ovr": 78, "bud": 45.0},
    {"id": "es2", "name": "LaLiga Hypermotion", "country": "España", "flag": "🇪🇸", "conf": "UEFA", "count": 20, "nat": "ES", "ovr": 68, "bud": 3.2},
    {"id": "en1", "name": "Premier League", "country": "Inglaterra", "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "conf": "UEFA", "count": 20, "nat": "GB", "ovr": 79, "bud": 65.0},
    {"id": "en2", "name": "EFL Championship", "country": "Inglaterra", "flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "conf": "UEFA", "count": 16, "nat": "GB", "ovr": 71, "bud": 9.0},
    {"id": "it1", "name": "Serie A", "country": "Italia", "flag": "🇮🇹", "conf": "UEFA", "count": 20, "nat": "IT", "ovr": 77, "bud": 38.0},
    {"id": "de1", "name": "Bundesliga", "country": "Alemania", "flag": "🇩🇪", "conf": "UEFA", "count": 18, "nat": "DE", "ovr": 77, "bud": 42.0},
    {"id": "fr1", "name": "Ligue 1", "country": "Francia", "flag": "🇫🇷", "conf": "UEFA", "count": 18, "nat": "FR", "ovr": 76, "bud": 35.0},
    {"id": "pt1", "name": "Liga Portugal", "country": "Portugal", "flag": "🇵🇹", "conf": "UEFA", "count": 16, "nat": "PT", "ovr": 74, "bud": 18.0},
    {"id": "nl1", "name": "Eredivisie", "country": "Países Bajos", "flag": "🇳🇱", "conf": "UEFA", "count": 16, "nat": "NL", "ovr": 73, "bud": 16.0},
    {"id": "tr1", "name": "Süper Lig", "country": "Turquía", "flag": "🇹🇷", "conf": "UEFA", "count": 16, "nat": "TR", "ovr": 73, "bud": 15.0},
    {"id": "sc1", "name": "Scottish Premiership", "country": "Escocia", "flag": "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "conf": "UEFA", "count": 12, "nat": "SC", "ovr": 70, "bud": 6.0},
    # Sudamérica (6)
    {"id": "pe1", "name": "Liga 1 Te Apuesto", "country": "Perú", "flag": "🇵🇪", "conf": "CONMEBOL", "count": 16, "nat": "PE", "ovr": 67, "bud": 1.1},
    {"id": "ar1", "name": "Liga Profesional", "country": "Argentina", "flag": "🇦🇷", "conf": "CONMEBOL", "count": 20, "nat": "AR", "ovr": 74, "bud": 12.0},
    {"id": "br1", "name": "Brasileirão Série A", "country": "Brasil", "flag": "🇧🇷", "conf": "CONMEBOL", "count": 20, "nat": "BR", "ovr": 76, "bud": 16.0},
    {"id": "co1", "name": "Liga BetPlay", "country": "Colombia", "flag": "🇨🇴", "conf": "CONMEBOL", "count": 16, "nat": "CO", "ovr": 70, "bud": 3.5},
    {"id": "cl1", "name": "Primera División Chile", "country": "Chile", "flag": "🇨🇱", "conf": "CONMEBOL", "count": 16, "nat": "CL", "ovr": 69, "bud": 3.0},
    {"id": "ec1", "name": "LigaPro Ecuador", "country": "Ecuador", "flag": "🇪🇨", "conf": "CONMEBOL", "count": 16, "nat": "EC", "ovr": 70, "bud": 3.2},
    # Norteamérica (2)
    {"id": "us1", "name": "MLS", "country": "Estados Unidos", "flag": "🇺🇸", "conf": "CONCACAF", "count": 18, "nat": "US", "ovr": 72, "bud": 14.0},
    {"id": "mx1", "name": "Liga MX", "country": "México", "flag": "🇲🇽", "conf": "CONCACAF", "count": 18, "nat": "MX", "ovr": 73, "bud": 16.0},
    # Asia (3)
    {"id": "sa1", "name": "Saudi Pro League", "country": "Arabia Saudí", "flag": "🇸🇦", "conf": "AFC", "count": 16, "nat": "SA", "ovr": 75, "bud": 45.0},
    {"id": "jp1", "name": "J1 League", "country": "Japón", "flag": "🇯🇵", "conf": "AFC", "count": 16, "nat": "JP", "ovr": 70, "bud": 5.0},
    {"id": "kr1", "name": "K League 1", "country": "Corea del Sur", "flag": "🇰🇷", "conf": "AFC", "count": 12, "nat": "KR", "ovr": 69, "bud": 4.0},
    # África (2)
    {"id": "eg1", "name": "Egyptian Premier League", "country": "Egipto", "flag": "🇪🇬", "conf": "CAF", "count": 14, "nat": "EG", "ovr": 69, "bud": 3.5},
    {"id": "ma1", "name": "Botola Pro", "country": "Marruecos", "flag": "🇲🇦", "conf": "CAF", "count": 14, "nat": "MA", "ovr": 68, "bud": 2.8},
]

NAMED_CLUBS = {
    "es1": ["Real Madrid","FC Barcelona","Atlético de Madrid","Athletic Club","Real Sociedad","Villarreal CF","Real Betis","Girona FC","Sevilla FC","Valencia CF","CA Osasuna","RC Celta","Rayo Vallecano","RCD Mallorca","Getafe CF","UD Las Palmas","Deportivo Alavés","RCD Espanyol","CD Leganés","Real Valladolid"],
    "es2": ["Real Zaragoza","Real Oviedo","Racing Santander","RC Deportivo","Sporting Gijón","Levante UD","Elche CF","UD Almería","Cádiz CF","Granada CF","SD Eibar","SD Huesca","Burgos CF","CD Mirandés","Albacete BP","CD Tenerife","Málaga CF","Córdoba CF","CD Castellón","CD Eldense"],
    "en1": ["Manchester City","Arsenal","Liverpool","Chelsea","Manchester United","Tottenham Hotspur","Newcastle United","Aston Villa","Brighton","West Ham","Fulham","Brentford","Bournemouth","Nottingham Forest","Crystal Palace","Everton","Wolverhampton","Leicester City","Ipswich Town","Southampton"],
    "en2": ["Leeds United","Burnley","Sheffield United","Sunderland","Middlesbrough","West Bromwich","Norwich City","Coventry City","Watford","Blackburn Rovers","Bristol City","Millwall","Swansea City","Stoke City","QPR","Hull City"],
    "it1": ["Inter de Milán","AC Milan","Juventus","SSC Napoli","Atalanta","AS Roma","SS Lazio","Fiorentina","Bologna","Torino","Udinese","Genoa","Parma","Como 1907","Empoli","Cagliari","Hellas Verona","US Lecce","AC Monza","Venezia FC"],
    "de1": ["Bayern Múnich","Bayer Leverkusen","Borussia Dortmund","RB Leipzig","VfB Stuttgart","Eintracht Frankfurt","SC Freiburg","VfL Wolfsburg","Borussia M'gladbach","TSG Hoffenheim","Werder Bremen","Mainz 05","FC Augsburg","Union Berlin","1. FC Heidenheim","FC St. Pauli","VfL Bochum","Holstein Kiel"],
    "fr1": ["Paris Saint-Germain","AS Mónaco","Olympique Marsella","Lille OSC","Olympique Lyon","OGC Nice","RC Lens","Stade Rennais","Stade Brestois","RC Strasbourg","Stade de Reims","Toulouse FC","FC Nantes","AJ Auxerre","Angers SCO","AS Saint-Étienne","Le Havre AC","Montpellier HSC"],
    "pt1": ["Sporting CP","SL Benfica","FC Porto","SC Braga","Vitória SC","FC Famalicão","Casa Pia","Moreirense","Rio Ave","Gil Vicente","Estoril Praia","Boavista","Santa Clara","Arouca","Farense","Nacional"],
    "nl1": ["PSV Eindhoven","Ajax","Feyenoord","AZ Alkmaar","FC Twente","FC Utrecht","Go Ahead Eagles","NEC Nijmegen","SC Heerenveen","Sparta Rotterdam","Fortuna Sittard","PEC Zwolle","NAC Breda","Heracles Almelo","Willem II","FC Groningen"],
    "tr1": ["Galatasaray","Fenerbahçe","Beşiktaş","Trabzonspor","Başakşehir","Samsunspor","Eyüpspor","Göztepe","Kasımpaşa","Antalyaspor","Konyaspor","Çaykur Rizespor","Sivasspor","Alanyaspor","Gaziantep FK","Kayserispor"],
    "sc1": ["Celtic","Rangers","Aberdeen","Hearts","Hibernian","Dundee United","Motherwell","St. Mirren","Kilmarnock","Ross County","Dundee FC","St. Johnstone"],
    "pe1": ["Sport Boys","Universitario","Alianza Lima","Sporting Cristal","FBC Melgar","Cienciano","Cusco FC","ADT Tarma","Deportivo Garcilaso","Atlético Grau","Sport Huancayo","César Vallejo","Carlos A. Mannucci","UTC Cajamarca","Alianza Atlético","Los Chankas"],
    "ar1": ["River Plate","Boca Juniors","Racing Club","Independiente","San Lorenzo","Vélez Sarsfield","Estudiantes LP","Talleres","Huracán","Lanús","Argentinos Juniors","Defensa y Justicia","Rosario Central","Newell's Old Boys","Belgrano","Godoy Cruz","Unión Santa Fe","Platense","Banfield","Tigre"],
    "br1": ["Flamengo","Palmeiras","Botafogo","São Paulo","Atlético Mineiro","Fluminense","Internacional","Corinthians","Grêmio","Cruzeiro","Bahia","Fortaleza","Vasco da Gama","Santos FC","RB Bragantino","Athletico-PR","EC Vitória","Juventude","Ceará SC","Sport Recife"],
    "co1": ["Atlético Nacional","Millonarios","América de Cali","Junior","Independiente Santa Fe","Deportes Tolima","Once Caldas","Independiente Medellín","Deportivo Cali","Atlético Bucaramanga","Deportivo Pereira","Águilas Doradas","La Equidad","Deportivo Pasto","Alianza FC","Fortaleza CEIF"],
    "cl1": ["Colo-Colo","Universidad de Chile","Universidad Católica","Palestino","Unión Española","Coquimbo Unido","Everton","Huachipato","Audax Italiano","Ñublense","O'Higgins","Cobresal","Deportes Iquique","Unión La Calera","Deportes La Serena","Deportes Limache"],
    "ec1": ["Independiente del Valle","LDU Quito","Barcelona SC","Emelec","Universidad Católica","Aucas","El Nacional","Orense","Delfín","Mushuc Runa","Deportivo Cuenca","Macará","Técnico Universitario","Libertad FC","Manta FC","Vinotinto FC"],
    "us1": ["Inter Miami","LAFC","LA Galaxy","Columbus Crew","FC Cincinnati","Seattle Sounders","New York Red Bulls","Atlanta United","Orlando City","Philadelphia Union","Houston Dynamo","Real Salt Lake","Minnesota United","Colorado Rapids","Portland Timbers","Vancouver Whitecaps","Austin FC","Charlotte FC"],
    "mx1": ["Club América","Cruz Azul","Chivas Guadalajara","Tigres UANL","CF Monterrey","Toluca","Pumas UNAM","Pachuca","Club León","Atlas","Santos Laguna","Tijuana","Necaxa","Atlético San Luis","Querétaro","Mazatlán","Puebla","FC Juárez"],
    "sa1": ["Al-Hilal","Al-Nassr","Al-Ittihad","Al-Ahli","Al-Qadsiah","Al-Shabab","Al-Ettifaq","Al-Taawoun","Al-Fateh","Al-Riyadh","Damac","Al-Khaleej","Al-Fayha","Al-Raed","Al-Wehda","Al-Okhdood"],
    "jp1": ["Vissel Kobe","Sanfrecce Hiroshima","Machida Zelvia","Gamba Osaka","Kashima Antlers","Tokyo Verdy","FC Tokyo","Kawasaki Frontale","Yokohama F. Marinos","Urawa Red Diamonds","Cerezo Osaka","Nagoya Grampus","Avispa Fukuoka","Kashiwa Reysol","Albirex Niigata","Shonan Bellmare"],
    "kr1": ["Ulsan HD","Gangwon FC","Gimcheon Sangmu","FC Seoul","Suwon FC","Pohang Steelers","Jeju United","Daejeon Hana","Gwangju FC","Jeonbuk Hyundai","Daegu FC","FC Anyang"],
    "eg1": ["Al Ahly","Pyramids FC","Zamalek","Al Masry","Modern Sport","Ceramica Cleopatra","ENPPI","Smouha","ZED FC","Al Ittihad","El Gouna","Ismaily","Pharco","National Bank"],
    "ma1": ["RS Berkane","AS FAR","Wydad AC","Raja CA","FUS Rabat","MAS Fès","Olympic Safi","Hassania Agadir","Ittihad Tanger","Difaa El Jadida","CODM Meknès","UTS Rabat","Chabab Mohammédia","Moghreb Tétouan"],
}

FIRST = ["Mateo","Lucas","Hugo","Diego","Carlos","Alejandro","Pablo","Adrián","Sergio","Daniel","Nicolás","Sebastián","Tomás","Joaquín","Gabriel","Thiago","Matías","Rodrigo","Bruno","Kevin","Liam","Noah","Leo","Yuki","Tariq","Omar"]
LAST = ["García","López","Martínez","Sánchez","Pérez","Gómez","Rodríguez","Fernández","Torres","Ramírez","Flores","Silva","Costa","Santos","Rojas","Vargas","Castro","Mendoza","Morales","Ortega","Silva","Al-Mansoor","Tanaka","Kim","Hassan"]

def make_player(pos, base_ovr, nat):
    age = random.randint(18, 33)
    ovr = max(58, min(91, base_ovr + random.randint(-4, 4)))
    pot = max(ovr, min(94, ovr + (random.randint(4, 11) if age <= 22 else random.randint(0, 2))))
    val = round(max(0.15, ((ovr - 54) ** 1.7) * (0.16 if age <= 23 else 0.095)), 2)
    return {
        "name": f"{random.choice(FIRST)} {random.choice(LAST)}",
        "pos": pos, "age": age, "ovr": ovr, "pot": pot, "nat": nat,
        "value": val, "clause": round(val * 2.2, 2),
        "fitness": 96, "moral": random.randint(72, 92),
        "moralReason": "Contento con su rol", "goals": 0, "assists": 0,
        "yellows": 0, "suspended": 0, "injured": 0,
        "contract": random.choice([2027, 2028, 2029, 2030])
    }

def main():
    clubs = []
    total_players = 0
    layout = ["POR","POR","DEF","DEF","DEF","DEF","DEF","DEF","MED","MED","MED","MED","MED","MED","DEL","DEL","DEL","DEL"]
    for lg in LEAGUES:
        names = NAMED_CLUBS[lg["id"]]
        for idx, cname in enumerate(names):
            cid = f"{lg['id']}_{idx+1}"
            if cname == "Sport Boys": cid = "sba"
            elif cname == "Real Madrid": cid = "rma"
            elif cname == "FC Barcelona": cid = "fcb"
            tier_boost = 5 if idx < 3 else (2 if idx < 6 else -1)
            base_ovr = lg["ovr"] + tier_boost
            bud = round(max(0.45, lg["bud"] * (2.2 if idx < 3 else (1.1 if idx < 7 else 0.6))), 2)
            if cid == "sba": bud = 0.65
            sq = [make_player(pos, base_ovr, lg["nat"]) for pos in layout]
            total_players += len(sq)
            clubs.append({
                "id": cid, "name": cname, "short": cname[:3].upper(),
                "league": lg["id"], "budget": bud,
                "prestige": min(96, base_ovr + 6),
                "color": "#7c3aed" if idx % 2 == 0 else "#06b6d4",
                "color2": "#f8fafc",
                "squad": sq
            })

    out = Path(r"C:\Proyectos\Webs_Imperio\futboldeoro\career_db.js")
    data = {"COUNTRIES": COUNTRIES, "LEAGUES": LEAGUES, "CLUBS": clubs}
    out.write_text(f"// career_db.js — 24 ligas (5 continentes, 2026/2027)\nwindow.CareerDB = {json.dumps(data, ensure_ascii=False)};\n", encoding="utf-8")
    print(f"Ligas: {len(LEAGUES)} | Clubes: {len(clubs)} | Jugadores: {total_players}")
    for lg in LEAGUES:
        c = sum(1 for x in clubs if x["league"] == lg["id"])
        print(f"- {lg['name']}: {c} clubes")

if __name__ == "__main__":
    main()
