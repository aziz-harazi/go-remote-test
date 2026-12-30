//! Progression d'un joueur : niveaux, récompenses, carnet, village.

use crate::battle::FighterView;
use crate::questions::{Difficulty, SKILLS};
use crate::village::{FORTS, Kind, MAX_LEVEL, Village};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;

const LEVEL_GIFT: u32 = 10;
const BADGE_GIFT: u32 = 15;
/// Pour chaque nouvelle étoile gagnée sur un fort.
const STAR_GIFT: u32 = 10;

#[derive(Serialize)]
pub struct Character {
    pub id: &'static str,
    pub name: &'static str,
    pub kind: &'static str,
    /// Niveau du joueur qui le débloque.
    pub level: u32,
}

const fn character(id: &'static str, name: &'static str, kind: &'static str, level: u32) -> Character {
    Character { id, name, kind, level }
}

pub static CHARACTERS: [Character; 7] = [
    character("escargot", "Spirale", "l'escargot", 1),
    character("grenouille", "Bavou", "la grenouille", 1),
    character("chat", "Caramel", "le chat", 2),
    character("renard", "Zigzag", "le renard", 3),
    character("lapin", "Pompon", "le lapin", 5),
    character("dragon", "Braise", "le dragon", 7),
    character("licorne", "Astra", "la licorne", 10),
];

/// Identifiant, nom, prix.
pub const HATS: [(&str, &str, u32); 5] = [
    ("fleur", "Fleur", 20),
    ("fete", "Chapeau de fête", 40),
    ("sorcier", "Chapeau de magicien", 80),
    ("pirate", "Chapeau de pirate", 120),
    ("couronne", "Couronne", 200),
];

#[derive(Serialize)]
pub struct Badge {
    pub id: &'static str,
    pub name: &'static str,
    pub goal: &'static str,
    #[serde(skip)]
    won: fn(&Profile) -> bool,
}

pub static BADGES: [Badge; 7] = [
    Badge { id: "course", name: "Premier assaut", goal: "Terminer une attaque", won: |p| p.races >= 1 },
    Badge { id: "victoire", name: "Champion", goal: "Gagner contre un autre joueur", won: |p| p.wins >= 1 },
    Badge { id: "parfait", name: "Série en or", goal: "10 bonnes réponses de suite", won: |p| p.best_streak >= 10 },
    Badge {
        id: "forts",
        name: "Conquérant",
        goal: "Prendre 5 forts",
        won: |p| p.forts.values().filter(|stars| **stars > 0).count() >= 5,
    },
    Badge {
        id: "ville",
        name: "Grand bâtisseur",
        goal: "Construire les 5 bâtiments",
        won: |p| Kind::ALL.iter().all(|kind| p.village.level(*kind) > 0),
    },
    Badge {
        id: "table",
        name: "Maître des tables",
        goal: "3 étoiles à une table",
        won: |p| SKILLS.iter().any(|(id, _)| id.starts_with('t') && p.skill_stars(id) == 3),
    },
    Badge { id: "cent", name: "Cent calculs", goal: "100 bonnes réponses", won: |p| p.correct >= 100 },
];

/// Les noms des champs sont ceux de l'ancienne version, pour reprendre sa progression.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Profile {
    pub name: String,
    pub difficulty: Difficulty,
    pub character: String,
    pub hat: Option<String>,
    pub hats: Vec<String>,
    pub xp: u32,
    pub coins: u32,
    pub correct: u32,
    pub races: u32,
    pub wins: u32,
    pub best_streak: u32,
    /// Les 10 dernières réponses de chaque compétence : « 1 » juste, « 0 » fausse.
    pub skills: BTreeMap<String, String>,
    pub badges: Vec<String>,
    /// Étoiles gagnées sur chaque fort.
    pub forts: BTreeMap<u8, u8>,
    pub village: Village,
    pub mine_at: i64,
}

/// Ce qu'il faut fêter après une bataille.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Prize {
    pub level: u32,
    pub level_up: bool,
    pub characters: Vec<&'static Character>,
    pub badges: Vec<&'static Badge>,
    pub xp: u32,
    pub coins: u32,
}

/// Niveau, points dans ce niveau, points nécessaires pour le suivant.
/// Il faut 100 points pour le niveau 2, puis 50 de plus à chaque niveau.
pub fn level_of(xp: u32) -> (u32, u32, u32) {
    let (mut level, mut into, mut need) = (1, xp, 100);
    while into >= need {
        into -= need;
        level += 1;
        need += 50;
    }
    (level, into, need)
}

impl Profile {
    pub fn new(name: &str) -> Self {
        Self { name: name.to_owned(), character: "escargot".into(), ..Self::default() }
    }

    /// Remet d'aplomb un profil venu de l'ancienne version du jeu.
    pub fn clean(mut self, name: &str) -> Self {
        self.name = name.to_owned();
        self.village.clean();
        self.xp = self.xp.min(1_000_000);
        self.coins = self.coins.min(1_000_000);
        self.hats.retain(|hat| HATS.iter().any(|(id, ..)| id == hat));
        self.hat = self.hat.filter(|hat| self.hats.contains(hat));
        self.badges.retain(|badge| BADGES.iter().any(|b| b.id == badge));
        self.forts.retain(|n, stars| (1..=FORTS.len() as u8).contains(n) && *stars <= 3);
        self.skills.retain(|id, _| SKILLS.iter().any(|(skill, _)| skill == id));
        for history in self.skills.values_mut() {
            *history = history.chars().filter(|c| matches!(c, '0' | '1')).take(10).collect();
        }
        if !self.has_character(&self.character) {
            self.character = "escargot".into();
        }
        self
    }

    pub fn level(&self) -> u32 {
        level_of(self.xp).0
    }

    pub fn has_character(&self, id: &str) -> bool {
        CHARACTERS.iter().any(|c| c.id == id && c.level <= self.level())
    }

    pub fn fort_open(&self, n: u8) -> bool {
        n == 1 || self.forts.get(&(n - 1)).is_some_and(|stars| *stars > 0)
    }

    pub fn record(&mut self, skill: &str, correct: bool) {
        let history = self.skills.entry(skill.to_owned()).or_default();
        history.push(if correct { '1' } else { '0' });
        if history.len() > 10 {
            history.remove(0);
        }
    }

    pub fn skill_stars(&self, skill: &str) -> u8 {
        match self.skills.get(skill).map_or(0, |h| h.matches('1').count()) {
            9.. => 3,
            6.. => 2,
            3.. => 1,
            _ => 0,
        }
    }

    /// Ce qui a le plus besoin d'entraînement : au moins une erreur récente.
    pub fn to_practice(&self) -> Option<(&'static str, &'static str)> {
        let errors = |id: &str| self.skills.get(id).map_or(0, |h| h.matches('0').count());
        SKILLS.into_iter().rev().max_by_key(|(id, _)| errors(id)).filter(|(id, _)| errors(id) > 0)
    }

    pub fn mine_gold(&self, now: i64) -> u32 {
        self.village.mine_gold(self.mine_at, now)
    }

    pub fn collect(&mut self, now: i64) -> u32 {
        let gold = self.mine_gold(now);
        self.coins += gold;
        self.mine_at = now;
        gold
    }

    /// Pourquoi le bâtiment ne peut pas monter de niveau, s'il ne peut pas.
    pub fn blocked(&self, kind: Kind) -> Option<String> {
        let next = self.village.level(kind) + 1;
        if next > MAX_LEVEL {
            return Some("Niveau maximum atteint !".into());
        }
        if kind != Kind::Chateau && next > self.village.chateau {
            return Some(format!("Il faut d'abord un château de niveau {next}."));
        }
        let price = kind.price(next);
        (self.coins < price).then(|| format!("Il te manque {} pièces.", price - self.coins))
    }

    pub fn build(&mut self, kind: Kind, now: i64) -> Result<(), String> {
        if let Some(reason) = self.blocked(kind) {
            return Err(reason);
        }
        if kind == Kind::Mine {
            self.collect(now); // l'or déjà produit n'est pas perdu
        }
        self.coins -= kind.price(self.village.level(kind) + 1);
        self.village.raise(kind);
        Ok(())
    }

    pub fn buy_hat(&mut self, id: &str) -> Result<(), String> {
        let (id, _, price) = HATS.into_iter().find(|(hat, ..)| *hat == id).ok_or("Ce chapeau n'existe pas.")?;
        if self.hats.iter().any(|hat| hat == id) {
            return Err("Tu as déjà ce chapeau.".into());
        }
        self.coins = self.coins.checked_sub(price).ok_or("Il te manque des pièces.")?;
        self.hats.push(id.into());
        self.hat = Some(id.into());
        Ok(())
    }

    /// Donne les nouveaux trophées et leurs pièces.
    pub fn give_badges(&mut self) -> Vec<&'static Badge> {
        let new: Vec<&Badge> =
            BADGES.iter().filter(|b| !self.badges.iter().any(|id| id == b.id) && (b.won)(self)).collect();
        self.badges.extend(new.iter().map(|b| b.id.to_owned()));
        self.coins += new.len() as u32 * BADGE_GIFT;
        new
    }

    /// Ajoute les gains d'une bataille. `fort` est vide pour une bataille à plusieurs.
    pub fn apply_battle(&mut self, fighter: &FighterView, won: bool, fort: Option<u8>) -> Prize {
        let coins = self.coins;
        let before = self.level();
        let xp = (fighter.reward.xp * (10 + u32::from(self.village.biblio)) + 5) / 10;
        self.xp += xp;
        self.coins += fighter.reward.coins;
        self.correct += fighter.correct;
        self.races += 1;
        self.best_streak = self.best_streak.max(fighter.best_streak);
        match fort {
            Some(n) => {
                let best = self.forts.entry(n).or_default();
                self.coins += u32::from(fighter.stars.saturating_sub(*best)) * STAR_GIFT;
                *best = fighter.stars.max(*best);
            }
            None => self.wins += u32::from(won),
        }
        let level = self.level();
        self.coins += (level - before) * LEVEL_GIFT;
        let badges = self.give_badges();
        Prize {
            level,
            level_up: level > before,
            characters: CHARACTERS.iter().filter(|c| c.level > before && c.level <= level).collect(),
            badges,
            xp,
            coins: self.coins - coins,
        }
    }

    fn goal(&self) -> String {
        if let Some(kind) = Kind::ALL.into_iter().find(|kind| self.blocked(*kind).is_none()) {
            let verb = if self.village.level(kind) == 0 { "construire" } else { "améliorer" };
            return format!("Tu peux {verb} : {}", kind.name());
        }
        if Kind::ALL.iter().all(|kind| self.village.level(*kind) == MAX_LEVEL) {
            return "Ton village est au maximum. Bravo\u{a0}!".into();
        }
        "Attaque un fort pour gagner des pièces.".into()
    }

    /// Tout ce que la page affiche du joueur.
    pub fn view(&self, now: i64) -> Value {
        let (level, into, need) = level_of(self.xp);
        let buildings = Kind::ALL.map(|kind| {
            let level = self.village.level(kind);
            let next = (level < MAX_LEVEL).then_some(level + 1);
            let (col, row) = kind.spot();
            json!({
                "kind": kind, "name": kind.name(), "col": col, "row": row, "level": level,
                "next": next, "price": next.map(|n| kind.price(n)), "blocked": self.blocked(kind),
                "effect": (level > 0).then(|| kind.effect(level)), "nextEffect": next.map(|n| kind.effect(n)),
            })
        });
        let forts: Vec<Value> = (1..)
            .zip(FORTS)
            .map(|(n, name)| {
                let stars = self.forts.get(&n).copied().unwrap_or(0);
                json!({ "n": n, "name": name, "stars": stars, "open": self.fort_open(n) })
            })
            .collect();
        json!({
            "name": self.name, "difficulty": self.difficulty, "character": self.character, "hat": self.hat,
            "coins": self.coins, "level": level, "into": into, "need": need,
            "gold": self.mine_gold(now), "goal": self.goal(), "buildings": buildings, "forts": forts,
            "characters": &CHARACTERS,
            "hats": HATS.map(|(id, name, price)| json!({
                "id": id, "name": name, "price": price, "owned": self.hats.iter().any(|hat| hat == id),
            })),
            "skills": SKILLS.map(|(id, name)| json!({ "id": id, "name": name, "stars": self.skill_stars(id) })),
            "practice": self.to_practice().map(|(id, name)| json!({ "id": id, "name": name })),
            "badges": BADGES.each_ref().map(|b| json!({
                "id": b.id, "name": b.name, "goal": b.goal, "won": self.badges.iter().any(|id| id == b.id),
            })),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::battle::Reward;

    fn fighter(stars: u8, coins: u32, xp: u32) -> FighterView {
        FighterView { stars, correct: 7, best_streak: 4, reward: Reward { coins, xp }, ..FighterView::default() }
    }

    #[test]
    fn les_niveaux_demandent_de_plus_en_plus_de_points() {
        assert_eq!(level_of(0), (1, 0, 100));
        assert_eq!(level_of(99), (1, 99, 100));
        assert_eq!(level_of(100), (2, 0, 150));
        assert_eq!(level_of(2700).0, 10);
    }

    #[test]
    fn une_attaque_donne_niveau_personnage_trophee_et_pieces() {
        let mut profile = Profile::new("Lina");
        let prize = profile.apply_battle(&fighter(3, 29, 100), true, Some(1));
        assert_eq!(prize.level, 2);
        assert_eq!(prize.characters[0].id, "chat");
        assert_eq!(prize.badges.len(), 1); // prendre un fort n'est pas « Champion »
        assert_eq!(prize.coins, 29 + 3 * 10 + 10 + 15);
        // Les étoiles ne paient qu'une fois, et un moins bon score ne les efface pas.
        assert_eq!(profile.apply_battle(&fighter(1, 5, 0), false, Some(1)).coins, 5);
        assert_eq!(profile.forts[&1], 3);
        profile.village.biblio = 3;
        assert_eq!(profile.apply_battle(&fighter(3, 0, 100), true, Some(1)).xp, 130);
    }

    #[test]
    fn on_construit_avec_assez_de_pieces_et_un_chateau_assez_haut() {
        let mut profile = Profile::new("Lina");
        assert!(profile.build(Kind::Mine, 0).is_err());
        profile.coins = 200;
        profile.build(Kind::Mine, 0).unwrap();
        assert_eq!(profile.coins, 180);
        assert!(profile.build(Kind::Mine, 0).unwrap_err().contains("château de niveau 2"));
        profile.build(Kind::Chateau, 0).unwrap();
        profile.build(Kind::Mine, 3_600_000).unwrap();
        assert_eq!(profile.coins, 180 - 60 + 6 - 50);
        profile.village.chateau = 5;
        assert!(profile.build(Kind::Chateau, 0).is_err());
    }

    #[test]
    fn un_chapeau_s_achete_une_fois() {
        let mut profile = Profile { coins: 30, ..Profile::new("Lina") };
        assert!(profile.buy_hat("couronne").is_err());
        profile.buy_hat("fleur").unwrap();
        assert!(profile.buy_hat("fleur").is_err());
        assert_eq!((profile.coins, profile.hat.as_deref()), (10, Some("fleur")));
    }

    #[test]
    fn le_carnet_suit_les_dix_dernieres_reponses() {
        let mut profile = Profile::new("Lina");
        (0..12).for_each(|_| profile.record("t7", true));
        assert_eq!((profile.skills["t7"].len(), profile.skill_stars("t7")), (10, 3));
        assert!(profile.to_practice().is_none());
        (0..3).for_each(|_| profile.record("t7", false));
        assert_eq!((profile.skill_stars("t7"), profile.to_practice().unwrap().0), (2, "t7"));
    }

    #[test]
    fn la_progression_de_l_ancienne_version_est_reprise() {
        let old = r#"{"name":"x","difficulty":"moyen","character":"dragon","hat":"couronne","hats":["couronne","zzz"],
            "xp":300,"coins":340,"bestStreak":7,"village":{"chateau":2,"mine":9},"mineAt":1,"places":[0],
            "forts":{"1":3,"99":3},"skills":{"t7":"1101","<b>":"1"},"badges":["course","voyage"]}"#;
        let profile = serde_json::from_str::<Profile>(old).unwrap().clean("Zoé");
        assert_eq!((profile.name.as_str(), profile.coins, profile.best_streak), ("Zoé", 340, 7));
        assert_eq!(profile.character, "escargot"); // le dragon demande le niveau 7
        assert_eq!((profile.village.chateau, profile.village.mine), (2, 2));
        assert_eq!((profile.forts.len(), profile.skills.len(), profile.badges.len(), profile.hats.len()), (1, 1, 1, 1));
    }
}
