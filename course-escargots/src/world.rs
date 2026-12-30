//! Tous les joueurs connectés, leurs parties et leurs profils.
//!
//! Ce module ne connaît pas le réseau : il reçoit des messages et en envoie dans des canaux.

use crate::battle::{Battle, Mode, PENALTY_MS, PlayerId, State};
use crate::progress::Profile;
use crate::questions::{Checked, Difficulty, Quiz, SKILLS};
use crate::store::Profiles;
use crate::village::{FORTS, Kind, work_for};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::HashMap;
use tokio::sync::mpsc::UnboundedSender;

const NAME_MAX: usize = 12;
const PROFILES_MAX: usize = 500;
/// Temps pendant lequel la place d'un joueur déconnecté est gardée.
const AWAY_MS: i64 = 120_000;
const WORK_PENALTY_MS: i64 = 1500;
/// Sans I ni O, trop proches de 1 et 0.
const LETTERS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ";

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Command {
    /// Choisir son joueur. `legacy` : la progression gardée par l'ancienne version.
    /// `token` : reconnaît la même page après une coupure.
    Hello {
        name: String,
        difficulty: Option<Difficulty>,
        legacy: Option<Value>,
        token: Option<String>,
    },
    Refresh,
    Character {
        id: String,
    },
    Hat {
        id: Option<String>,
    },
    BuyHat {
        id: String,
    },
    Build {
        kind: Kind,
    },
    Collect,
    Attack {
        fort: u8,
        focus: Option<String>,
    },
    Create,
    Join {
        code: String,
    },
    Start,
    Answer {
        choice: Option<i64>,
        target: Option<usize>,
    },
    Leave,
}

/// Un chantier avance à chaque bonne réponse. Les pièces ne partent qu'à la fin.
struct Work {
    kind: Kind,
    collecting: bool,
    done: u32,
    goal: u32,
    quiz: Quiz,
}

struct Client {
    out: UnboundedSender<String>,
    /// Clé du profil choisi.
    key: Option<String>,
    room: Option<String>,
    work: Option<Work>,
    token: Option<String>,
}

/// Un joueur déconnecté en pleine partie.
struct Away {
    id: PlayerId,
    token: String,
    key: String,
    room: String,
    until: i64,
    /// Gains reçus pendant l'absence, à montrer au retour.
    prize: Option<Value>,
}

#[derive(Default)]
pub struct World {
    pub profiles: Profiles,
    /// Il y a quelque chose de nouveau à enregistrer.
    pub dirty: bool,
    clients: HashMap<PlayerId, Client>,
    battles: HashMap<String, Battle>,
    away: Vec<Away>,
    last_id: PlayerId,
}

type Reply = Result<Value, String>;

impl World {
    pub fn new(profiles: Profiles) -> Self {
        Self { profiles, ..Self::default() }
    }

    pub fn connect(&mut self, out: UnboundedSender<String>) -> PlayerId {
        self.last_id += 1;
        self.clients.insert(self.last_id, Client { out, key: None, room: None, work: None, token: None });
        self.last_id
    }

    /// En partie, le joueur garde sa place un moment.
    pub fn disconnect(&mut self, id: PlayerId, now: i64) {
        let Some(client) = self.clients.remove(&id) else { return };
        let Some(room) = client.room else { return };
        if let (Some(token), Some(key)) = (client.token, client.key) {
            if let Some(battle) = self.battles.get_mut(&room) {
                battle.set_away(id);
            }
            self.share(&room);
            self.away.push(Away { id, token, key, room, until: now + AWAY_MS, prize: None });
        } else {
            self.quit(id, &room);
        }
    }

    /// Libère les places des joueurs qui ne sont pas revenus à temps.
    pub fn clean(&mut self, now: i64) {
        let gone: Vec<Away> = self.away.extract_if(.., |away| away.until <= now).collect();
        for away in gone {
            self.quit(away.id, &away.room);
        }
    }

    /// Rend sa partie au joueur qui revient. Le téléphone peut revenir avant que
    /// l'ancienne connexion ne soit vue comme coupée : on la remplace alors.
    fn resume(&mut self, id: PlayerId, token: &str, now: i64) -> bool {
        let old = self.clients.iter().find(|(other, c)| **other != id && c.token.as_deref() == Some(token));
        if let Some(old) = old.map(|(old, _)| *old) {
            self.disconnect(old, now);
        }
        let Some(at) = self.away.iter().position(|away| away.token == token) else { return false };
        let away = self.away.swap_remove(at);
        if self.clients.get(&id).and_then(|c| c.key.as_ref()) != Some(&away.key) {
            self.quit(away.id, &away.room);
            return false;
        }
        let Some(battle) = self.battles.get_mut(&away.room) else { return false };
        battle.come_back(away.id, id);
        let question = battle.question_for(id);
        if let Some(client) = self.clients.get_mut(&id) {
            client.room = Some(away.room.clone());
        }
        if let Some(prize) = away.prize {
            self.send(id, &prize);
        }
        self.share(&away.room);
        if question.is_some() {
            self.send(id, &json!({ "type": "question", "question": question }));
        }
        true
    }

    /// Traite un message et répond avec le même numéro.
    pub fn receive(&mut self, id: PlayerId, text: &str, now: i64) {
        let message: Value = serde_json::from_str(text).unwrap_or_default();
        let number = message["id"].clone();
        let reply = Command::deserialize(message)
            .map_err(|_| "Le jeu n'a pas compris cette action.".to_owned())
            .and_then(|command| self.run(id, command, now));
        let mut answer = match reply {
            Ok(Value::Object(fields)) => json!(fields),
            Ok(_) => json!({}),
            Err(error) => json!({ "error": error }),
        };
        answer["type"] = json!("reply");
        answer["id"] = number;
        self.send(id, &answer);
    }

    fn run(&mut self, id: PlayerId, command: Command, now: i64) -> Reply {
        match command {
            Command::Hello { name, difficulty, legacy, token } => {
                self.hello(id, &name, difficulty, legacy, now)?;
                let resumed = token.as_ref().is_some_and(|token| self.resume(id, token, now));
                self.client(id)?.token = token;
                Ok(json!({ "resumed": resumed }))
            }
            Command::Refresh => self.change(id, now, |_| Ok(())),
            Command::Character { id: character } => self.change(id, now, |p| {
                if !p.has_character(&character) {
                    return Err("Ce personnage n'est pas encore débloqué.".into());
                }
                p.character = character;
                Ok(())
            }),
            Command::Hat { id: hat } => self.change(id, now, |p| {
                if hat.as_ref().is_some_and(|hat| !p.hats.contains(hat)) {
                    return Err("Tu n'as pas encore ce chapeau.".into());
                }
                p.hat = hat;
                Ok(())
            }),
            Command::BuyHat { id: hat } => self.change(id, now, |p| p.buy_hat(&hat)),
            Command::Build { kind } => self.build(id, kind),
            Command::Collect => self.collect(id, now),
            Command::Attack { fort, focus } => self.attack(id, fort, focus),
            Command::Create => {
                let code = self.new_code();
                self.enter(id, Battle::new(code, Mode::Together))
            }
            Command::Join { code } => {
                self.free(id)?;
                let code = code.trim().to_uppercase();
                let battle = self.battles.remove(&code).ok_or("Aucune partie avec ce code.")?;
                self.enter(id, battle)
            }
            Command::Start => self.start(id),
            Command::Answer { choice, target } => self.answer(id, choice, target, now),
            Command::Leave => {
                self.leave(id);
                self.send_me(id, now);
                Ok(Value::Null)
            }
        }
    }

    // --- Profils ---

    fn hello(
        &mut self,
        id: PlayerId,
        name: &str,
        difficulty: Option<Difficulty>,
        legacy: Option<Value>,
        now: i64,
    ) -> Reply {
        self.free(id)?;
        let name: String = name.trim().chars().filter(|c| !c.is_control()).take(NAME_MAX).collect();
        if name.is_empty() {
            return Err("Écris ton prénom pour jouer.".into());
        }
        let key = name.to_lowercase();
        if !self.profiles.contains_key(&key) {
            if self.profiles.len() >= PROFILES_MAX {
                return Err("Il y a trop de joueurs enregistrés.".into());
            }
            let old = legacy.and_then(|old| serde_json::from_value::<Profile>(old).ok());
            let profile = old.map_or_else(|| Profile::new(&name), |old| old.clean(&name));
            self.profiles.insert(key.clone(), profile);
        }
        self.client(id)?.key = Some(key);
        self.change(id, now, |p| {
            p.difficulty = difficulty.unwrap_or(p.difficulty);
            Ok(())
        })
    }

    fn client(&mut self, id: PlayerId) -> Result<&mut Client, String> {
        self.clients.get_mut(&id).ok_or_else(|| "Connexion perdue.".into())
    }

    fn profile(&mut self, id: PlayerId) -> Result<&mut Profile, String> {
        let key = self.clients.get(&id).and_then(|c| c.key.as_ref());
        key.and_then(|key| self.profiles.get_mut(key)).ok_or_else(|| "Écris d'abord ton prénom.".into())
    }

    /// Modifie le profil, puis le renvoie à la page.
    fn change(&mut self, id: PlayerId, now: i64, update: impl FnOnce(&mut Profile) -> Result<(), String>) -> Reply {
        update(self.profile(id)?)?;
        self.dirty = true;
        self.send_me(id, now);
        Ok(Value::Null)
    }

    /// Le même joueur peut être ouvert sur deux appareils : les deux sont mis à jour.
    fn send_me(&self, id: PlayerId, now: i64) {
        let Some(key) = self.clients.get(&id).and_then(|c| c.key.as_ref()) else { return };
        let message = json!({ "type": "me", "me": self.profiles[key].view(now) });
        for (other, client) in &self.clients {
            if client.key.as_ref() == Some(key) {
                self.send(*other, &message);
            }
        }
    }

    // --- Chantiers ---

    fn build(&mut self, id: PlayerId, kind: Kind) -> Reply {
        self.free(id)?;
        let profile = self.profile(id)?;
        if let Some(reason) = profile.blocked(kind) {
            return Err(reason);
        }
        let next = profile.village.level(kind) + 1;
        self.work(id, kind, false, work_for(next), next, format!("Chantier : {}, niveau {next}", kind.name()))
    }

    fn collect(&mut self, id: PlayerId, now: i64) -> Reply {
        self.free(id)?;
        let profile = self.profile(id)?;
        if profile.mine_gold(now) == 0 {
            return Err("La mine est vide pour l'instant.".into());
        }
        let level = profile.village.mine;
        self.work(id, Kind::Mine, true, 1, level, "Un calcul pour ramasser l'or".into())
    }

    fn work(&mut self, id: PlayerId, kind: Kind, collecting: bool, goal: u32, level: u8, title: String) -> Reply {
        let quiz = Quiz::new(self.profile(id)?.difficulty, None, WORK_PENALTY_MS);
        let question = quiz.question.view();
        self.client(id)?.work = Some(Work { kind, collecting, done: 0, goal, quiz });
        Ok(json!({ "work": { "title": title, "kind": kind, "level": level, "goal": goal }, "question": question }))
    }

    fn answer_work(&mut self, id: PlayerId, mut work: Work, choice: Option<i64>, now: i64) -> Reply {
        let profile = self.profile(id)?;
        let weak = profile.to_practice().map(|(skill, _)| skill);
        let Some(checked) = work.quiz.answer(choice, weak, now) else {
            self.client(id)?.work = Some(work);
            return Ok(json!({ "ignored": true }));
        };
        profile.record(&checked.question.skill, checked.correct);
        work.done += u32::from(checked.correct);
        let mut reply = describe(&checked, WORK_PENALTY_MS);
        reply["work"] = json!({ "done": work.done, "goal": work.goal });
        self.dirty = true;
        if work.done < work.goal {
            reply["next"] = json!(work.quiz.question.view());
            self.client(id)?.work = Some(work);
            return Ok(reply);
        }

        let profile = self.profile(id)?;
        let mut text = if work.collecting {
            format!("+{} pièces\u{a0}!", profile.collect(now))
        } else {
            match profile.build(work.kind, now) {
                Ok(()) => {
                    format!("{} niveau {} : terminé\u{a0}!", work.kind.name(), profile.village.level(work.kind))
                }
                Err(reason) => reason,
            }
        };
        for badge in profile.give_badges() {
            text += &format!(" Trophée gagné : {}.", badge.name);
        }
        reply["finished"] = json!(text);
        self.send_me(id, now);
        Ok(reply)
    }

    // --- Batailles ---

    /// Vérifie que le joueur n'est ni en bataille ni sur un chantier.
    fn free(&mut self, id: PlayerId) -> Result<(), String> {
        let client = self.client(id)?;
        if client.room.is_some() {
            return Err("Tu es déjà dans une partie.".into());
        }
        client.work = None;
        Ok(())
    }

    fn new_code(&self) -> String {
        loop {
            let code: String = (0..4).map(|_| LETTERS[fastrand::usize(..LETTERS.len())] as char).collect();
            if !self.battles.contains_key(&code) {
                return code;
            }
        }
    }

    fn attack(&mut self, id: PlayerId, fort: u8, focus: Option<String>) -> Reply {
        if !(1..=FORTS.len() as u8).contains(&fort) || !self.profile(id)?.fort_open(fort) {
            return Err("Ce fort n'est pas encore ouvert.".into());
        }
        let focus = focus.filter(|focus| SKILLS.iter().any(|(skill, _)| skill == focus));
        let code = self.new_code();
        self.enter(id, Battle::new(code, Mode::Solo { fort, focus }))?;
        self.start(id)
    }

    /// Entre dans une partie qui n'est pas (ou plus) dans la liste, et l'y remet.
    fn enter(&mut self, id: PlayerId, mut battle: Battle) -> Reply {
        let code = battle.code.clone();
        let entered = self.free(id).and_then(|()| self.profile(id).cloned()).and_then(|p| battle.add(id, &p));
        let solo = battle.fort().is_some();
        if !battle.is_empty() {
            self.battles.insert(code.clone(), battle);
        }
        entered?;
        self.client(id)?.room = Some(code.clone());
        if !solo {
            self.share(&code);
        }
        Ok(json!({ "code": code }))
    }

    fn room(&mut self, id: PlayerId) -> Result<&mut Battle, String> {
        let code = self.clients.get(&id).and_then(|c| c.room.as_ref());
        code.and_then(|code| self.battles.get_mut(code)).ok_or_else(|| "Tu n'es dans aucune partie.".into())
    }

    fn start(&mut self, id: PlayerId) -> Reply {
        let battle = self.room(id)?;
        battle.start(id)?;
        let code = battle.code.clone();
        self.share(&code);
        let battle = &self.battles[&code];
        for player in battle.ids() {
            self.send(player, &json!({ "type": "question", "question": battle.question_for(player) }));
        }
        Ok(Value::Null)
    }

    fn answer(&mut self, id: PlayerId, choice: Option<i64>, target: Option<usize>, now: i64) -> Reply {
        if let Some(work) = self.client(id)?.work.take() {
            return self.answer_work(id, work, choice, now);
        }
        let battle = self.room(id)?;
        let Some(outcome) = battle.answer(id, choice, target, now) else {
            return Ok(json!({ "ignored": true }));
        };
        let code = battle.code.clone();
        let next = battle.question_for(id);
        let over = battle.state == State::Done;
        let checked = Checked { correct: outcome.correct, question: outcome.question };
        self.profile(id)?.record(&checked.question.skill, checked.correct);
        self.dirty = true;
        if over {
            self.reward(&code, now);
        }
        self.share(&code);

        let mut reply = describe(&checked, PENALTY_MS);
        reply["damage"] = json!(outcome.damage);
        reply["hit"] = json!(outcome.hit);
        reply["lost"] = json!(outcome.lost);
        reply["next"] = json!(next);
        Ok(reply)
    }

    /// Donne ses gains à chaque joueur, avant d'annoncer la fin de la bataille.
    fn reward(&mut self, code: &str, now: i64) {
        let view = self.battles[code].view();
        for fighter in &view.players {
            let won = view.winner_id == Some(fighter.id);
            let away = self.away.iter_mut().find(|away| away.id == fighter.id);
            let key =
                away.as_ref().map(|away| &away.key).or(self.clients.get(&fighter.id).and_then(|c| c.key.as_ref()));
            let Some(profile) = key.and_then(|key| self.profiles.get_mut(key)) else { continue };
            let prize = json!({ "type": "prize", "prize": profile.apply_battle(fighter, won, view.fort) });
            match away {
                Some(away) => away.prize = Some(prize),
                None => self.send(fighter.id, &prize),
            }
            self.send_me(fighter.id, now);
        }
    }

    fn leave(&mut self, id: PlayerId) {
        let Some(client) = self.clients.get_mut(&id) else { return };
        client.work = None;
        if let Some(code) = client.room.take() {
            self.quit(id, &code);
        }
    }

    fn quit(&mut self, id: PlayerId, code: &str) {
        let Some(battle) = self.battles.get_mut(code) else { return };
        battle.remove(id);
        if battle.is_empty() {
            self.battles.remove(code);
        } else {
            self.share(code);
        }
    }

    // --- Envois ---

    /// Envoie l'état de la partie à tous ses joueurs. `you` dit à chacun qui il est.
    fn share(&self, code: &str) {
        let Some(battle) = self.battles.get(code) else { return };
        let mut message = json!({ "type": "room", "room": battle.view() });
        for id in battle.ids() {
            message["you"] = json!(id);
            self.send(id, &message);
        }
    }

    fn send(&self, id: PlayerId, message: &Value) {
        if let Some(client) = self.clients.get(&id) {
            // Un échec veut dire que la connexion se ferme : `disconnect` va suivre.
            let _ = client.out.send(message.to_string());
        }
    }
}

fn describe(checked: &Checked, penalty: i64) -> Value {
    let wait = if checked.correct { 0 } else { penalty };
    json!({
        "correct": checked.correct, "answer": checked.question.answer, "tip": checked.question.tip, "wait": wait,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::sync::mpsc::unbounded_channel;

    #[test]
    fn une_place_abandonnee_est_liberee() {
        let mut world = World::default();
        let (out, _messages) = unbounded_channel();
        let ids = ["Lina", "Sam"].map(|name| {
            let id = world.connect(out.clone());
            world.receive(id, &json!({ "type": "hello", "name": name, "token": name }).to_string(), 0);
            id
        });
        world.receive(ids[0], r#"{ "type": "create" }"#, 0);
        let code = world.battles.keys().next().unwrap().clone();
        world.receive(ids[1], &json!({ "type": "join", "code": code }).to_string(), 0);

        world.disconnect(ids[0], 1000);
        world.clean(1000 + AWAY_MS - 1);
        assert_eq!(world.battles[&code].ids(), ids);
        world.clean(1000 + AWAY_MS);
        assert_eq!((world.battles[&code].ids(), world.battles[&code].host_id), (vec![ids[1]], Some(ids[1])));
        world.disconnect(ids[1], 0);
        world.clean(AWAY_MS);
        assert!(world.battles.is_empty() && world.away.is_empty());

        // Avec un autre prénom, on ne reprend pas la partie, et la place est rendue.
        let id = world.connect(out.clone());
        world.receive(id, r#"{ "type": "hello", "name": "Lina", "token": "x" }"#, 0);
        world.receive(id, r#"{ "type": "create" }"#, 0);
        world.disconnect(id, 0);
        let id = world.connect(out);
        world.receive(id, r#"{ "type": "hello", "name": "Sam", "token": "x" }"#, 0);
        assert!(world.battles.is_empty() && world.away.is_empty());
    }
}
