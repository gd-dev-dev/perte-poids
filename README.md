# Équilibre 🌿 — Mon programme minceur

Application web progressive (PWA) de suivi minceur personnalisée, avec IA pour l'analyse des repas.

---

## 🚀 Déploiement en 5 étapes

### Étape 1 — GitHub
1. Va sur [github.com](https://github.com) → "New repository"
2. Nom : `equilibre` · Private ✓ · Create
3. Sur ton ordi, ouvre un terminal dans le dossier `equilibre/` :
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/TON_USERNAME/equilibre.git
git push -u origin main
```

### Étape 2 — Clé API Anthropic
1. Va sur [console.anthropic.com](https://console.anthropic.com)
2. API Keys → Create Key → Copie la clé (commence par `sk-ant-...`)

### Étape 3 — Vercel
1. Va sur [vercel.com](https://vercel.com) → Sign up avec GitHub
2. "Add New Project" → Importe ton repo `equilibre`
3. Framework : **Create React App** (détecté automatiquement)
4. **Environment Variables** → Ajoute :
   - Name : `REACT_APP_ANTHROPIC_KEY`
   - Value : ta clé `sk-ant-...`
5. Deploy → ⏳ ~2 minutes

### Étape 4 — Sur ton téléphone
1. Ouvre l'URL Vercel dans Safari (iPhone) ou Chrome (Android)
2. iPhone : bouton Partager → "Sur l'écran d'accueil"
3. Android : menu ⋮ → "Ajouter à l'écran d'accueil"
→ L'app s'ouvre comme une vraie appli, plein écran, sans barre de navigation

### Étape 5 — Mises à jour
À chaque modification :
```bash
git add .
git commit -m "Mise à jour"
git push
```
Vercel redéploie automatiquement en ~1 minute.

---

## 🔒 Sécurité
- Tes données sont stockées **localement** sur ton téléphone (localStorage)
- La clé API ne doit **jamais** être dans le code — elle est dans les variables Vercel
- Le fichier `.env.local` est dans `.gitignore` — il ne sera jamais sur GitHub

---

## ✨ Fonctionnalités
- 📊 Dashboard : poids départ / théorique / visé / date d'objectif
- 🔥 Calcul métabolisme de base Harris-Benedict
- 🎯 Cible calorique pour perte douce et durable
- 📸 Analyse photo des repas par IA (Claude Vision)
- ✏️ Saisie texte libre ("poulet 200g" → calories calculées)
- 🏷️ Mode étiquette (kcal/100g × grammes)
- 🔢 Ajout direct de calories
- ⚖️ Pesée à n'importe quelle date + historique
- 📈 Courbe de poids réel vs objectif
- 💧 Compteur d'hydratation
- 🎯 Score /10 quotidien
- ⚠️ Alertes dépassement avec conseils
- 🤖 Coach IA personnalisé (analyse tes données réelles)
- 📊 Bilan hebdomadaire automatique
- 💡 Conseils nutrition & substitutions
- 📅 Rattrapage : ajout de repas sur dates passées
- 🌅☀️🌙 Catégories repas (matin/midi/soir/snack)
