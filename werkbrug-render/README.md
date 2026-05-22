# WerkBrug 🌉
**Dé Nederlandstalige outsourcing marktplaats**

Slim uitbesteden voor Nederlandse/Belgische bedrijven · Wereldwijd freelancen

---

## 🚀 Snel starten

### Vereisten
- Python 3.8+

### Installatie
```bash
# 1. Installeer dependencies
pip install flask flask-cors bcrypt pyjwt

# 2. Start het platform
python start.py
```

Open **http://localhost:5000** in je browser.

---

## 🔑 Demo accounts

| Rol        | E-mail                | Wachtwoord  |
|------------|-----------------------|-------------|
| 🏢 Bedrijf  | jan@techbouw.nl       | Demo1234!   |
| 🏢 Bedrijf  | sara@aexco.be         | Demo1234!   |
| 💼 Freelancer | luka@gmail.com      | Demo1234!   |
| 💼 Freelancer | anna@design.pl      | Demo1234!   |
| 💼 Freelancer | fatima@dev.ma       | Demo1234!   |

---

## 🏗 Architectuur

```
werkbrug/
├── backend/
│   ├── app.py          # Flask REST API + SQLite database
│   └── werkbrug.db     # SQLite database (auto-aangemaakt)
├── frontend/
│   ├── index.html      # SPA shell
│   ├── css/app.css     # Volledige stylesheet
│   └── js/
│       ├── api.js          # API client (alle fetch calls)
│       ├── auth.js         # Auth + login/register modals
│       ├── app.js          # Router, nav, utilities
│       └── pages/
│           ├── home.js         # Landingspagina
│           ├── opdrachten.js   # Opdrachten lijst + detail + nieuw
│           ├── freelancers.js  # Freelancers + profielpagina
│           └── dashboard.js    # Dashboard met alle sub-pagina's
└── start.py            # Start script
```

---

## 📡 REST API

### Auth
| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| POST | `/api/auth/register` | Nieuw account aanmaken |
| POST | `/api/auth/login` | Inloggen → JWT token |
| GET  | `/api/auth/me` | Eigen profiel ophalen |

### Gebruikers
| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| GET  | `/api/freelancers` | Lijst freelancers (met filters) |
| GET  | `/api/users/:id` | Gebruikersprofiel |
| PATCH | `/api/users/:id` | Profiel bijwerken |

### Opdrachten
| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| GET  | `/api/opdrachten` | Lijst opdrachten (open) |
| POST | `/api/opdrachten` | Nieuwe opdracht plaatsen |
| GET  | `/api/opdrachten/:id` | Opdracht detail |
| PATCH | `/api/opdrachten/:id` | Opdracht bijwerken/sluiten |
| GET  | `/api/mijn/opdrachten` | Mijn opdrachten |

### Sollicitaties
| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| GET  | `/api/opdrachten/:id/sollicitaties` | Sollicitaties per opdracht |
| POST | `/api/opdrachten/:id/solliciteer` | Solliciteren |
| PATCH | `/api/sollicitaties/:id` | Accepteren/afwijzen |

### Contracten & Tijdschriften
| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| GET  | `/api/mijn/contracten` | Mijn contracten |
| GET  | `/api/tijdschriften` | Tijdschriften overzicht |
| POST | `/api/tijdschriften` | Nieuw tijdschrift indienen |
| PATCH | `/api/tijdschriften/:id` | Goedkeuren/afwijzen |

### Berichten & Dashboard
| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| GET  | `/api/berichten` | Inbox |
| POST | `/api/berichten` | Bericht versturen |
| GET  | `/api/dashboard/stats` | Dashboard statistieken |

---

## ✨ Features

- **Rollen**: Bedrijf (opdrachtgever) & Freelancer
- **Opdrachten**: plaatsen, zoeken, filteren op categorie
- **Sollicitaties**: indienen, accepteren/afwijzen, automatisch contract
- **Contracten**: aangemaakt bij acceptatie, uurtarief vastgelegd
- **Tijdschriften**: uren invoeren, goedkeuren/afwijzen, totaal berekening
- **Berichten**: intern berichtensysteem
- **Dashboard**: statistieken, recente activiteit
- **Profiel**: bewerken, skills, beoordeling-gemiddelde
- **Auth**: JWT-tokens, bcrypt wachtwoord hashing
- **GDPR-ready**: geen externe trackers, alles lokaal

---

## 🔜 Uitbreidingsideeën

- E-mail notificaties (Flask-Mail)
- Stripe betalingsintegratie
- Admin panel
- Mobiele app (React Native)
- AI-matching engine
- Video interviews
- Escrow betalingen

---

*WerkBrug B.V. · Amsterdam · 2025*
