// BAT adsmove : clic (ou glisser-déposer) sur un emplacement pour y mettre une image, clic sur une case pour la cocher.
// Les images restent dans la page ouverte (rien n'est envoyé) : enregistrer en PDF pour les garder.
(function () {
  var choix = document.createElement('input');
  choix.type = 'file'; choix.accept = 'image/*'; choix.hidden = true;
  document.body.appendChild(choix);
  var cible = null;

  function poser(slot, fichier) {
    if (!fichier || !/^image\//.test(fichier.type)) return;
    var lecteur = new FileReader();
    lecteur.onload = function () {
      slot.style.backgroundImage = 'url("' + lecteur.result + '")';
      slot.classList.add('plein');
    };
    lecteur.readAsDataURL(fichier);
  }

  choix.addEventListener('change', function () {
    if (cible && choix.files[0]) poser(cible, choix.files[0]);
    choix.value = '';
  });

  document.querySelectorAll('.slot').forEach(function (slot) {
    slot.setAttribute('contenteditable', 'false');
    slot.title = 'Clic : choisir une image · Alt+clic : vider';
    slot.addEventListener('click', function (e) {
      if (e.altKey) { slot.style.backgroundImage = ''; slot.classList.remove('plein'); return; }
      cible = slot; choix.click();
    });
    slot.addEventListener('dragover', function (e) { e.preventDefault(); slot.classList.add('survol'); });
    slot.addEventListener('dragleave', function () { slot.classList.remove('survol'); });
    slot.addEventListener('drop', function (e) {
      e.preventDefault(); slot.classList.remove('survol');
      poser(slot, e.dataTransfer.files[0]);
    });
  });

  document.querySelectorAll('.case').forEach(function (c) {
    c.setAttribute('contenteditable', 'false');
    c.addEventListener('click', function () { c.classList.toggle('coche'); });
  });
})();
