//! Bâtiments du village et forts ennemis.

use serde::{Deserialize, Serialize};

pub const MAX_LEVEL: u8 = 5;
const HOUR_S: i64 = 3600;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Chateau,
    Mine,
    Caserne,
    Tour,
    Biblio,
    /// Seulement dans les forts ennemis.
    Hutte,
}

impl Kind {
    /// Les bâtiments que le joueur peut construire.
    pub const ALL: [Kind; 5] = [Kind::Chateau, Kind::Mine, Kind::Caserne, Kind::Tour, Kind::Biblio];

    pub fn name(self) -> &'static str {
        match self {
            Kind::Chateau => "Château",
            Kind::Mine => "Mine d'or",
            Kind::Caserne => "Caserne",
            Kind::Tour => "Tour de garde",
            Kind::Biblio => "Bibliothèque",
            Kind::Hutte => "Hutte",
        }
    }

    /// Case sur un damier de 3 sur 3 vu en biais : colonne, ligne.
    pub fn spot(self) -> (u8, u8) {
        match self {
            Kind::Chateau => (1, 1),
            Kind::Mine => (0, 2),
            Kind::Caserne => (2, 0),
            Kind::Tour => (0, 0),
            Kind::Biblio => (2, 2),
            Kind::Hutte => (1, 2),
        }
    }

    pub fn price(self, level: u8) -> u32 {
        let prices = match self {
            Kind::Chateau => [0, 60, 140, 260, 420],
            Kind::Caserne | Kind::Tour => [25, 60, 120, 200, 320],
            _ => [20, 50, 100, 180, 300],
        };
        prices[usize::from(level.clamp(1, MAX_LEVEL)) - 1]
    }

    pub fn effect(self, level: u8) -> String {
        match self {
            Kind::Chateau => format!("Les autres bâtiments peuvent monter jusqu'au niveau {level}."),
            Kind::Mine => format!("Produit {} pièces par heure et en garde {}.", level * 6, level * 24),
            Kind::Caserne => {
                format!("Contre les forts, 3 bonnes réponses de suite font un super coup de {}.", level + 1)
            }
            Kind::Tour if level == 1 => "Contre les forts, 1 bouclier protège tes troupes des erreurs.".into(),
            Kind::Tour => format!("Contre les forts, {level} boucliers protègent tes troupes des erreurs."),
            Kind::Biblio => format!("Donne {} % d'expérience en plus.", level * 10),
            Kind::Hutte => String::new(),
        }
    }
}

/// Niveau de chaque bâtiment ; 0 veut dire « pas encore construit ».
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Village {
    pub chateau: u8,
    pub mine: u8,
    pub caserne: u8,
    pub tour: u8,
    pub biblio: u8,
}

impl Default for Village {
    fn default() -> Self {
        Self { chateau: 1, mine: 0, caserne: 0, tour: 0, biblio: 0 }
    }
}

impl Village {
    pub fn level(&self, kind: Kind) -> u8 {
        match kind {
            Kind::Chateau => self.chateau,
            Kind::Mine => self.mine,
            Kind::Caserne => self.caserne,
            Kind::Tour => self.tour,
            Kind::Biblio => self.biblio,
            Kind::Hutte => 0,
        }
    }

    pub fn raise(&mut self, kind: Kind) {
        match kind {
            Kind::Chateau => self.chateau += 1,
            Kind::Mine => self.mine += 1,
            Kind::Caserne => self.caserne += 1,
            Kind::Tour => self.tour += 1,
            Kind::Biblio => self.biblio += 1,
            Kind::Hutte => {}
        }
    }

    /// Aucun bâtiment ne dépasse le château.
    pub fn clean(&mut self) {
        self.chateau = self.chateau.clamp(1, MAX_LEVEL);
        for level in [&mut self.mine, &mut self.caserne, &mut self.tour, &mut self.biblio] {
            *level = (*level).min(self.chateau);
        }
    }

    /// Or produit par la mine entre `since` et `now`, en millisecondes.
    pub fn mine_gold(&self, since: i64, now: i64) -> u32 {
        let level = i64::from(self.mine);
        let made = now.saturating_sub(since).max(0) / 1000 * level * 6 / HOUR_S;
        made.min(level * 24) as u32
    }

    /// Le village comme champ de bataille : même solidité pour tous, pour rester juste.
    pub fn field(&self) -> Vec<Target> {
        [Kind::Mine, Kind::Caserne, Kind::Tour, Kind::Biblio, Kind::Chateau]
            .into_iter()
            .map(|kind| {
                let hp = if kind == Kind::Chateau { 4 } else { 2 };
                Target::new(kind, self.level(kind).max(1), kind.spot(), hp)
            })
            .collect()
    }
}

/// Nombre de calculs à réussir pour finir un chantier.
pub fn work_for(level: u8) -> u32 {
    2 + u32::from(level)
}

#[derive(Clone, Debug, Serialize)]
pub struct Target {
    pub kind: Kind,
    pub level: u8,
    pub col: u8,
    pub row: u8,
    pub hp: u32,
    pub max: u32,
}

impl Target {
    fn new(kind: Kind, level: u8, (col, row): (u8, u8), hp: u32) -> Self {
        Self { kind, level, col, row, hp, max: hp }
    }
}

pub const FORTS: [&str; 10] = [
    "Le Camp de Boue",
    "La Butte aux Orties",
    "Le Fort des Limaces",
    "Le Pont Gluant",
    "La Vieille Souche",
    "Le Marais Gris",
    "Les Tours Jumelles",
    "Le Rocher Noir",
    "La Citadelle Visqueuse",
    "Le Palais de Limax",
];

/// Bâtiments du fort `n`, de 1 à 10.
pub fn fort_field(n: u8) -> Vec<Target> {
    let level = (1 + n / 2).min(MAX_LEVEL);
    // À partir de quel fort, bâtiment, case, solidité.
    let plan = [
        (1, Kind::Tour, (0, 0), 2),
        (1, Kind::Hutte, (1, 2), 1),
        (1, Kind::Mine, (0, 2), 1),
        (3, Kind::Caserne, (2, 0), 2),
        (5, Kind::Tour, (2, 2), 2),
        (7, Kind::Hutte, (0, 1), 1),
        (9, Kind::Hutte, (1, 0), 2),
        (1, Kind::Chateau, (1, 1), 2 + u32::from(n).div_ceil(3)),
    ];
    plan.into_iter()
        .filter(|(from, ..)| n >= *from)
        .map(|(_, kind, spot, hp)| Target::new(kind, level, spot, hp))
        .collect()
}

/// Pourcentage détruit.
pub fn destroyed(field: &[Target]) -> u32 {
    let max: u32 = field.iter().map(|t| t.max).sum();
    let hp: u32 = field.iter().map(|t| t.hp).sum();
    ((max - hp) * 100).checked_div(max).unwrap_or(0)
}

pub fn stars_for(percent: u32) -> u8 {
    match percent {
        100.. => 3,
        70.. => 2,
        40.. => 1,
        _ => 0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const HOUR: i64 = HOUR_S * 1000;

    fn solid(field: &[Target]) -> u32 {
        field.iter().map(|t| t.hp).sum()
    }

    #[test]
    fn la_mine_produit_avec_le_temps_jusqu_a_etre_pleine() {
        assert_eq!(Village::default().mine_gold(0, HOUR), 0);
        let village = Village { mine: 2, ..Village::default() };
        assert_eq!(village.mine_gold(0, HOUR), 12);
        assert_eq!(village.mine_gold(0, 100 * HOUR), 48);
        assert_eq!(village.mine_gold(5 * HOUR, HOUR), 0); // horloge reculée
        assert_eq!(village.mine_gold(0, 1_798_000_000_000), 48);
    }

    #[test]
    fn les_forts_sont_de_plus_en_plus_solides_et_bien_places() {
        let mut last = 0;
        for n in 1..=10 {
            let field = fort_field(n);
            assert!(solid(&field) >= last);
            last = solid(&field);
            let mut spots: Vec<_> = field.iter().map(|t| (t.col, t.row)).collect();
            spots.sort_unstable();
            spots.dedup();
            assert_eq!(spots.len(), field.len());
        }
        let rich = Village { chateau: 5, mine: 5, caserne: 5, tour: 5, biblio: 5 };
        assert_eq!(solid(&rich.field()), solid(&Village::default().field()));
    }

    #[test]
    fn degats_et_etoiles() {
        let mut field = fort_field(1);
        assert_eq!(destroyed(&field), 0);
        field.iter_mut().for_each(|t| t.hp = 0);
        assert_eq!(destroyed(&field), 100);
        assert_eq!([39, 40, 70, 99, 100].map(stars_for), [0, 1, 2, 2, 3]);
    }
}
