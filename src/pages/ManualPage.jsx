export default function ManualPage() {
  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Manuel</h1>
          <p className="page-lead">
            Mode d’emploi rapide de fata — Dynamic Spin Wheel.
          </p>
        </div>
      </div>

      <div className="manual-layout">
        <section className="panel">
          <h2>1. Configurer la roue</h2>
          <p className="muted">
            Sur l’écran Configuration, ajoutez vos éléments (prix, lots, etc.), leurs quantités,
            couleurs et règles de répartition.
          </p>
          <ul className="manual-list">
            <li>
              <strong>Variable</strong> — la portion suit la quantité restante.
            </li>
            <li>
              <strong>Fixe</strong> — vous définissez un pourcentage ; choisissez conservation
              (portion stable) ou redistribution (portion qui baisse avec la quantité).
            </li>
            <li>
              L’aperçu des proportions se met à jour en direct. Quand tout est valide, lancez la
              roue.
            </li>
          </ul>
        </section>

        <section className="panel">
          <h2>2. Sauvegarder une configuration</h2>
          <p className="muted">
            Donnez un nom à la roue actuelle pour la réutiliser plus tard. Vous pourrez la
            restaurer à l’identique ou avec les quantités initiales.
          </p>
        </section>

        <section className="panel">
          <h2>3. Lancer un tirage</h2>
          <p className="muted">
            Sur l’écran Roue, cliquez sur le bouton de lancement. La roue s’arrête sur le résultat
            déjà choisi par le moteur (selon les proportions affichées).
          </p>
          <ul className="manual-list">
            <li>
              <strong>Valider</strong> — le prix est confirmé, la quantité diminue, la roue se
              recalcule.
            </li>
            <li>
              <strong>Invalider</strong> — le tirage reste visible dans l’historique, sans toucher
              aux quantités. Vous pouvez retirer immédiatement.
            </li>
            <li>
              Tant qu’aucune décision n’est prise, navigation et édition restent bloquées.
            </li>
          </ul>
        </section>

        <section className="panel">
          <h2>4. Modifier pendant la session</h2>
          <p className="muted">
            L’icône crayon sur la roue ouvre le panneau d’édition : ajout, suppression, quantités,
            modes, couleurs. Les changements s’appliquent au prochain tirage et apparaissent dans
            l’historique sous « Modifications en plein tirage ».
          </p>
        </section>

        <section className="panel">
          <h2>5. Historique</h2>
          <p className="muted">Trois traces utiles, rien d’autre :</p>
          <ul className="manual-list">
            <li>les résultats des tirages (validés ou invalidés) ;</li>
            <li>les roues que vous avez sauvegardées ;</li>
            <li>les modifications faites depuis la roue en session.</li>
          </ul>
        </section>

        <section className="panel">
          <h2>6. Sauvegarde locale</h2>
          <p className="muted">
            Les données restent dans le navigateur. Le bouton Exporter propose JSON, CSV, Excel ou
            PDF. L’import reste en JSON uniquement. Le thème clair ou sombre se règle également
            depuis l’en-tête.
          </p>
        </section>
      </div>
    </section>
  )
}
