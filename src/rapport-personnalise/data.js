// Données extraites de https://observatoire.enedis.fr (pages /indicateur/<slug>) en novembre 2026.
// Les visuels des graphiques sont de simples captures d'écran du site (assets/charts), non recodées.
window.OFTE = {
  territory: { short: "CA Le Grand Périgueux", crumbs: ["France", "Nouvelle-Aquitaine", "Dordogne", "CA Le Grand Péri…"] },
  limit: 20,
  themes: ["Consommation d'énergie", "Production d'énergie", "Mobilité électrique", "Autoconsommation"],
  charts: [
    {
      id: "conso-secteur", theme: "Consommation d'énergie",
      indicator: "Consommation d'électricité par secteur d'activité",
      slug: "consommation-delectricite-par-secteur-dactivite",
      views: ["Secteur d'activité et prospective", "Secteur d'activité", "Ratio de production / consommation d'électricité"],
      title: "Évolution de la consommation d'électricité par secteur d'activité et trajectoire prospective",
      network: "Tous réseaux", partial: false,
      img: "assets/charts/conso-secteur.jpg",
      source: "Consommation d'électricité mesurée (sans correction des effets du climat) · Source : Agence ORE – au 01.01.2026 · Périmètre géographique : France y compris Corse/DROM",
      filters: [
        { key: "affichage", label: "Affichage", options: ["Consommation", "Nombre de sites"], def: "Consommation" },
        { key: "perimetre", label: "Périmètre des données", options: ["Réseau Enedis", "Tous réseaux"], def: "Tous réseaux" },
        { key: "climat", label: "Correction climatique", options: ["Oui", "Non"], def: "Non" },
        { key: "repr", label: "Représentation", options: ["Évolution", "Carte"], def: "Évolution" }
      ]
    },
    {
      id: "chauffage-taux", theme: "Consommation d'énergie",
      indicator: "Chauffage et climatisation des logements",
      slug: "chauffage-et-climatisation-des-logements",
      views: ["Taux de chauffage électrique", "Part des logements chauffés à l'électricité", "Consommation annuelle moyenne résidentielle"],
      title: "Taux de chauffage électrique dans les résidences principales",
      network: "Tous réseaux", partial: false,
      img: "assets/charts/chauffage-taux.jpg",
      source: "Source : INSEE – au 16.10.2025 (enquête logement 2022) · Périmètre : résidences principales en France continentale",
      filters: []
    },
    {
      id: "mix-conso", theme: "Consommation d'énergie",
      indicator: "Mix de consommation d'énergies",
      slug: "mix-de-consommation-denergies",
      views: ["Répartition de la consommation d'électricité et de gaz", "Consommation d'énergie finale et par pays dans l'UE"],
      title: "Répartition de la consommation d'électricité et de gaz",
      network: "Tous réseaux", partial: false, unavailable: true,
      img: "assets/charts/mix-conso.jpg",
      source: "",
      filters: []
    },
    {
      id: "prod-filiere", theme: "Production d'énergie",
      indicator: "Production d'électricité par filière",
      slug: "production-delectricite-par-filiere",
      views: ["Production d'électricité par filière", "Ratio de production / consommation d'électricité"],
      title: "Évolution de la production d'électricité par filière",
      network: "Tous réseaux", partial: false,
      img: "assets/charts/prod-filiere.jpg",
      source: "",
      filters: [
        { key: "affichage", label: "Affichage", options: ["Nombre d'installations", "Énergie produite", "Puissance installée"], def: "Énergie produite" },
        { key: "reseau", label: "Réseau", options: ["Tout (RPD + RPT)", "Réseau public de Distribution"], def: "Tout (RPD + RPT)" }
      ]
    },
    {
      id: "parc-vehicules", theme: "Mobilité électrique",
      indicator: "Parc des véhicules légers et lourds",
      slug: "parc-des-vehicules-legers-et-lourds",
      views: ["Véhicules légers", "Véhicules lourds"],
      title: "Évolution du parc de véhicules légers",
      network: "Tous réseaux", partial: false,
      img: "assets/charts/parc-vehicules-legers.jpg",
      source: "",
      filters: [
        { key: "type", label: "Type de véhicule", options: ["Tous", "VP", "VUL"], def: "Tous" },
        { key: "donnee", label: "Donnée", options: ["Nb de véhicules", "VE+VHR par PdCh OaP"], def: "Nb de véhicules" },
        { key: "detenteur", label: "Détenteur" /* libellé à confirmer */, options: ["Tous", "Chez les particuliers", "Dans les sociétés"], def: "Tous" },
        { key: "repr", label: "Représentation", options: ["Évolution", "Carte"], def: "Évolution" }
      ]
    },
    {
      id: "irve-points", theme: "Mobilité électrique",
      indicator: "Bornes de recharge (IRVE)",
      slug: "bornes-de-recharge-irve",
      views: ["Points de charge et puissance installée associée", "Temps de recharge"],
      title: "Évolution du nombre de points de charge et de la puissance installée associée",
      network: "Tous réseaux", partial: false,
      img: "assets/charts/irve-points-charge.jpg",
      source: "",
      filters: [
        { key: "filtrer", label: "Filtrer par", options: ["Nombre de points de charge", "Puissance installée"], def: "Nombre de points de charge" },
        { key: "repr", label: "Représentation", options: ["Évolution", "Carte"], def: "Évolution" }
      ]
    },
    {
      id: "autoconso-indiv", theme: "Autoconsommation",
      indicator: "Autoconsommation individuelle",
      slug: "autoconsommation-individuelle",
      views: ["Installations photovoltaïques en autoconso. individuelle", "Part des installations photovoltaïques en autoconso. individuelle"],
      title: "Évolution des installations photovoltaïques en autoconsommation individuelle",
      network: "Réseau Enedis : couverture partielle", partial: true,
      img: "assets/charts/autoconso-individuelle.jpg",
      source: "Source : Enedis Open Data – au 20.10.2026 · Périmètre : France continentale, réseau exploité par Enedis",
      filters: [
        { key: "filtrer", label: "Filtrer par", options: ["Nombre d'installations", "Puissance installée"], def: "Nombre d'installations" },
        { key: "repr", label: "Représentation", options: ["Évolution", "Carte"], def: "Évolution" }
      ]
    }
  ]
};
