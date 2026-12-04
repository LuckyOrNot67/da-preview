#!/usr/bin/env bash
# Sauvegarde sur GitHub : récupère ce qui a changé en ligne, ajoute le travail local, pousse sur main.
# Ne laisse JAMAIS le dépôt bloqué au milieu d'un « rebase » : soit ça passe, soit tout est remis comme avant.
# - entreprise/journal.jsonl : fusion « union » (.gitattributes) : on garde les lignes des deux côtés.
# - entreprise/etat.json : fichier fabriqué : on garde le nôtre puis on le reconstruit.
# Deux façons (règle de Lucas, 2026-12-04) :
#   bash outils/publier.sh "message"        → ENVOI (clic sur le voyant GitHub du QG) : en cas de conflit, la version du Mac gagne, puis on pousse.
#   bash outils/publier.sh --github-gagne   → RATTRAPAGE (au lancement, lancer.sh) : en cas de conflit, la version de GitHub gagne ; rien n'est poussé.
#     Le travail du Mac est d'abord enregistré (commit) : rien n'est perdu, il reste dans l'historique.
set -u
cd "$(dirname "$0")/.."
GAGNANT=mac; [ "${1:-}" = "--github-gagne" ] && { GAGNANT=github; shift; }
# pendant un « rebase », « ours » = GitHub et « theirs » = le travail du Mac
if [ "$GAGNANT" = github ]; then COTE=ours; else COTE=theirs; fi
export GIT_EDITOR=true GIT_TERMINAL_PROMPT=0
git config merge.qg-etat.name "état du QG : garder le nôtre, il est reconstruit"
git config merge.qg-etat.driver true

en_rebase() { [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; }

# Contrôle de secrets : cherche des motifs de clé ou de mot de passe dans les lignes AJOUTÉES de ce qui va partir.
# N'affiche jamais le secret, seulement le fichier et le type trouvé. Retour : 0 = rien, 1 = secret trouvé, 2 = contrôle impossible.
controle_secrets() {
  local tmp ligne nom motif trouves fichier rc=0
  tmp=$(mktemp 2>/dev/null) || { echo "Contrôle de sécurité impossible : rien n'est publié."; return 2; }
  git diff --cached -U0 --no-color --no-ext-diff \
    | awk '/^\+\+\+ /{ f = substr($0, 7); next } /^\+/{ print f "\t" substr($0, 2) }' > "$tmp"
  while IFS= read -r ligne; do
    nom=${ligne%%@@*}; motif=${ligne#*@@}
    trouves=$(grep -iE -- "$motif" "$tmp" 2>/dev/null | cut -f1 | sort -u)
    if [ -n "$trouves" ]; then
      printf '%s\n' "$trouves" | while IFS= read -r fichier; do
        echo "Secret possible (« $nom ») dans : $fichier"
      done
      rc=1
    fi
  done <<'MOTIFS'
Clé Anthropic@@sk-ant-[A-Za-z0-9_-]{20,}
Jeton GitHub@@gh[pousr]_[A-Za-z0-9]{30,}
Jeton GitHub (précis)@@github_pat_[A-Za-z0-9_]{30,}
Clé privée@@-----BEGIN [A-Z ]*PRIVATE KEY-----
Clé AWS@@AKIA[0-9A-Z]{16}
Jeton Slack@@xox[bpaors]-[A-Za-z0-9-]{10,}
Clé OpenAI@@sk-[A-Za-z0-9]{32,}
Mot de passe en clair@@(password|passwd|mot_de_passe)["']?[[:space:]]*[=:][[:space:]]*["']?[^[:space:]"'$<{(.[]{6,}
MOTIFS
  rm -f "$tmp"
  if [ $rc -eq 1 ]; then
    echo "Publication annulée : retire ce secret du fichier (il ne doit jamais aller sur GitHub), puis relance la sauvegarde. Rien n'a été envoyé."
  fi
  return $rc
}

# Termine un rebase en cours sans JAMAIS échouer sur un conflit :
#  - journal.jsonl : lignes des deux côtés ; etat.json : reconstruit ;
#  - tout autre fichier : on garde la version du Mac (là où Lucas travaille), noté dans entreprise/.conflits.log.
resoudre() {
  local n=0 f
  while en_rebase; do
    n=$((n + 1)); [ $n -gt 200 ] && { git rebase --abort; return 1; }
    for f in $(git diff --name-only --diff-filter=U); do
      case "$f" in
        entreprise/journal.jsonl) python3 outils/fusion_journal.py || git checkout -q --theirs -- "$f" ;;
        entreprise/etat.json) git checkout -q --ours -- "$f" 2>/dev/null ;;
        *) git checkout -q --$COTE -- "$f" 2>/dev/null; echo "$(date '+%F %T') conflit réglé (version $GAGNANT gardée) : $f" >> entreprise/.conflits.log ;;
      esac
      if [ -e "$f" ]; then git add -- "$f"; else git rm -q --cached -- "$f" 2>/dev/null; fi
    done
    git -c core.editor=true rebase --continue >/dev/null 2>&1 || { git diff --name-only --diff-filter=U | grep -q . || git rebase --skip >/dev/null 2>&1; } || true
  done
  return 0
}

resoudre || echo "Un ancien blocage a été annulé (rien n'est perdu)."
# Avant le pull : silencieux (des ATTENTION périmés, déjà réglés en ligne, inquiéteraient Lucas pour rien).
python3 outils/qg.py construire >/dev/null 2>&1
git add -A
# Un message de Lucas pas encore traité (nouveau fichier dans entreprise/boite/) ne part pas sur GitHub :
# sinon le secours en ligne (max.yml) le traiterait en même temps que le Mac.
git diff --cached --name-only --diff-filter=A -z -- entreprise/boite | xargs -0 -r git reset -q --
# Rien ne part (ni commit, ni envoi) si un secret est trouvé : on retire tout de l'index, le travail reste sur le Mac.
if ! controle_secrets; then git reset -q --; exit 2; fi
git diff --cached --quiet || git commit -qm "${1:-Sauvegarde du QG}"
# Rattrapage : on garde un repère sur le travail du Mac tel qu'il était (branche locale « avant-rattrapage »), au cas où GitHub gagne sur un fichier.
[ "$GAGNANT" = github ] && git branch -f avant-rattrapage HEAD >/dev/null 2>&1
for i in 1 2 3 4; do
  if git pull -q --rebase -X $COTE origin main >/dev/null 2>&1 || resoudre; then
    # Après le pull : la sortie normale est cachée, les ATTENTION à jour restent visibles.
    python3 outils/qg.py construire >/dev/null
    git diff --quiet -- entreprise/etat.json || { git add entreprise/etat.json; git commit -qm "QG : état reconstruit"; }
    if [ "$GAGNANT" = github ]; then echo "Rattrapé : le Mac a la version de GitHub (rien n'est envoyé)."; exit 0; fi
    if [ -z "$(git log origin/main..HEAD --oneline 2>/dev/null)" ]; then echo "Publié."; exit 0; fi
    sortie=$(git push -q origin main 2>&1) && { echo "Publié."; exit 0; }
    case "$sortie" in *Authentication*|*"could not read Username"*|*"Permission denied"*|*403*)
      echo "GitHub refuse la connexion depuis ce Mac : tape  git push  une fois dans ce dossier pour te reconnecter."; exit 1 ;; esac
  fi
  sleep $((i * 3))
done
# Les 4 essais ont échoué : on montre quand même les ATTENTION de la version du Mac.
python3 outils/qg.py construire >/dev/null
echo "Échec de la sauvegarde (le travail reste sur le Mac)."; exit 1
