from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sqlite3
import bcrypt
import jwt
import uuid
import os
import json
from datetime import datetime, timedelta
from functools import wraps

app = Flask(__name__, static_folder='frontend', static_url_path='')
CORS(app)

SECRET_KEY = os.environ.get('SECRET_KEY', 'werkbrug-secret-2025-xK9mQ')
DB_PATH = os.environ.get("DB_PATH", os.path.join(os.path.dirname(__file__), "werkbrug.db"))

# ─── DATABASE ──────────────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()

    c.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('bedrijf','freelancer')),
        voornaam TEXT,
        achternaam TEXT,
        bedrijfsnaam TEXT,
        land TEXT,
        bio TEXT,
        vaardigheden TEXT,
        uurtarief REAL,
        avatar_initials TEXT,
        avatar_color TEXT,
        verified INTEGER DEFAULT 0,
        aangemeld_op TEXT DEFAULT (datetime('now')),
        actief INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS opdrachten (
        id TEXT PRIMARY KEY,
        bedrijf_id TEXT NOT NULL REFERENCES users(id),
        titel TEXT NOT NULL,
        beschrijving TEXT NOT NULL,
        categorie TEXT NOT NULL,
        budget_min REAL,
        budget_max REAL,
        duur TEXT,
        skills TEXT,
        locatie TEXT DEFAULT 'Remote',
        status TEXT DEFAULT 'open' CHECK(status IN ('open','in_behandeling','afgesloten','geannuleerd')),
        aangemaakt_op TEXT DEFAULT (datetime('now')),
        deadline TEXT,
        max_freelancers INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS sollicitaties (
        id TEXT PRIMARY KEY,
        opdracht_id TEXT NOT NULL REFERENCES opdrachten(id),
        freelancer_id TEXT NOT NULL REFERENCES users(id),
        motivatie TEXT,
        voorgesteld_tarief REAL,
        status TEXT DEFAULT 'wachtend' CHECK(status IN ('wachtend','geaccepteerd','afgewezen')),
        ingediend_op TEXT DEFAULT (datetime('now')),
        UNIQUE(opdracht_id, freelancer_id)
    );

    CREATE TABLE IF NOT EXISTS contracten (
        id TEXT PRIMARY KEY,
        opdracht_id TEXT NOT NULL REFERENCES opdrachten(id),
        bedrijf_id TEXT NOT NULL REFERENCES users(id),
        freelancer_id TEXT NOT NULL REFERENCES users(id),
        uurtarief REAL NOT NULL,
        startdatum TEXT,
        einddatum TEXT,
        status TEXT DEFAULT 'actief' CHECK(status IN ('actief','voltooid','opgezegd')),
        aangemaakt_op TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tijdschriften (
        id TEXT PRIMARY KEY,
        contract_id TEXT NOT NULL REFERENCES contracten(id),
        freelancer_id TEXT NOT NULL REFERENCES users(id),
        week_start TEXT NOT NULL,
        uren REAL NOT NULL,
        omschrijving TEXT,
        status TEXT DEFAULT 'ingediend' CHECK(status IN ('ingediend','goedgekeurd','afgewezen')),
        ingediend_op TEXT DEFAULT (datetime('now')),
        behandeld_op TEXT
    );

    CREATE TABLE IF NOT EXISTS berichten (
        id TEXT PRIMARY KEY,
        van_id TEXT NOT NULL REFERENCES users(id),
        aan_id TEXT NOT NULL REFERENCES users(id),
        opdracht_id TEXT REFERENCES opdrachten(id),
        inhoud TEXT NOT NULL,
        gelezen INTEGER DEFAULT 0,
        verzonden_op TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS beoordelingen (
        id TEXT PRIMARY KEY,
        contract_id TEXT NOT NULL REFERENCES contracten(id),
        beoordelaar_id TEXT NOT NULL REFERENCES users(id),
        beoordeelde_id TEXT NOT NULL REFERENCES users(id),
        score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),
        commentaar TEXT,
        aangemaakt_op TEXT DEFAULT (datetime('now')),
        UNIQUE(contract_id, beoordelaar_id)
    );
    """)
    conn.commit()
    _seed_demo_data(conn)
    conn.close()

def _seed_demo_data(conn):
    c = conn.cursor()
    if c.execute("SELECT COUNT(*) FROM users").fetchone()[0] > 0:
        return

    colors = ['#E8500A','#0D1F3C','#2A9E4F','#7B61FF','#0EA5E9']
    # id, email, role, voornaam, achternaam, bedrijfsnaam, land, color
    demo_users = [
        ('u1','jan@techbouw.nl','bedrijf','Jan','Vermeersch','TechBouw BV','Nederland',colors[1]),
        ('u2','sara@aexco.be','bedrijf','Sara','Pieters','Aexco NV','België',colors[2]),
        ('u3','luka@gmail.com','freelancer','Luka','Kobakhidze','','Georgië',colors[0]),
        ('u4','anna@design.pl','freelancer','Anna','Kowalski','','Polen',colors[3]),
        ('u5','fatima@dev.ma','freelancer','Fatima','Zahra','','Marokko',colors[4]),
        ('u6','carlos@tech.co','freelancer','Carlos','Mendez','','Colombia',colors[1]),
    ]
    pw = bcrypt.hashpw(b'Demo1234!', bcrypt.gensalt()).decode()
    for u in demo_users:
        # u: (id, email, role, voornaam, achternaam, bedrijfsnaam, land, color)
        initials = (u[3][0] + u[4][0]).upper()
        conn.execute("""INSERT INTO users (id,email,password_hash,role,voornaam,achternaam,bedrijfsnaam,land,avatar_initials,avatar_color,verified,uurtarief)
            VALUES (?,?,?,?,?,?,?,?,?,?,1,?)""",
            (u[0],u[1],pw,u[2],u[3],u[4],u[5],u[6],initials,u[7], 25 if u[2]=='freelancer' else None))

    skills_sets = [
        '["React","TypeScript","Node.js","PostgreSQL"]',
        '["Figma","UX Research","Prototyping","CSS"]',
        '["Python","SQL","Tableau","Machine Learning"]',
        '["Vue.js","PHP","Laravel","MySQL"]',
    ]
    bio_map = {
        'u3': 'Senior full-stack developer met 6 jaar ervaring in React en Node.js. Eerder gewerkt voor Europese scale-ups.',
        'u4': 'UX/UI designer gespecialiseerd in SaaS-producten. Portfolio met 40+ afgeronde projecten.',
        'u5': 'Data analyst met focus op business intelligence en data visualisatie.',
        'u6': 'Full-stack developer (Vue + Laravel) met ervaring in e-commerce platforms.',
    }
    tarieven = {'u3':28,'u4':22,'u5':20,'u6':18}
    for uid, bio in bio_map.items():
        idx = list(bio_map.keys()).index(uid)
        conn.execute("UPDATE users SET bio=?, vaardigheden=?, uurtarief=? WHERE id=?",
            (bio, skills_sets[idx % len(skills_sets)], tarieven[uid], uid))

    opdrachten = [
        ('o1','u1','React Developer – Webshop Platform',
         'We zoeken een ervaren React developer voor de bouw van ons nieuwe webshop platform. Je werkt samen met ons interne team van 3 developers.',
         'Software Development','["React","TypeScript","REST API"]',60,80,'3 maanden'),
        ('o2','u1','Data Analyst – Financiële Rapportage',
         'Analyse van verkoopdata en bouwen van dashboards in Tableau en Power BI voor het management.',
         'Data & Analytics','["Python","SQL","Tableau","Power BI"]',40,55,'6 maanden'),
        ('o3','u2','UX Designer – App Redesign',
         'Volledig redesign van onze B2B SaaS applicatie. Van user research tot high-fidelity prototypes.',
         'Design & UX','["Figma","UX Research","Prototyping"]',50,70,'2 maanden'),
        ('o4','u2','Backend Developer – API Integraties',
         'Bouwen van REST API koppelingen met externe ERP en CRM systemen.',
         'Software Development','["Node.js","REST API","PostgreSQL"]',45,65,'4 maanden'),
        ('o5','u1','Content Marketeer – LinkedIn & Blog',
         'Schrijven van Nederlandstalige content voor LinkedIn en ons bedrijfsblog. B2B tech focus.',
         'Marketing & Content','["Content Writing","SEO","LinkedIn"]',25,35,'Doorlopend'),
        ('o6','u2','Klantenservice Medewerker',
         'Nederlandstalige klantenservice via e-mail en chat voor onze SaaS klanten.',
         'Klantenservice','["Nederlands","CRM","Communicatie"]',15,22,'Doorlopend'),
    ]
    for o in opdrachten:
        conn.execute("""INSERT INTO opdrachten (id,bedrijf_id,titel,beschrijving,categorie,skills,budget_min,budget_max,duur)
            VALUES (?,?,?,?,?,?,?,?,?)""", o)

    # Some applications
    conn.execute("""INSERT INTO sollicitaties (id,opdracht_id,freelancer_id,motivatie,voorgesteld_tarief,status)
        VALUES ('s1','o1','u3','Ik heb uitgebreide React ervaring en heb vergelijkbare projecten afgerond.',27,'geaccepteerd')""")
    conn.execute("""INSERT INTO sollicitaties (id,opdracht_id,freelancer_id,motivatie,voorgesteld_tarief,status)
        VALUES ('s2','o3','u4','UX redesign is mijn specialiteit. Graag toon ik mijn portfolio.',21,'wachtend')""")
    conn.execute("""INSERT INTO sollicitaties (id,opdracht_id,freelancer_id,motivatie,voorgesteld_tarief,status)
        VALUES ('s3','o2','u5','Data analyse en dashboarding is exact mijn vakgebied.',19,'wachtend')""")

    # A contract
    conn.execute("""INSERT INTO contracten (id,opdracht_id,bedrijf_id,freelancer_id,uurtarief,startdatum,status)
        VALUES ('c1','o1','u1','u3',27,'2025-01-15','actief')""")

    # A timesheet
    conn.execute("""INSERT INTO tijdschriften (id,contract_id,freelancer_id,week_start,uren,omschrijving,status)
        VALUES ('t1','c1','u3','2025-01-15',40,'Setup project, component library bouwen','goedgekeurd')""")
    conn.execute("""INSERT INTO tijdschriften (id,contract_id,freelancer_id,week_start,uren,omschrijving,status)
        VALUES ('t2','c1','u3','2025-01-22',38,'Product paginas, winkelwagen functionaliteit','ingediend')""")

    conn.commit()


# ─── AUTH HELPERS ──────────────────────────────────────────────────────────────

def make_token(user_id, role):
    payload = {'sub': user_id, 'role': role, 'exp': datetime.utcnow() + timedelta(days=7)}
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        if not auth.startswith('Bearer '):
            return jsonify({'error': 'Niet ingelogd'}), 401
        try:
            payload = jwt.decode(auth[7:], SECRET_KEY, algorithms=['HS256'])
            request.user_id = payload['sub']
            request.user_role = payload['role']
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Sessie verlopen'}), 401
        except Exception:
            return jsonify({'error': 'Ongeldig token'}), 401
        return f(*args, **kwargs)
    return decorated

def user_to_dict(row):
    d = dict(row)
    d.pop('password_hash', None)
    if d.get('vaardigheden'):
        try: d['vaardigheden'] = json.loads(d['vaardigheden'])
        except: pass
    return d

def row_to_dict(row):
    d = dict(row)
    for k, v in d.items():
        if isinstance(v, str) and v.startswith('['):
            try: d[k] = json.loads(v)
            except: pass
    return d


# ─── AUTH ROUTES ───────────────────────────────────────────────────────────────

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    required = ['email','password','role','voornaam','achternaam','land']
    for f in required:
        if not data.get(f):
            return jsonify({'error': f'Veld {f} is verplicht'}), 400
    if data['role'] not in ('bedrijf','freelancer'):
        return jsonify({'error': 'Ongeldige rol'}), 400

    pw_hash = bcrypt.hashpw(data['password'].encode(), bcrypt.gensalt()).decode()
    uid = str(uuid.uuid4())
    initials = (data['voornaam'][0] + data['achternaam'][0]).upper()
    colors = ['#E8500A','#0D1F3C','#2A9E4F','#7B61FF','#0EA5E9','#E8500A']
    color = colors[len(data['email']) % len(colors)]

    try:
        conn = get_db()
        conn.execute("""INSERT INTO users (id,email,password_hash,role,voornaam,achternaam,bedrijfsnaam,land,avatar_initials,avatar_color,verified)
            VALUES (?,?,?,?,?,?,?,?,?,?,1)""",
            (uid, data['email'].lower(), pw_hash, data['role'],
             data['voornaam'], data['achternaam'],
             data.get('bedrijfsnaam',''), data['land'], initials, color))
        conn.commit()
        conn.close()
        return jsonify({'token': make_token(uid, data['role']), 'user_id': uid, 'role': data['role']}), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'E-mailadres al in gebruik'}), 409

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email=? AND actief=1", (data.get('email','').lower(),)).fetchone()
    conn.close()
    if not user or not bcrypt.checkpw(data.get('password','').encode(), user['password_hash'].encode()):
        return jsonify({'error': 'Onjuist e-mailadres of wachtwoord'}), 401
    return jsonify({'token': make_token(user['id'], user['role']), 'user_id': user['id'], 'role': user['role']})

@app.route('/api/auth/me', methods=['GET'])
@require_auth
def me():
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id=?", (request.user_id,)).fetchone()
    conn.close()
    if not user: return jsonify({'error': 'Niet gevonden'}), 404
    return jsonify(user_to_dict(user))


# ─── USER ROUTES ───────────────────────────────────────────────────────────────

@app.route('/api/users/<uid>', methods=['GET'])
@require_auth
def get_user(uid):
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    # avg rating
    avg = conn.execute("SELECT AVG(score) as avg, COUNT(*) as cnt FROM beoordelingen WHERE beoordeelde_id=?", (uid,)).fetchone()
    conn.close()
    if not user: return jsonify({'error': 'Niet gevonden'}), 404
    d = user_to_dict(user)
    d['gem_beoordeling'] = round(avg['avg'], 1) if avg['avg'] else None
    d['aantal_beoordelingen'] = avg['cnt']
    return jsonify(d)

@app.route('/api/users/<uid>', methods=['PATCH'])
@require_auth
def update_user(uid):
    if request.user_id != uid:
        return jsonify({'error': 'Geen toegang'}), 403
    data = request.json
    allowed = ['voornaam','achternaam','bedrijfsnaam','land','bio','vaardigheden','uurtarief']
    fields = {k: v for k, v in data.items() if k in allowed}
    if 'vaardigheden' in fields and isinstance(fields['vaardigheden'], list):
        fields['vaardigheden'] = json.dumps(fields['vaardigheden'])
    if not fields: return jsonify({'error': 'Niets om bij te werken'}), 400
    sets = ', '.join(f"{k}=?" for k in fields)
    conn = get_db()
    conn.execute(f"UPDATE users SET {sets} WHERE id=?", (*fields.values(), uid))
    conn.commit()
    user = conn.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    conn.close()
    return jsonify(user_to_dict(user))

@app.route('/api/freelancers', methods=['GET'])
def get_freelancers():
    conn = get_db()
    q = request.args.get('q','')
    land = request.args.get('land','')
    skill = request.args.get('skill','')
    query = "SELECT * FROM users WHERE role='freelancer' AND actief=1"
    params = []
    if q:
        query += " AND (voornaam||' '||achternaam LIKE ? OR bio LIKE ?)"
        params += [f'%{q}%', f'%{q}%']
    if land:
        query += " AND land=?"
        params.append(land)
    if skill:
        query += " AND vaardigheden LIKE ?"
        params.append(f'%{skill}%')
    rows = conn.execute(query, params).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = user_to_dict(r)
        result.append(d)
    return jsonify(result)


# ─── OPDRACHTEN ROUTES ─────────────────────────────────────────────────────────

@app.route('/api/opdrachten', methods=['GET'])
def get_opdrachten():
    conn = get_db()
    q = request.args.get('q','')
    cat = request.args.get('categorie','')
    status = request.args.get('status','open')
    query = """SELECT o.*, u.bedrijfsnaam, u.voornaam as bedrijf_voornaam, u.avatar_initials as bedrijf_initials, u.avatar_color as bedrijf_color
               FROM opdrachten o JOIN users u ON o.bedrijf_id=u.id WHERE o.status=?"""
    params = [status]
    if q:
        query += " AND (o.titel LIKE ? OR o.beschrijving LIKE ?)"
        params += [f'%{q}%', f'%{q}%']
    if cat:
        query += " AND o.categorie=?"
        params.append(cat)
    query += " ORDER BY o.aangemaakt_op DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])

@app.route('/api/opdrachten', methods=['POST'])
@require_auth
def create_opdracht():
    if request.user_role != 'bedrijf':
        return jsonify({'error': 'Alleen bedrijven kunnen opdrachten plaatsen'}), 403
    data = request.json
    required = ['titel','beschrijving','categorie']
    for f in required:
        if not data.get(f): return jsonify({'error': f'{f} is verplicht'}), 400
    oid = str(uuid.uuid4())
    skills = json.dumps(data.get('skills',[])) if isinstance(data.get('skills'), list) else data.get('skills','[]')
    conn = get_db()
    conn.execute("""INSERT INTO opdrachten (id,bedrijf_id,titel,beschrijving,categorie,budget_min,budget_max,duur,skills,deadline)
        VALUES (?,?,?,?,?,?,?,?,?,?)""",
        (oid, request.user_id, data['titel'], data['beschrijving'], data['categorie'],
         data.get('budget_min'), data.get('budget_max'), data.get('duur',''),
         skills, data.get('deadline')))
    conn.commit()
    row = conn.execute("SELECT * FROM opdrachten WHERE id=?", (oid,)).fetchone()
    conn.close()
    return jsonify(row_to_dict(row)), 201

@app.route('/api/opdrachten/<oid>', methods=['GET'])
def get_opdracht(oid):
    conn = get_db()
    row = conn.execute("""SELECT o.*, u.bedrijfsnaam, u.voornaam as bedrijf_voornaam, u.land as bedrijf_land,
        u.avatar_initials as bedrijf_initials, u.avatar_color as bedrijf_color
        FROM opdrachten o JOIN users u ON o.bedrijf_id=u.id WHERE o.id=?""", (oid,)).fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'Niet gevonden'}), 404
    d = row_to_dict(row)
    # count applications
    d['aantal_sollicitaties'] = conn.execute("SELECT COUNT(*) FROM sollicitaties WHERE opdracht_id=?", (oid,)).fetchone()[0]
    conn.close()
    return jsonify(d)

@app.route('/api/opdrachten/<oid>', methods=['PATCH'])
@require_auth
def update_opdracht(oid):
    conn = get_db()
    row = conn.execute("SELECT * FROM opdrachten WHERE id=?", (oid,)).fetchone()
    if not row: return jsonify({'error': 'Niet gevonden'}), 404
    if row['bedrijf_id'] != request.user_id: return jsonify({'error': 'Geen toegang'}), 403
    data = request.json
    allowed = ['titel','beschrijving','status','budget_min','budget_max','duur','deadline']
    fields = {k: v for k, v in data.items() if k in allowed}
    sets = ', '.join(f"{k}=?" for k in fields)
    conn.execute(f"UPDATE opdrachten SET {sets} WHERE id=?", (*fields.values(), oid))
    conn.commit()
    row = conn.execute("SELECT * FROM opdrachten WHERE id=?", (oid,)).fetchone()
    conn.close()
    return jsonify(row_to_dict(row))

@app.route('/api/mijn/opdrachten', methods=['GET'])
@require_auth
def mijn_opdrachten():
    conn = get_db()
    if request.user_role == 'bedrijf':
        rows = conn.execute("SELECT * FROM opdrachten WHERE bedrijf_id=? ORDER BY aangemaakt_op DESC", (request.user_id,)).fetchall()
    else:
        rows = conn.execute("""SELECT o.* FROM opdrachten o
            JOIN sollicitaties s ON s.opdracht_id=o.id
            WHERE s.freelancer_id=? ORDER BY s.ingediend_op DESC""", (request.user_id,)).fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])


# ─── SOLLICITATIES ROUTES ──────────────────────────────────────────────────────

@app.route('/api/opdrachten/<oid>/sollicitaties', methods=['GET'])
@require_auth
def get_sollicitaties(oid):
    conn = get_db()
    opdracht = conn.execute("SELECT * FROM opdrachten WHERE id=?", (oid,)).fetchone()
    if not opdracht: return jsonify({'error':'Niet gevonden'}), 404
    if opdracht['bedrijf_id'] != request.user_id: return jsonify({'error':'Geen toegang'}), 403
    rows = conn.execute("""SELECT s.*, u.voornaam, u.achternaam, u.land, u.bio, u.vaardigheden,
        u.uurtarief, u.avatar_initials, u.avatar_color
        FROM sollicitaties s JOIN users u ON s.freelancer_id=u.id
        WHERE s.opdracht_id=? ORDER BY s.ingediend_op DESC""", (oid,)).fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])

@app.route('/api/opdrachten/<oid>/solliciteer', methods=['POST'])
@require_auth
def solliciteer(oid):
    if request.user_role != 'freelancer':
        return jsonify({'error': 'Alleen freelancers kunnen solliciteren'}), 403
    data = request.json
    sid = str(uuid.uuid4())
    try:
        conn = get_db()
        conn.execute("""INSERT INTO sollicitaties (id,opdracht_id,freelancer_id,motivatie,voorgesteld_tarief)
            VALUES (?,?,?,?,?)""",
            (sid, oid, request.user_id, data.get('motivatie',''), data.get('voorgesteld_tarief')))
        conn.commit()
        conn.close()
        return jsonify({'id': sid}), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Al gesolliciteerd op deze opdracht'}), 409

@app.route('/api/sollicitaties/<sid>', methods=['PATCH'])
@require_auth
def update_sollicitatie(sid):
    conn = get_db()
    sol = conn.execute("""SELECT s.*, o.bedrijf_id FROM sollicitaties s
        JOIN opdrachten o ON s.opdracht_id=o.id WHERE s.id=?""", (sid,)).fetchone()
    if not sol: return jsonify({'error':'Niet gevonden'}), 404
    if sol['bedrijf_id'] != request.user_id: return jsonify({'error':'Geen toegang'}), 403
    data = request.json
    new_status = data.get('status')
    if new_status not in ('geaccepteerd','afgewezen'):
        return jsonify({'error':'Ongeldige status'}), 400
    conn.execute("UPDATE sollicitaties SET status=? WHERE id=?", (new_status, sid))
    if new_status == 'geaccepteerd':
        # auto-create contract
        cid = str(uuid.uuid4())
        conn.execute("""INSERT OR IGNORE INTO contracten (id,opdracht_id,bedrijf_id,freelancer_id,uurtarief,startdatum)
            VALUES (?,?,?,?,?,date('now'))""",
            (cid, sol['opdracht_id'], request.user_id, sol['freelancer_id'], sol['voorgesteld_tarief'] or 0))
        conn.execute("UPDATE opdrachten SET status='in_behandeling' WHERE id=?", (sol['opdracht_id'],))
    conn.commit()
    conn.close()
    return jsonify({'status': new_status})


# ─── CONTRACTEN ROUTES ─────────────────────────────────────────────────────────

@app.route('/api/mijn/contracten', methods=['GET'])
@require_auth
def mijn_contracten():
    conn = get_db()
    if request.user_role == 'bedrijf':
        rows = conn.execute("""SELECT c.*, o.titel as opdracht_titel,
            u.voornaam, u.achternaam, u.land, u.avatar_initials, u.avatar_color
            FROM contracten c JOIN opdrachten o ON c.opdracht_id=o.id
            JOIN users u ON c.freelancer_id=u.id
            WHERE c.bedrijf_id=? ORDER BY c.aangemaakt_op DESC""", (request.user_id,)).fetchall()
    else:
        rows = conn.execute("""SELECT c.*, o.titel as opdracht_titel,
            u.bedrijfsnaam, u.voornaam as bedrijf_voornaam, u.avatar_initials as bedrijf_initials, u.avatar_color as bedrijf_color
            FROM contracten c JOIN opdrachten o ON c.opdracht_id=o.id
            JOIN users u ON c.bedrijf_id=u.id
            WHERE c.freelancer_id=? ORDER BY c.aangemaakt_op DESC""", (request.user_id,)).fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])


# ─── TIJDSCHRIFTEN ROUTES ──────────────────────────────────────────────────────

@app.route('/api/tijdschriften', methods=['GET'])
@require_auth
def get_tijdschriften():
    conn = get_db()
    if request.user_role == 'freelancer':
        rows = conn.execute("""SELECT t.*, o.titel as opdracht_titel, c.uurtarief
            FROM tijdschriften t JOIN contracten c ON t.contract_id=c.id
            JOIN opdrachten o ON c.opdracht_id=o.id
            WHERE t.freelancer_id=? ORDER BY t.week_start DESC""", (request.user_id,)).fetchall()
    else:
        rows = conn.execute("""SELECT t.*, o.titel as opdracht_titel, c.uurtarief,
            u.voornaam, u.achternaam
            FROM tijdschriften t JOIN contracten c ON t.contract_id=c.id
            JOIN opdrachten o ON c.opdracht_id=o.id JOIN users u ON t.freelancer_id=u.id
            WHERE c.bedrijf_id=? ORDER BY t.week_start DESC""", (request.user_id,)).fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])

@app.route('/api/tijdschriften', methods=['POST'])
@require_auth
def create_tijdschrift():
    if request.user_role != 'freelancer':
        return jsonify({'error':'Alleen freelancers'}), 403
    data = request.json
    tid = str(uuid.uuid4())
    conn = get_db()
    conn.execute("""INSERT INTO tijdschriften (id,contract_id,freelancer_id,week_start,uren,omschrijving)
        VALUES (?,?,?,?,?,?)""",
        (tid, data['contract_id'], request.user_id, data['week_start'], data['uren'], data.get('omschrijving','')))
    conn.commit()
    row = conn.execute("SELECT * FROM tijdschriften WHERE id=?", (tid,)).fetchone()
    conn.close()
    return jsonify(row_to_dict(row)), 201

@app.route('/api/tijdschriften/<tid>', methods=['PATCH'])
@require_auth
def update_tijdschrift(tid):
    conn = get_db()
    ts = conn.execute("""SELECT t.*, c.bedrijf_id FROM tijdschriften t
        JOIN contracten c ON t.contract_id=c.id WHERE t.id=?""", (tid,)).fetchone()
    if not ts: return jsonify({'error':'Niet gevonden'}), 404
    if ts['bedrijf_id'] != request.user_id: return jsonify({'error':'Geen toegang'}), 403
    new_status = request.json.get('status')
    if new_status not in ('goedgekeurd','afgewezen'):
        return jsonify({'error':'Ongeldige status'}), 400
    conn.execute("UPDATE tijdschriften SET status=?, behandeld_op=datetime('now') WHERE id=?", (new_status, tid))
    conn.commit()
    conn.close()
    return jsonify({'status': new_status})


# ─── BERICHTEN ROUTES ──────────────────────────────────────────────────────────

@app.route('/api/berichten', methods=['GET'])
@require_auth
def get_berichten():
    conn = get_db()
    rows = conn.execute("""SELECT b.*, u.voornaam, u.achternaam, u.avatar_initials, u.avatar_color
        FROM berichten b JOIN users u ON b.van_id=u.id
        WHERE b.aan_id=? ORDER BY b.verzonden_op DESC LIMIT 50""", (request.user_id,)).fetchall()
    # mark as read
    conn.execute("UPDATE berichten SET gelezen=1 WHERE aan_id=?", (request.user_id,))
    conn.commit()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])

@app.route('/api/berichten', methods=['POST'])
@require_auth
def stuur_bericht():
    data = request.json
    bid = str(uuid.uuid4())
    conn = get_db()
    conn.execute("""INSERT INTO berichten (id,van_id,aan_id,opdracht_id,inhoud)
        VALUES (?,?,?,?,?)""",
        (bid, request.user_id, data['aan_id'], data.get('opdracht_id'), data['inhoud']))
    conn.commit()
    conn.close()
    return jsonify({'id': bid}), 201

@app.route('/api/berichten/ongelezen', methods=['GET'])
@require_auth
def ongelezen_berichten():
    conn = get_db()
    count = conn.execute("SELECT COUNT(*) FROM berichten WHERE aan_id=? AND gelezen=0", (request.user_id,)).fetchone()[0]
    conn.close()
    return jsonify({'count': count})


# ─── DASHBOARD STATS ───────────────────────────────────────────────────────────

@app.route('/api/dashboard/stats', methods=['GET'])
@require_auth
def dashboard_stats():
    conn = get_db()
    uid = request.user_id
    if request.user_role == 'bedrijf':
        open_opdrachten = conn.execute("SELECT COUNT(*) FROM opdrachten WHERE bedrijf_id=? AND status='open'", (uid,)).fetchone()[0]
        actieve_contracten = conn.execute("SELECT COUNT(*) FROM contracten WHERE bedrijf_id=? AND status='actief'", (uid,)).fetchone()[0]
        open_tijdschriften = conn.execute("""SELECT COUNT(*) FROM tijdschriften t JOIN contracten c ON t.contract_id=c.id
            WHERE c.bedrijf_id=? AND t.status='ingediend'""", (uid,)).fetchone()[0]
        totaal_uren = conn.execute("""SELECT COALESCE(SUM(t.uren),0) FROM tijdschriften t JOIN contracten c ON t.contract_id=c.id
            WHERE c.bedrijf_id=? AND t.status='goedgekeurd'""", (uid,)).fetchone()[0]
        stats = {'open_opdrachten': open_opdrachten, 'actieve_contracten': actieve_contracten,
                 'open_tijdschriften': open_tijdschriften, 'goedgekeurde_uren': round(totaal_uren, 1)}
    else:
        actieve_sollicitaties = conn.execute("SELECT COUNT(*) FROM sollicitaties WHERE freelancer_id=? AND status='wachtend'", (uid,)).fetchone()[0]
        actieve_contracten = conn.execute("SELECT COUNT(*) FROM contracten WHERE freelancer_id=? AND status='actief'", (uid,)).fetchone()[0]
        totaal_uren = conn.execute("SELECT COALESCE(SUM(uren),0) FROM tijdschriften WHERE freelancer_id=? AND status='goedgekeurd'", (uid,)).fetchone()[0]
        verdiensten = conn.execute("""SELECT COALESCE(SUM(t.uren * c.uurtarief),0) FROM tijdschriften t
            JOIN contracten c ON t.contract_id=c.id WHERE t.freelancer_id=? AND t.status='goedgekeurd'""", (uid,)).fetchone()[0]
        stats = {'actieve_sollicitaties': actieve_sollicitaties, 'actieve_contracten': actieve_contracten,
                 'goedgekeurde_uren': round(totaal_uren, 1), 'totaal_verdiensten': round(verdiensten, 2)}
    conn.close()
    return jsonify(stats)


# ─── BEOORDELINGEN ─────────────────────────────────────────────────────────────

@app.route('/api/beoordelingen', methods=['POST'])
@require_auth
def create_beoordeling():
    data = request.json
    bid = str(uuid.uuid4())
    conn = get_db()
    try:
        conn.execute("""INSERT INTO beoordelingen (id,contract_id,beoordelaar_id,beoordeelde_id,score,commentaar)
            VALUES (?,?,?,?,?,?)""",
            (bid, data['contract_id'], request.user_id, data['beoordeelde_id'], data['score'], data.get('commentaar','')))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'error': 'Al beoordeeld'}), 409
    conn.close()
    return jsonify({'id': bid}), 201


# ─── SERVE FRONTEND ────────────────────────────────────────────────────────────

@app.route('/')
@app.route('/<path:path>')
def serve(path=''):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

if __name__ == '__main__':
    init_db()
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_ENV') == 'development'
    print(f"✅ WerkBrug gestart op http://localhost:{port}")
    app.run(debug=debug, host='0.0.0.0', port=port)
else:
    # Called by gunicorn — still need to init DB
    init_db()
