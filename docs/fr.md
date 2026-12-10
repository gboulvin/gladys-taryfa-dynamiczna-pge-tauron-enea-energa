# Taryfa dynamiczna

Tarifs dynamiques de l'électricité, obligatoires en Pologne depuis 2024 (PGE, Tauron, Enea, Energa). L'intégration lit le prix du marché du jour suivant (PSE, tranches de 15 minutes, publié pour le lendemain en début d'après-midi) et en tire le prix que vous payez, avec des périodes bon marché et chères pour vos automatisations.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Taryfa dynamiczna** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

Le service est dans le cloud (API ouverte de PSE, ni compte ni clé) et destiné à la Pologne.

## Configuration

- **Marge du fournisseur (PLN/kWh, HT)** : ajoutée au prix du marché avant TVA.
- **TVA (%)** : 23 % pour les particuliers.
- **Heures creuses / Heures chères par jour** : nombre d'heures les moins chères / les plus chères de la journée qui marquent une période bon marché / chère.
- **Intervalle de rafraîchissement (s)** : une minute minimum.

Le bouton **Tester la connexion à PSE** lit les prix maintenant et affiche le prix actuel.

## Utilisation

Un appareil **Dynamic tariff (Poland)** apparaît dans l'onglet Découverte. Créez-le pour obtenir : prix actuel, prix suivant, prix minimum, maximum et moyen du jour (en PLN/kWh), et les états binaires **Cheap period** et **Expensive period**. Les prix sont le prix du marché plus votre marge, TVA comprise.

Le prix du marché est le prix du jour suivant de PSE (RCE), qui suit le marché TGE sur lequel reposent les tarifs dynamiques ; la formule exacte de votre fournisseur peut différer, d'où le réglage de marge.

## Scènes et tableaux de bord

**Déclencheurs**

- _Niveau de prix modifié_ : le prix passe au niveau bas, normal ou élevé (filtre sur le nouveau niveau ; variables : niveau, niveau précédent, prix).
- _Prix de demain publiés_ : variables date, prix le plus bas, le plus haut et moyen.

**Actions**

- _Actualiser les prix_ : renvoie le prix et le niveau actuels.
- _Trouver la période la moins chère_ : pour une durée en heures, renvoie début, fin, prix moyen et minutes avant le début.

**Widget** _Tarif dynamique_ : prix actuel et suivant en direct, courbe d'aujourd'hui et de demain, niveau, plage du jour, 3 heures les moins chères et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/issues).
