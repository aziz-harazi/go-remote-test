//! Règles des batailles.
//!
//! Seul, on attaque un fort et chaque erreur peut coûter une troupe. À plusieurs, chacun
//! attaque le village du joueur suivant, et le premier à tout détruire gagne.

use crate::progress::Profile;
use crate::questions::{Difficulty, Missed, Question, QuestionView, Quiz};
use crate::village::{FORTS, Kind, Target, Village, destroyed, fort_field, stars_for};
use serde::Serialize;

pub const MAX_PLAYERS: usize = 4;
pub const PENALTY_MS: i64 = 2500;
/// Série qui déclenche un super coup.
const SUPER_EVERY: u32 = 3;
pub const TROOPS: u32 = 4;
/// Prairie, automne, nuit.
const PLACES: u8 = 3;

pub type PlayerId = u64;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum State {
    Lobby,
    Battle,
    Done,
}

pub enum Mode {
    Solo { fort: u8, focus: Option<String> },
    Together,
}

struct Fighter {
    id: PlayerId,
    /// Connexion perdue : sa place est gardée un moment.
    away: bool,
    name: String,
    difficulty: Difficulty,
    character: String,
    hat: Option<String>,
    village: Village,
    color: u8,
    field: Vec<Target>,
    against: String,
    quiz: Option<Quiz>,
    correct: u32,
    streak: u32,
    best_streak: u32,
    troops: u32,
    shields: u32,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub struct Reward {
    pub coins: u32,
    pub xp: u32,
}

/// Ce que tous les joueurs voient de chacun.
#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FighterView {
    pub id: PlayerId,
    pub away: bool,
    pub name: String,
    pub difficulty: Difficulty,
    pub character: String,
    pub hat: Option<String>,
    pub color: u8,
    pub field: Vec<Target>,
    pub against: String,
    pub percent: u32,
    pub stars: u8,
    pub troops: u32,
    pub shields: u32,
    pub correct: u32,
    pub streak: u32,
    pub best_streak: u32,
    pub missed: Vec<Missed>,
    pub reward: Reward,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BattleView {
    pub code: String,
    pub solo: bool,
    pub fort: Option<u8>,
    pub state: State,
    pub place: u8,
    pub host_id: Option<PlayerId>,
    pub winner_id: Option<PlayerId>,
    pub players: Vec<FighterView>,
}

/// Ce que la tour ennemie a touché après une erreur.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Lost {
    Bouclier,
    Troupe,
}

pub struct Outcome {
    pub correct: bool,
    pub question: Question,
    pub damage: u32,
    pub hit: Option<usize>,
    pub lost: Option<Lost>,
}

pub struct Battle {
    pub code: String,
    pub mode: Mode,
    pub state: State,
    pub host_id: Option<PlayerId>,
    pub winner_id: Option<PlayerId>,
    place: u8,
    fighters: Vec<Fighter>,
}

impl Battle {
    pub fn new(code: String, mode: Mode) -> Self {
        let place = if let Mode::Solo { fort, .. } = mode { (fort - 1) % PLACES } else { 0 };
        Self { code, mode, state: State::Lobby, host_id: None, winner_id: None, place, fighters: Vec::new() }
    }

    pub fn fort(&self) -> Option<u8> {
        if let Mode::Solo { fort, .. } = self.mode { Some(fort) } else { None }
    }

    pub fn is_empty(&self) -> bool {
        self.fighters.is_empty()
    }

    pub fn ids(&self) -> Vec<PlayerId> {
        self.fighters.iter().map(|f| f.id).collect()
    }

    pub fn add(&mut self, id: PlayerId, profile: &Profile) -> Result<(), String> {
        if self.state != State::Lobby {
            return Err("La bataille a déjà commencé.".into());
        }
        let max = if self.fort().is_some() { 1 } else { MAX_PLAYERS };
        if self.fighters.len() >= max {
            return Err("Cette partie est complète.".into());
        }
        let color = (0..).find(|c| self.fighters.iter().all(|f| f.color != *c)).unwrap_or(0);
        self.fighters.push(Fighter {
            id,
            away: false,
            name: profile.name.clone(),
            difficulty: profile.difficulty,
            character: profile.character.clone(),
            hat: profile.hat.clone(),
            village: profile.village.clone(),
            color,
            field: Vec::new(),
            against: String::new(),
            quiz: None,
            correct: 0,
            streak: 0,
            best_streak: 0,
            troops: TROOPS,
            shields: 0,
        });
        self.host_id.get_or_insert(id);
        Ok(())
    }

    pub fn remove(&mut self, id: PlayerId) {
        self.fighters.retain(|f| f.id != id);
        if self.host_id == Some(id) {
            self.host_id = self.fighters.first().map(|f| f.id);
        }
    }

    pub fn set_away(&mut self, id: PlayerId) {
        self.fighters.iter_mut().filter(|f| f.id == id).for_each(|f| f.away = true);
    }

    /// Le joueur revient avec une nouvelle connexion, donc un nouveau numéro.
    pub fn come_back(&mut self, old: PlayerId, new: PlayerId) {
        for fighter in self.fighters.iter_mut().filter(|f| f.id == old) {
            (fighter.id, fighter.away) = (new, false);
        }
        for id in [&mut self.host_id, &mut self.winner_id] {
            if *id == Some(old) {
                *id = Some(new);
            }
        }
    }

    pub fn start(&mut self, id: PlayerId) -> Result<(), String> {
        if self.host_id != Some(id) {
            return Err("Seul le créateur de la partie peut lancer la bataille.".into());
        }
        if self.state == State::Battle {
            return Err("La bataille a déjà commencé.".into());
        }
        let together = self.fort().is_none();
        if together && self.fighters.len() < 2 {
            return Err("Il faut au moins 2 joueurs.".into());
        }
        if together && self.state == State::Done {
            self.place = (self.place + 1) % PLACES;
        }
        self.state = State::Battle;
        self.winner_id = None;

        let mut rivals: Vec<(Village, String)> =
            self.fighters.iter().map(|f| (f.village.clone(), f.name.clone())).collect();
        rivals.rotate_left(1);
        for (fighter, (village, name)) in self.fighters.iter_mut().zip(rivals) {
            let focus = match &self.mode {
                Mode::Solo { fort, focus } => {
                    fighter.field = fort_field(*fort);
                    fighter.against = FORTS[usize::from(*fort) - 1].into();
                    fighter.shields = fighter.village.tour.into();
                    focus.clone()
                }
                Mode::Together => {
                    fighter.field = village.field();
                    fighter.against = name;
                    fighter.shields = 0;
                    None
                }
            };
            fighter.quiz = Some(Quiz::new(fighter.difficulty, focus, PENALTY_MS));
            (fighter.correct, fighter.streak, fighter.best_streak, fighter.troops) = (0, 0, 0, TROOPS);
        }
        Ok(())
    }

    /// Renvoie None si la réponse est ignorée : trop tôt, ou bataille finie.
    pub fn answer(&mut self, id: PlayerId, choice: Option<i64>, target: Option<usize>, now: i64) -> Option<Outcome> {
        if self.state != State::Battle {
            return None;
        }
        let solo = self.fort().is_some();
        let fighter = self.fighters.iter_mut().find(|f| f.id == id)?;
        let checked = fighter.quiz.as_mut()?.answer(choice, None, now)?;
        let mut outcome =
            Outcome { correct: checked.correct, question: checked.question, damage: 0, hit: None, lost: None };
        if checked.correct {
            fighter.correct += 1;
            fighter.streak += 1;
            fighter.best_streak = fighter.best_streak.max(fighter.streak);
            // À plusieurs, le super coup est le même pour tous.
            let bonus = if solo { fighter.village.caserne.into() } else { 1 };
            outcome.damage = if fighter.streak % SUPER_EVERY == 0 { 1 + bonus } else { 1 };
            outcome.hit = fighter.strike(target, outcome.damage);
            if destroyed(&fighter.field) == 100 {
                self.state = State::Done;
                self.winner_id = Some(id);
            }
        } else {
            fighter.streak = 0;
            if solo {
                outcome.lost = fighter.suffer();
                if fighter.troops == 0 {
                    self.state = State::Done;
                }
            }
        }
        Some(outcome)
    }

    pub fn question_for(&self, id: PlayerId) -> Option<QuestionView> {
        if self.state != State::Battle {
            return None;
        }
        self.fighters.iter().find(|f| f.id == id)?.quiz.as_ref().map(|quiz| quiz.question.view())
    }

    pub fn view(&self) -> BattleView {
        let players = self.fighters.iter().map(|f| {
            let percent = destroyed(&f.field);
            let stars = stars_for(percent);
            let won = u32::from(self.fort().is_none() && self.winner_id == Some(f.id));
            FighterView {
                id: f.id,
                away: f.away,
                name: f.name.clone(),
                difficulty: f.difficulty,
                character: f.character.clone(),
                hat: f.hat.clone(),
                color: f.color,
                field: f.field.clone(),
                against: f.against.clone(),
                percent,
                stars,
                troops: f.troops,
                shields: f.shields,
                correct: f.correct,
                streak: f.streak,
                best_streak: f.best_streak,
                missed: f.quiz.as_ref().map(|quiz| quiz.missed.clone()).unwrap_or_default(),
                reward: Reward {
                    coins: f.correct * 2 + u32::from(stars) * 5 + won * 10,
                    xp: f.correct * 10 + u32::from(stars) * 10 + won * 20,
                },
            }
        });
        BattleView {
            code: self.code.clone(),
            solo: self.fort().is_some(),
            fort: self.fort(),
            state: self.state,
            place: self.place,
            host_id: self.host_id,
            winner_id: self.winner_id,
            players: players.collect(),
        }
    }
}

impl Fighter {
    /// Frappe la cible choisie ; ce qui dépasse touche les bâtiments suivants.
    fn strike(&mut self, target: Option<usize>, damage: u32) -> Option<usize> {
        let standing = |i: &usize| self.field.get(*i).is_some_and(|t| t.hp > 0);
        let first = target.filter(standing).or_else(|| self.field.iter().position(|t| t.hp > 0))?;
        let mut left = damage;
        for i in std::iter::once(first).chain(0..self.field.len()) {
            let hit = left.min(self.field[i].hp);
            self.field[i].hp -= hit;
            left -= hit;
        }
        Some(first)
    }

    /// Une erreur coûte un bouclier, sinon une troupe, tant qu'une tour ennemie est debout.
    fn suffer(&mut self) -> Option<Lost> {
        if !self.field.iter().any(|t| t.kind == Kind::Tour && t.hp > 0) {
            return None;
        }
        if self.shields > 0 {
            self.shields -= 1;
            Some(Lost::Bouclier)
        } else {
            self.troops -= 1;
            Some(Lost::Troupe)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn good(battle: &mut Battle, id: PlayerId, target: Option<usize>) -> Outcome {
        let fighter = battle.fighters.iter().find(|f| f.id == id).unwrap();
        let answer = fighter.quiz.as_ref().unwrap().question.answer;
        battle.answer(id, Some(answer), target, 0).unwrap()
    }
    fn profile(name: &str, village: Village) -> Profile {
        Profile { village, ..Profile::new(name) }
    }
    fn duel() -> Battle {
        let mut battle = Battle::new("TEST".into(), Mode::Together);
        let rich = Village { chateau: 3, caserne: 3, ..Village::default() };
        battle.add(1, &profile("Lina", rich)).unwrap();
        battle.add(2, &Profile::new("Sam")).unwrap();
        battle.start(1).unwrap();
        battle
    }
    fn assault(village: Village, fort: u8) -> Battle {
        let mut battle = Battle::new("SOLO".into(), Mode::Solo { fort, focus: None });
        battle.add(1, &profile("Lina", village)).unwrap();
        battle.start(1).unwrap();
        battle
    }

    #[test]
    fn chacun_attaque_le_suivant_et_le_premier_a_tout_detruire_gagne() {
        let mut battle = duel();
        let view = battle.view();
        assert_eq!((view.players[0].against.as_str(), view.players[1].against.as_str()), ("Sam", "Lina"));
        assert_eq!(view.players[1].field[4].level, 3); // château de Lina
        let mut answers = 0;
        while battle.state == State::Battle {
            good(&mut battle, 2, None);
            answers += 1;
        }
        assert_eq!(answers, 9); // 12 points de solidité, un super coup toutes les 3 réponses
        assert_eq!(battle.winner_id, Some(2));
        assert!(battle.answer(1, Some(1), None, 0).is_none());
        let view = battle.view();
        assert_eq!(view.players[1].reward, Reward { coins: 18 + 15 + 10, xp: 90 + 30 + 20 });
        assert_eq!(view.players[0].reward, Reward::default());
    }

    #[test]
    fn la_caserne_ne_compte_que_contre_les_forts() {
        let mut battle = duel();
        assert_eq!([0; 3].map(|_| good(&mut battle, 1, None).damage), [1, 1, 2]);
        let mut solo = assault(Village { chateau: 3, caserne: 3, ..Village::default() }, 10);
        assert_eq!([0; 3].map(|_| good(&mut solo, 1, None).damage), [1, 1, 4]);
    }

    #[test]
    fn on_frappe_la_cible_choisie_et_le_surplus_touche_la_suivante() {
        let mut battle = assault(Village { chateau: 2, caserne: 2, ..Village::default() }, 3);
        let last = battle.fighters[0].field.len() - 1;
        assert_eq!(good(&mut battle, 1, Some(last)).hit, Some(last));
        assert_eq!(good(&mut battle, 1, Some(1)).hit, Some(1)); // hutte, 1 point
        assert_eq!(battle.fighters[0].field[1].hp, 0);
        let hp = |b: &Battle| b.fighters[0].field.iter().map(|t| t.hp).sum::<u32>();
        let before = hp(&battle);
        // Déjà détruite : le premier bâtiment debout est visé.
        assert_eq!(good(&mut battle, 1, Some(1)).hit, Some(0));
        assert_eq!(before - hp(&battle), 3);
        good(&mut battle, 1, Some(999));
    }

    #[test]
    fn les_erreurs_coutent_un_bouclier_puis_une_troupe_tant_que_la_tour_est_debout() {
        let mut battle = assault(Village { tour: 1, ..Village::default() }, 1);
        let mut lost = Vec::new();
        for i in 0.. {
            let Some(outcome) = battle.answer(1, None, None, i * PENALTY_MS) else { break };
            lost.push(outcome.lost.unwrap());
        }
        assert_eq!(lost, [Lost::Bouclier, Lost::Troupe, Lost::Troupe, Lost::Troupe, Lost::Troupe]);
        assert_eq!((battle.state, battle.winner_id), (State::Done, None));

        let mut safe = assault(Village::default(), 1);
        good(&mut safe, 1, Some(0));
        good(&mut safe, 1, Some(0));
        assert_eq!(safe.answer(1, None, None, 0).unwrap().lost, None);
    }

    #[test]
    fn regles_des_salons() {
        let mut battle = Battle::new("TEST".into(), Mode::Together);
        battle.add(1, &Profile::new("A")).unwrap();
        assert!(battle.start(1).unwrap_err().contains("2 joueurs"));
        (2..=4).for_each(|id| battle.add(id, &Profile::new("B")).unwrap());
        assert!(battle.add(5, &Profile::new("E")).unwrap_err().contains("complète"));
        assert!(battle.start(2).unwrap_err().contains("créateur"));
        battle.remove(1);
        assert_eq!(battle.host_id, Some(2));
        battle.start(2).unwrap();
        assert!(battle.add(6, &Profile::new("F")).unwrap_err().contains("commencé"));
        let mut solo = assault(Village::default(), 1);
        solo.state = State::Lobby;
        assert!(solo.add(2, &Profile::new("B")).is_err());
    }
}
