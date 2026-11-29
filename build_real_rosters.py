import json
from pathlib import Path

# build_real_rosters.py — Compila base de datos real 2026/2027 (9 ligas) para career_db.js
# Sin jugadores retirados ni inventados genéricos. Escala EA FC 27.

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

def p(name, pos, age, ovr, pot, nat):
    val = round(max(0.15, ((ovr - 54) ** 1.7) * (0.16 if age <= 23 else 0.095)), 2)
    return {
        "name": name, "pos": pos, "age": age, "ovr": ovr, "pot": max(ovr, pot),
        "nat": nat, "value": val, "clause": round(val * 2.2, 2),
        "fitness": 96, "moral": 82, "goals": 0, "assists": 0,
        "yellows": 0, "suspended": 0, "injured": 0,
        "contract": 2029
    }

# Plantillas reales 2026/2027 (titulares + suplentes clave)
REAL_CLUBS = [
    # --- ESPAÑA 1ª ---
    {"id": "rma", "name": "Real Madrid", "short": "RMA", "league": "es1", "budget": 175.0, "prestige": 96, "color": "#f8fafc", "color2": "#eab308", "squad": [
        p("Thibaut Courtois","POR",34,89,89,"BE"), p("Andriy Lunin","POR",27,82,84,"UA"),
        p("Trent Alexander-Arnold","DEF",28,86,87,"GB"), p("Éder Militão","DEF",28,86,87,"BR"), p("Antonio Rüdiger","DEF",33,86,86,"DE"), p("Ferland Mendy","DEF",31,82,82,"FR"), p("Dean Huijsen","DEF",21,81,88,"ES"), p("Fran García","DEF",27,78,79,"ES"),
        p("Federico Valverde","MED",28,89,89,"UY"), p("Jude Bellingham","MED",23,91,94,"GB"), p("Aurélien Tchouaméni","MED",26,85,87,"FR"), p("Eduardo Camavinga","MED",24,84,88,"FR"), p("Arda Güler","MED",21,83,90,"TR"),
        p("Kylian Mbappé","DEL",27,91,92,"FR"), p("Vinícius Júnior","DEL",26,91,92,"BR"), p("Rodrygo","DEL",25,86,88,"BR"), p("Endrick","DEL",20,81,90,"BR"), p("Brahim Díaz","DEL",27,82,83,"MA")
    ]},
    {"id": "fcb", "name": "FC Barcelona", "short": "FCB", "league": "es1", "budget": 135.0, "prestige": 94, "color": "#2563eb", "color2": "#dc2626", "squad": [
        p("Marc-André ter Stegen","POR",34,87,87,"DE"), p("Iñaki Peña","POR",27,78,79,"ES"),
        p("Jules Koundé","DEF",28,86,87,"FR"), p("Pau Cubarsí","DEF",19,84,91,"ES"), p("Ronald Araújo","DEF",27,85,87,"UY"), p("Alejandro Balde","DEF",23,83,88,"ES"), p("Iñigo Martínez","DEF",35,80,80,"ES"), p("Eric García","DEF",25,79,81,"ES"),
        p("Pedri González","MED",24,89,92,"ES"), p("Gavi Páez","MED",22,85,90,"ES"), p("Frenkie de Jong","MED",29,86,86,"NL"), p("Dani Olmo","MED",28,85,86,"ES"), p("Marc Casadó","MED",23,81,86,"ES"), p("Fermín López","MED",23,81,86,"ES"),
        p("Lamine Yamal","DEL",19,89,95,"ES"), p("Raphinha","DEL",29,87,87,"BR"), p("Robert Lewandowski","DEL",38,85,85,"PL"), p("Ferran Torres","DEL",26,81,82,"ES")
    ]},
    {"id": "atm", "name": "Atlético de Madrid", "short": "ATM", "league": "es1", "budget": 105.0, "prestige": 89, "color": "#dc2626", "color2": "#f8fafc", "squad": [
        p("Jan Oblak","POR",33,87,87,"SI"), p("Juan Musso","POR",32,78,78,"AR"),
        p("Nahuel Molina","DEF",28,80,81,"AR"), p("Robin Le Normand","DEF",30,83,83,"ES"), p("José María Giménez","DEF",31,83,83,"UY"), p("Reinildo Mandava","DEF",32,79,79,"MZ"), p("Javi Galán","DEF",32,78,78,"ES"),
        p("Rodrigo De Paul","MED",32,83,83,"AR"), p("Pablo Barrios","MED",23,82,88,"ES"), p("Conor Gallagher","MED",26,82,84,"GB"), p("Koke Resurrección","MED",34,80,80,"ES"), p("Álex Baena","MED",25,83,86,"ES"),
        p("Julián Álvarez","DEL",26,87,90,"AR"), p("Antoine Griezmann","DEL",35,85,85,"FR"), p("Alexander Sørloth","DEL",30,82,82,"NO"), p("Giuliano Simeone","DEL",23,79,84,"AR")
    ]},
    {"id": "ath", "name": "Athletic Club", "short": "ATH", "league": "es1", "budget": 45.0, "prestige": 84, "color": "#ef4444", "color2": "#f8fafc", "squad": [
        p("Unai Simón","POR",29,84,85,"ES"), p("Julen Agirrezabala","POR",25,78,82,"ES"),
        p("Óscar de Marcos","DEF",37,77,77,"ES"), p("Dani Vivian","DEF",27,83,85,"ES"), p("Aitor Paredes","DEF",26,80,82,"ES"), p("Yuri Berchiche","DEF",36,77,77,"ES"),
        p("Oihan Sancet","MED",26,84,87,"ES"), p("Mikel Jauregizar","MED",23,79,85,"ES"), p("Beñat Prados","MED",25,79,82,"ES"), p("Iñigo Ruiz de Galarreta","MED",33,79,79,"ES"),
        p("Nico Williams","DEL",24,86,91,"ES"), p("Iñaki Williams","DEL",32,82,82,"GH"), p("Gorka Guruzeta","DEL",30,79,79,"ES"), p("Álex Berenguer","DEL",31,79,79,"ES")
    ]},
    {"id": "rso", "name": "Real Sociedad", "short": "RSO", "league": "es1", "budget": 42.0, "prestige": 82, "color": "#0284c7", "color2": "#f8fafc", "squad": [
        p("Álex Remiro","POR",31,83,83,"ES"), p("Unai Marrero","POR",25,74,79,"ES"),
        p("Jon Aramburu","DEF",24,78,83,"VE"), p("Igor Zubeldia","DEF",29,80,80,"ES"), p("Nayef Aguerd","DEF",30,80,80,"MA"), p("Aihen Muñoz","DEF",29,77,77,"ES"),
        p("Martín Zubimendi","MED",27,85,87,"ES"), p("Brais Méndez","MED",29,81,81,"ES"), p("Luka Sučić","MED",24,80,85,"HR"), p("Sergio Gómez","MED",26,79,81,"ES"),
        p("Takefusa Kubo","DEL",25,84,88,"JP"), p("Mikel Oyarzabal","DEL",29,83,83,"ES"), p("Orri Óskarsson","DEL",22,77,84,"IS"), p("Ander Barrenetxea","DEL",24,78,82,"ES")
    ]},
    {"id": "vil", "name": "Villarreal CF", "short": "VIL", "league": "es1", "budget": 38.0, "prestige": 80, "color": "#eab308", "color2": "#1e3a8a", "squad": [
        p("Luiz Júnior","POR",25,78,82,"BR"), p("Diego Conde","POR",28,77,78,"ES"),
        p("Juan Foyth","DEF",28,80,81,"AR"), p("Logan Costa","DEF",25,78,81,"CV"), p("Raúl Albiol","DEF",41,75,75,"ES"), p("Sergi Cardona","DEF",27,78,79,"ES"),
        p("Dani Parejo","MED",37,79,79,"ES"), p("Santi Comesaña","MED",30,78,78,"ES"), p("Pape Gueye","MED",27,79,81,"SN"), p("Yéremy Pino","MED",24,80,85,"ES"),
        p("Ayoze Pérez","DEL",33,81,81,"ES"), p("Gerard Moreno","DEL",34,81,81,"ES"), p("Thierno Barry","DEL",24,78,84,"FR"), p("Nicolas Pépé","DEL",31,78,78,"CI")
    ]},
    {"id": "bet", "name": "Real Betis", "short": "BET", "league": "es1", "budget": 34.0, "prestige": 79, "color": "#16a34a", "color2": "#f8fafc", "squad": [
        p("Rui Silva","POR",32,79,79,"PT"), p("Fran Vieites","POR",27,75,77,"ES"),
        p("Héctor Bellerín","DEF",31,77,77,"ES"), p("Diego Llorente","DEF",33,79,79,"ES"), p("Natan","DEF",25,78,82,"BR"), p("Romain Perraud","DEF",29,77,77,"FR"),
        p("Johnny Cardoso","MED",25,80,84,"US"), p("Giovani Lo Celso","MED",30,82,82,"AR"), p("Isco Alarcón","MED",34,82,82,"ES"), p("Pablo Fornals","MED",30,79,79,"ES"),
        p("Vitor Roque","DEL",21,79,86,"BR"), p("Abde Ezzalzouli","DEL",24,79,83,"MA"), p("Chimy Ávila","DEL",32,77,77,"AR"), p("Cédric Bakambu","DEL",35,76,76,"CD")
    ]},
    {"id": "gir", "name": "Girona FC", "short": "GIR", "league": "es1", "budget": 32.0, "prestige": 78, "color": "#f43f5e", "color2": "#f8fafc", "squad": [
        p("Paulo Gazzaniga","POR",34,79,79,"AR"), p("Pau López","POR",31,77,77,"ES"),
        p("Arnau Martínez","DEF",23,79,84,"ES"), p("David López","DEF",37,76,76,"ES"), p("Ladislav Krejčí","DEF",27,78,80,"CZ"), p("Miguel Gutiérrez","DEF",25,81,85,"ES"),
        p("Yangel Herrera","MED",28,80,81,"VE"), p("Iván Martín","MED",27,79,80,"ES"), p("Donny van de Beek","MED",29,77,78,"NL"), p("Yáser Asprilla","MED",23,78,85,"CO"),
        p("Viktor Tsygankov","DEL",29,81,82,"UA"), p("Bryan Gil","DEL",25,79,82,"ES"), p("Abel Ruiz","DEL",26,77,79,"ES"), p("Cristhian Stuani","DEL",40,75,75,"UY")
    ]},

    # --- ESPAÑA 2ª (Hypermotion) ---
    {"id": "esp2", "name": "Real Zaragoza", "short": "ZAR", "league": "es2", "budget": 4.5, "prestige": 70, "color": "#0284c7", "color2": "#f8fafc", "squad": [
        p("Gaëtan Poussin","POR",27,70,72,"FR"), p("Joan Femenías","POR",30,69,69,"ES"),
        p("Iván Calero","DEF",31,70,70,"ES"), p("Lluís López","DEF",29,70,70,"ES"), p("Bernardo Vital","DEF",25,70,74,"PT"), p("Dani Tasende","DEF",26,69,72,"ES"),
        p("Keidi Bare","MED",29,71,71,"AL"), p("Toni Moya","MED",28,70,70,"ES"), p("Francho Serrano","MED",25,71,75,"ES"), p("Ager Aketxe","MED",32,71,71,"ES"),
        p("Mario Soberón","DEL",29,71,71,"ES"), p("Iván Azón","DEL",23,71,77,"ES"), p("Samed Bazdar","DEL",22,70,77,"BA"), p("Pau Sans","DEL",22,68,75,"ES")
    ]},
    {"id": "ovi", "name": "Real Oviedo", "short": "OVI", "league": "es2", "budget": 4.2, "prestige": 69, "color": "#1e40af", "color2": "#f8fafc", "squad": [
        p("Aarón Escandell","POR",31,71,71,"ES"), p("Quentin Braat","POR",29,68,68,"FR"),
        p("Nacho Vidal","DEF",31,70,70,"ES"), p("David Costas","DEF",31,71,71,"ES"), p("Dani Calvo","DEF",32,71,71,"ES"), p("Rahim Alhassane","DEF",24,69,74,"NE"),
        p("Santiago Colombatto","MED",29,72,72,"AR"), p("Kwasi Sibo","MED",28,70,70,"GH"), p("Jaime Seoane","MED",29,71,71,"ES"), p("Santi Cazorla","MED",41,72,72,"ES"),
        p("Ilyas Chaira","DEL",25,71,75,"MA"), p("Alemão","DEL",28,72,72,"BR"), p("Haissem Hassan","DEL",24,70,75,"FR"), p("Daniel Paraschiv","DEL",27,70,71,"RO")
    ]},
    {"id": "rac", "name": "Racing Santander", "short": "RAC", "league": "es2", "budget": 3.8, "prestige": 68, "color": "#15803d", "color2": "#f8fafc", "squad": [
        p("Jokin Ezkieta","POR",30,71,71,"ES"), p("Miquel Parera","POR",30,68,68,"ES"),
        p("Clément Michelin","DEF",29,70,70,"FR"), p("Manu Hernando","DEF",28,70,71,"ES"), p("Javi Castro","DEF",26,70,73,"ES"), p("Saúl García","DEF",32,69,69,"ES"),
        p("Íñigo Sainz-Maza","MED",28,70,70,"ES"), p("Unai Vencedor","MED",26,71,74,"ES"), p("Pablo Rodríguez","MED",25,71,75,"ES"), p("Iñigo Vicente","MED",28,73,73,"ES"),
        p("Andrés Martín","DEL",27,72,73,"ES"), p("Juan Carlos Arana","DEL",26,71,73,"ES"), p("Jon Karrikaburu","DEL",24,70,76,"ES"), p("Marco Sangalli","DEL",34,68,68,"ES")
    ]},
    {"id": "dep", "name": "RC Deportivo", "short": "DEP", "league": "es2", "budget": 3.5, "prestige": 68, "color": "#2563eb", "color2": "#f8fafc", "squad": [
        p("Helton Leite","POR",36,70,70,"BR"), p("Germán Parreño","POR",33,68,68,"ES"),
        p("Ximo Navarro","DEF",36,69,69,"ES"), p("Pablo Vázquez","DEF",32,70,70,"ES"), p("Dani Barcia","DEF",23,69,75,"ES"), p("Rafael Obrador","DEF",22,69,76,"ES"),
        p("Diego Villares","MED",30,70,70,"ES"), p("José Ángel Jurado","MED",34,69,69,"ES"), p("Mario Soriano","MED",24,71,76,"ES"), p("Lucas Pérez","MED",38,72,72,"ES"),
        p("Yeremay Hernández","DEL",23,73,81,"ES"), p("David Mella","DEL",21,71,80,"ES"), p("Barbero","DEL",28,70,70,"ES"), p("Cristian Herrera","DEL",35,68,68,"ES")
    ]},

    # --- INGLATERRA (Premier League) ---
    {"id": "mci", "name": "Manchester City", "short": "MCI", "league": "en1", "budget": 180.0, "prestige": 95, "color": "#38bdf8", "color2": "#f8fafc", "squad": [
        p("Ederson","POR",33,87,87,"BR"), p("Stefan Ortega","POR",34,81,81,"DE"),
        p("Rico Lewis","DEF",22,81,86,"GB"), p("Rúben Dias","DEF",29,88,88,"PT"), p("Josko Gvardiol","DEF",24,86,89,"HR"), p("Manuel Akanji","DEF",31,84,84,"CH"),
        p("Rodri Hernández","MED",30,91,91,"ES"), p("Phil Foden","MED",26,88,90,"GB"), p("Mateo Kovačić","MED",32,82,82,"HR"), p("Matheus Nunes","MED",28,80,81,"PT"),
        p("Erling Haaland","DEL",26,91,93,"NO"), p("Savinho","DEL",22,83,89,"BR"), p("Jérémy Doku","DEL",24,83,87,"BE"), p("Omar Marmoush","DEL",27,84,86,"EG")
    ]},
    {"id": "ars", "name": "Arsenal", "short": "ARS", "league": "en1", "budget": 145.0, "prestige": 91, "color": "#dc2626", "color2": "#f8fafc", "squad": [
        p("David Raya","POR",31,86,86,"ES"), p("Neto","POR",37,77,77,"BR"),
        p("Ben White","DEF",29,84,84,"GB"), p("William Saliba","DEF",25,88,91,"FR"), p("Gabriel Magalhães","DEF",28,87,88,"BR"), p("Riccardo Calafiori","DEF",24,82,87,"IT"),
        p("Declan Rice","MED",27,88,89,"GB"), p("Martin Ødegaard","MED",27,89,90,"NO"), p("Mikel Merino","MED",30,83,83,"ES"), p("Ethan Nwaneri","MED",19,78,88,"GB"),
        p("Bukayo Saka","DEL",25,88,91,"GB"), p("Kai Havertz","DEL",27,84,85,"DE"), p("Gabriel Martinelli","DEL",25,84,86,"BR"), p("Leandro Trossard","DEL",31,82,82,"BE")
    ]},
    {"id": "liv", "name": "Liverpool", "short": "LIV", "league": "en1", "budget": 140.0, "prestige": 92, "color": "#b91c1c", "color2": "#f8fafc", "squad": [
        p("Alisson Becker","POR",34,88,88,"BR"), p("Giorgi Mamardashvili","POR",26,84,87,"GE"),
        p("Conor Bradley","DEF",23,80,86,"GB"), p("Ibrahima Konaté","DEF",27,85,87,"FR"), p("Virgil van Dijk","DEF",35,87,87,"NL"), p("Andrew Robertson","DEF",32,83,83,"GB"),
        p("Alexis Mac Allister","MED",27,86,87,"AR"), p("Ryan Gravenberch","MED",24,84,88,"NL"), p("Dominik Szoboszlai","MED",26,84,86,"HU"), p("Curtis Jones","MED",25,81,83,"GB"),
        p("Mohamed Salah","DEL",34,88,88,"EG"), p("Luis Díaz","DEL",29,85,85,"CO"), p("Cody Gakpo","DEL",27,84,85,"NL"), p("Darwin Núñez","DEL",27,82,84,"UY")
    ]},
    {"id": "che", "name": "Chelsea", "short": "CHE", "league": "en1", "budget": 130.0, "prestige": 87, "color": "#1d4ed8", "color2": "#f8fafc", "squad": [
        p("Robert Sánchez","POR",29,80,81,"ES"), p("Filip Jörgensen","POR",24,78,83,"DK"),
        p("Malo Gusto","DEF",23,81,86,"FR"), p("Levi Colwill","DEF",23,81,86,"GB"), p("Wesley Fofana","DEF",25,82,85,"FR"), p("Marc Cucurella","DEF",28,82,82,"ES"),
        p("Moisés Caicedo","MED",25,85,88,"EC"), p("Enzo Fernández","MED",25,84,87,"AR"), p("Cole Palmer","MED",24,88,92,"GB"), p("Roméo Lavia","MED",22,79,86,"BE"),
        p("Nicolas Jackson","DEL",25,82,85,"SN"), p("Pedro Neto","DEL",26,82,84,"PT"), p("Estêvão Willian","DEL",19,80,91,"BR"), p("Noni Madueke","DEL",24,80,84,"GB")
    ]},

    # --- ITALIA (Serie A) ---
    {"id": "int", "name": "Inter de Milán", "short": "INT", "league": "it1", "budget": 95.0, "prestige": 90, "color": "#1d4ed8", "color2": "#090d16", "squad": [
        p("Yann Sommer","POR",37,84,84,"CH"), p("Josep Martínez","POR",28,78,80,"ES"),
        p("Denzel Dumfries","DEF",30,83,83,"NL"), p("Alessandro Bastoni","DEF",27,87,89,"IT"), p("Benjamin Pavard","DEF",30,84,84,"FR"), p("Federico Dimarco","DEF",29,85,85,"IT"),
        p("Nicolò Barella","MED",29,87,88,"IT"), p("Hakan Çalhanoğlu","MED",32,86,86,"TR"), p("Henrikh Mkhitaryan","MED",37,80,80,"AM"), p("Davide Frattesi","MED",27,82,84,"IT"),
        p("Lautaro Martínez","DEL",29,89,89,"AR"), p("Marcus Thuram","DEL",29,85,85,"FR"), p("Mehdi Taremi","DEL",34,79,79,"IR"), p("Sebastiano Esposito","DEL",24,77,82,"IT")
    ]},
    {"id": "acm", "name": "AC Milan", "short": "ACM", "league": "it1", "budget": 80.0, "prestige": 88, "color": "#dc2626", "color2": "#090d16", "squad": [
        p("Mike Maignan","POR",31,87,87,"FR"), p("Marco Sportiello","POR",34,76,76,"IT"),
        p("Emerson Royal","DEF",27,79,80,"BR"), p("Fikayo Tomori","DEF",28,83,84,"GB"), p("Malick Thiaw","DEF",25,80,84,"DE"), p("Theo Hernández","DEF",29,87,87,"FR"),
        p("Tijjani Reijnders","MED",28,84,85,"NL"), p("Youssouf Fofana","MED",27,82,83,"FR"), p("Christian Pulisic","MED",28,84,85,"US"), p("Ruben Loftus-Cheek","MED",30,80,80,"GB"),
        p("Rafael Leão","DEL",27,86,88,"PT"), p("Álvaro Morata","DEL",34,81,81,"ES"), p("Tammy Abraham","DEL",29,79,80,"GB"), p("Francesco Camarda","DEL",18,73,87,"IT")
    ]},
    {"id": "juv", "name": "Juventus", "short": "JUV", "league": "it1", "budget": 85.0, "prestige": 88, "color": "#f8fafc", "color2": "#090d16", "squad": [
        p("Michele Di Gregorio","POR",29,82,83,"IT"), p("Mattia Perin","POR",34,79,79,"IT"),
        p("Andrea Cambiaso","DEF",26,82,85,"IT"), p("Gleison Bremer","DEF",29,86,87,"BR"), p("Federico Gatti","DEF",28,80,81,"IT"), p("Juan Cabal","DEF",25,77,81,"CO"),
        p("Teun Koopmeiners","MED",28,84,85,"NL"), p("Manuel Locatelli","MED",28,82,83,"IT"), p("Khéphren Thuram","MED",25,81,86,"FR"), p("Kenan Yıldız","MED",21,81,89,"TR"),
        p("Dušan Vlahović","DEL",26,84,86,"RS"), p("Francisco Conceição","DEL",23,81,86,"PT"), p("Nico González","DEL",28,81,81,"AR"), p("Timothy Weah","DEL",26,78,80,"US")
    ]},

    # --- ALEMANIA (Bundesliga) ---
    {"id": "bay", "name": "Bayern Múnich", "short": "BAY", "league": "de1", "budget": 155.0, "prestige": 94, "color": "#dc2626", "color2": "#f8fafc", "squad": [
        p("Manuel Neuer","POR",40,84,84,"DE"), p("Daniel Peretz","POR",26,76,80,"IL"),
        p("Joshua Kimmich","DEF",31,87,87,"DE"), p("Dayot Upamecano","DEF",28,84,85,"FR"), p("Kim Min-jae","DEF",30,84,84,"KR"), p("Alphonso Davies","DEF",26,84,86,"CA"),
        p("Aleksandar Pavlović","MED",22,82,88,"DE"), p("João Palhinha","MED",31,84,84,"PT"), p("Jamal Musiala","MED",23,89,93,"DE"), p("Michael Olise","MED",24,84,88,"FR"),
        p("Harry Kane","DEL",33,89,89,"GB"), p("Leroy Sané","DEL",30,84,84,"DE"), p("Serge Gnabry","DEL",31,82,82,"DE"), p("Mathys Tel","DEL",21,79,87,"FR")
    ]},
    {"id": "lev", "name": "Bayer Leverkusen", "short": "LEV", "league": "de1", "budget": 85.0, "prestige": 87, "color": "#dc2626", "color2": "#090d16", "squad": [
        p("Lukáš Hrádecký","POR",37,81,81,"FI"), p("Matěj Kovář","POR",26,77,81,"CZ"),
        p("Jeremie Frimpong","DEF",25,85,87,"NL"), p("Jonathan Tah","DEF",30,85,85,"DE"), p("Piero Hincapié","DEF",24,83,87,"EC"), p("Alejandro Grimaldo","DEF",31,85,85,"ES"),
        p("Granit Xhaka","MED",34,84,84,"CH"), p("Exequiel Palacios","MED",28,84,85,"AR"), p("Florian Wirtz","MED",23,90,94,"DE"), p("Aleix García","MED",29,82,82,"ES"),
        p("Victor Boniface","DEL",25,83,86,"NG"), p("Patrik Schick","DEL",30,82,82,"CZ"), p("Amine Adli","DEL",26,80,82,"MA"), p("Martin Terrier","DEL",29,80,80,"FR")
    ]},
    {"id": "bvb", "name": "Borussia Dortmund", "short": "BVB", "league": "de1", "budget": 75.0, "prestige": 86, "color": "#eab308", "color2": "#090d16", "squad": [
        p("Gregor Kobel","POR",28,87,88,"CH"), p("Alexander Meyer","POR",35,75,75,"DE"),
        p("Julian Ryerson","DEF",29,80,80,"NO"), p("Nico Schlotterbeck","DEF",26,84,87,"DE"), p("Waldemar Anton","DEF",30,82,82,"DE"), p("Ramy Bensebaini","DEF",31,79,79,"DZ"),
        p("Felix Nmecha","MED",26,80,83,"DE"), p("Pascal Groß","MED",35,80,80,"DE"), p("Julian Brandt","MED",30,83,83,"DE"), p("Marcel Sabitzer","MED",32,81,81,"AT"),
        p("Serhou Guirassy","DEL",30,84,84,"GN"), p("Karim Adeyemi","DEL",24,81,85,"DE"), p("Jamie Gittens","DEL",22,80,87,"GB"), p("Maximilian Beier","DEL",24,79,84,"DE")
    ]},

    # --- FRANCIA (Ligue 1) ---
    {"id": "psg", "name": "Paris Saint-Germain", "short": "PSG", "league": "fr1", "budget": 170.0, "prestige": 92, "color": "#1e3a8a", "color2": "#dc2626", "squad": [
        p("Gianluigi Donnarumma","POR",27,88,89,"IT"), p("Matvey Safonov","POR",27,79,80,"RU"),
        p("Achraf Hakimi","DEF",28,86,86,"MA"), p("Marquinhos","DEF",32,86,86,"BR"), p("Willian Pacho","DEF",25,83,86,"EC"), p("Nuno Mendes","DEF",24,84,88,"PT"),
        p("Vitinha","MED",26,86,88,"PT"), p("João Neves","MED",22,84,90,"PT"), p("Warren Zaïre-Emery","MED",20,83,90,"FR"), p("Fabián Ruiz","MED",30,82,82,"ES"),
        p("Ousmane Dembélé","DEL",29,86,86,"FR"), p("Bradley Barcola","DEL",24,84,89,"FR"), p("Khvicha Kvaratskhelia","DEL",25,86,89,"GE"), p("Désiré Doué","DEL",21,81,89,"FR")
    ]},
    {"id": "mon", "name": "AS Mónaco", "short": "MON", "league": "fr1", "budget": 55.0, "prestige": 82, "color": "#dc2626", "color2": "#f8fafc", "squad": [
        p("Radosław Majecki","POR",27,78,80,"PL"), p("Philipp Köhn","POR",28,76,77,"CH"),
        p("Vanderson","DEF",25,80,84,"BR"), p("Thilo Kehrer","DEF",30,79,79,"DE"), p("Wilfried Singo","DEF",25,80,83,"CI"), p("Caio Henrique","DEF",29,80,80,"BR"),
        p("Denis Zakaria","MED",30,81,81,"CH"), p("Lamine Camara","MED",22,78,85,"SN"), p("Aleksandr Golovin","MED",30,81,81,"RU"), p("Maghnes Akliouche","MED",24,80,86,"FR"),
        p("Eliesse Ben Seghir","DEL",21,79,87,"MA"), p("Folarin Balogun","DEL",25,79,83,"US"), p("Breel Embolo","DEL",29,79,79,"CH"), p("George Ilenikhena","DEL",20,76,85,"FR")
    ]},

    # --- PERÚ (Liga 1 Te Apuesto) ---
    {"id": "sba", "name": "Sport Boys", "short": "SBA", "league": "pe1", "budget": 0.65, "prestige": 65, "color": "#ec4899", "color2": "#090d16", "squad": [
        p("Steven Rivadeneyra","POR",32,67,67,"PE"), p("Emile Franco","POR",26,62,66,"PE"),
        p("Renzo Salazar","DEF",27,65,67,"PE"), p("Christian Ramos","DEF",38,65,65,"PE"), p("Maximiliano Amondarain","DEF",33,66,66,"UY"), p("Cristian Carbajal","DEF",27,65,67,"PE"), p("Werner Schuler","DEF",36,64,64,"PE"),
        p("Juan Morales","MED",37,65,65,"PE"), p("Jesús Barco","MED",29,67,68,"PE"), p("Jorge Ríos","MED",26,66,69,"PE"), p("Brandon Palacios","MED",28,66,67,"PE"), p("Gilmar Paredes","MED",23,64,72,"PE"),
        p("Pablo Bueno","DEL",36,67,67,"AR"), p("Fabrizio Roca","DEL",24,66,73,"PE"), p("Cristian Techera","DEL",34,66,66,"UY"), p("Víctor Flores","DEL",20,61,75,"PE")
    ]},
    {"id": "uni", "name": "Universitario", "short": "UNI", "league": "pe1", "budget": 2.4, "prestige": 74, "color": "#fef3c7", "color2": "#991b1b", "squad": [
        p("Sebastián Britos","POR",38,71,71,"UY"), p("Diego Romero","POR",25,68,74,"PE"),
        p("Aldo Corzo","DEF",37,69,69,"PE"), p("Williams Riveros","DEF",34,71,71,"PY"), p("Matías Di Benedetto","DEF",34,70,70,"AR"), p("Andy Polo","DEF",32,72,72,"PE"),
        p("Rodrigo Ureña","MED",33,72,72,"CL"), p("Martín Pérez Guedes","MED",35,70,70,"AR"), p("Jairo Concha","MED",27,71,74,"PE"), p("Horacio Calcaterra","MED",37,68,68,"PE"),
        p("Edison Flores","DEL",32,72,72,"PE"), p("Álex Valera","DEL",30,72,72,"PE"), p("José Rivera","DEL",29,70,71,"PE"), p("Gabriel Costa","DEL",36,68,68,"PE")
    ]},
    {"id": "ali", "name": "Alianza Lima", "short": "ALI", "league": "pe1", "budget": 2.5, "prestige": 74, "color": "#1e3a8a", "color2": "#f8fafc", "squad": [
        p("Ángelo Campos","POR",33,70,70,"PE"), p("Guillermo Viscarra","POR",33,71,71,"BO"),
        p("Carlos Zambrano","DEF",37,71,71,"PE"), p("Renzo Garcés","DEF",30,70,71,"PE"), p("Erick Noriega","DEF",25,69,75,"PE"), p("Miguel Trauco","DEF",34,69,69,"PE"),
        p("Jesús Castillo","MED",25,69,74,"PE"), p("Pablo Lavandeira","MED",36,70,70,"PE"), p("Fernando Gaibor","MED",35,70,70,"EC"), p("Kevin Quevedo","MED",29,70,71,"PE"),
        p("Paolo Guerrero","DEL",42,70,70,"PE"), p("Hernán Barcos","DEL",42,70,70,"AR"), p("Matías Succar","DEL",27,68,70,"PE"), p("Alan Cantero","DEL",28,70,71,"AR")
    ]},
    {"id": "cri", "name": "Sporting Cristal", "short": "CRI", "league": "pe1", "budget": 2.2, "prestige": 73, "color": "#38bdf8", "color2": "#f8fafc", "squad": [
        p("Diego Enríquez","POR",24,69,75,"PE"), p("Alejandro Duarte","POR",32,68,68,"PE"),
        p("Gianfranco Chávez","DEF",28,69,71,"PE"), p("Franco Romero","DEF",31,70,70,"UY"), p("Nicolás Pasquini","DEF",35,68,68,"AR"), p("Jhilmar Lora","DEF",26,70,74,"PE"),
        p("Jesús Pretell","MED",27,69,71,"PE"), p("Gustavo Cazonatti","MED",30,71,71,"BR"), p("Christofer Gonzales","MED",34,70,70,"PE"), p("Yoshimar Yotún","MED",36,70,70,"PE"),
        p("Santiago González","DEL",27,73,75,"AR"), p("Martín Cauteruccio","DEL",39,71,71,"UY"), p("Maxloren Castro","DEL",18,66,79,"PE"), p("Irven Ávila","DEL",36,67,67,"PE")
    ]},

    # --- ARGENTINA (Liga Profesional) ---
    {"id": "riv", "name": "River Plate", "short": "RIV", "league": "ar1", "budget": 24.0, "prestige": 84, "color": "#f8fafc", "color2": "#dc2626", "squad": [
        p("Franco Armani","POR",40,78,78,"AR"), p("Jeremías Ledesma","POR",33,78,78,"AR"),
        p("Fabricio Bustos","DEF",30,78,78,"AR"), p("Germán Pezzella","DEF",35,78,78,"AR"), p("Paulo Díaz","DEF",32,79,79,"CL"), p("Marcos Acuña","DEF",35,79,79,"AR"),
        p("Matías Kranevitter","MED",33,75,75,"AR"), p("Rodrigo Villagra","MED",25,77,81,"AR"), p("Franco Mastantuono","MED",19,79,90,"AR"), p("Claudio Echeverri","MED",20,78,88,"AR"),
        p("Facundo Colidio","DEL",26,78,81,"AR"), p("Miguel Borja","DEL",33,79,79,"CO"), p("Pablo Solari","DEL",25,77,81,"AR"), p("Sebastián Driussi","DEL",30,78,78,"AR")
    ]},
    {"id": "boc", "name": "Boca Juniors", "short": "BOC", "league": "ar1", "budget": 22.0, "prestige": 84, "color": "#1e3a8a", "color2": "#eab308", "squad": [
        p("Sergio Romero","POR",39,76,76,"AR"), p("Leandro Brey","POR",24,75,82,"AR"),
        p("Luis Advíncula","DEF",36,77,77,"PE"), p("Marcos Rojo","DEF",36,77,77,"AR"), p("Cristian Lema","DEF",36,75,75,"AR"), p("Lautaro Blanco","DEF",27,76,78,"AR"),
        p("Ander Herrera","MED",37,78,78,"ES"), p("Kevin Zenón","MED",25,79,84,"AR"), p("Alan Velasco","MED",24,78,84,"AR"), p("Carlos Palacios","MED",26,77,80,"CL"),
        p("Edinson Cavani","DEL",39,78,78,"UY"), p("Miguel Merentiel","DEL",30,79,79,"UY"), p("Exequiel Zeballos","DEL",24,77,84,"AR"), p("Milton Giménez","DEL",30,76,76,"AR")
    ]},

    # --- BRASIL (Brasileirão Série A) ---
    {"id": "fla", "name": "Flamengo", "short": "FLA", "league": "br1", "budget": 28.0, "prestige": 85, "color": "#dc2626", "color2": "#090d16", "squad": [
        p("Agustín Rossi","POR",31,79,79,"AR"), p("Matheus Cunha","POR",25,75,78,"BR"),
        p("Wesley França","DEF",23,78,84,"BR"), p("Léo Ortiz","DEF",30,79,79,"BR"), p("Léo Pereira","DEF",30,79,79,"BR"), p("Alex Sandro","DEF",35,78,78,"BR"),
        p("Gerson","MED",29,81,81,"BR"), p("Nicolás de la Cruz","MED",29,81,81,"UY"), p("Giorgian de Arrascaeta","MED",32,82,82,"UY"), p("Erick Pulgar","MED",32,78,78,"CL"),
        p("Pedro","DEL",29,82,83,"BR"), p("Bruno Henrique","DEL",35,78,78,"BR"), p("Luiz Araújo","DEL",30,78,78,"BR"), p("Gonzalo Plata","DEL",26,78,81,"EC")
    ]},
    {"id": "pal", "name": "Palmeiras", "short": "PAL", "league": "br1", "budget": 26.0, "prestige": 85, "color": "#15803d", "color2": "#f8fafc", "squad": [
        p("Weverton","POR",38,79,79,"BR"), p("Marcelo Lomba","POR",39,74,74,"BR"),
        p("Marcos Rocha","DEF",37,75,75,"BR"), p("Gustavo Gómez","DEF",33,81,81,"PY"), p("Murilo","DEF",29,79,79,"BR"), p("Joaquín Piquerez","DEF",28,79,80,"UY"),
        p("Richard Ríos","MED",26,79,83,"CO"), p("Aníbal Moreno","MED",27,79,82,"AR"), p("Raphael Veiga","MED",31,82,82,"BR"), p("Maurício","MED",25,78,83,"BR"),
        p("Flaco López","DEL",25,78,82,"AR"), p("Facundo Torres","DEL",26,78,81,"UY"), p("Paulinho","DEL",26,80,83,"BR"), p("Felipe Anderson","DEL",33,79,79,"BR")
    ]}
]

def main():
    out = Path(r"C:\Proyectos\Webs_Imperio\futboldeoro\career_db.js")
    data = {
        "COUNTRIES": COUNTRIES,
        "LEAGUES": LEAGUES,
        "CLUBS": REAL_CLUBS
    }
    js = f"// career_db.js — Generado por build_real_rosters.py (Temporada 2026/2027)\nwindow.CareerDB = {json.dumps(data, ensure_ascii=False, indent=2)};\n"
    out.write_text(js, encoding="utf-8")
    print(f"Generado {out} con {len(LEAGUES)} ligas y {len(REAL_CLUBS)} clubes reales.")

if __name__ == "__main__":
    main()
