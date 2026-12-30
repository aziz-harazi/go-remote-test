//! Création des calculs et des astuces, et suivi des erreurs à corriger.

use serde::{Deserialize, Serialize};
use std::collections::VecDeque;

/// Un calcul raté revient après 3 autres réponses.
pub const REVIEW_AFTER: u32 = 3;

/// Compétences du carnet : identifiant et nom affiché.
pub const SKILLS: [(&str, &str); 12] = [
    ("t2", "Table de 2"),
    ("t3", "Table de 3"),
    ("t4", "Table de 4"),
    ("t5", "Table de 5"),
    ("t6", "Table de 6"),
    ("t7", "Table de 7"),
    ("t8", "Table de 8"),
    ("t9", "Table de 9"),
    ("t10", "Table de 10"),
    ("plus", "Additions"),
    ("moins", "Soustractions"),
    ("grand", "Grandes multiplications"),
];

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Difficulty {
    Facile,
    #[default]
    Moyen,
    Difficile,
}

#[derive(Clone, Copy, PartialEq)]
enum Operation {
    Plus,
    Moins,
    Fois,
}

#[derive(Clone, Debug)]
pub struct Question {
    pub text: String,
    pub answer: i64,
    pub skill: String,
    pub tip: String,
    pub choices: Vec<i64>,
    pub review: bool,
    wrong: Vec<i64>,
}

/// Ce que le joueur voit : jamais la bonne réponse.
#[derive(Clone, Debug, Serialize)]
pub struct QuestionView {
    pub text: String,
    pub choices: Vec<i64>,
    pub review: bool,
}

impl Question {
    pub fn new(difficulty: Difficulty, focus: Option<&str>) -> Self {
        let ((sum_min, sum_max), table, factor) = match difficulty {
            Difficulty::Facile => ((2, 20), 2..=5, 1..=10),
            Difficulty::Moyen => ((10, 99), 2..=10, 2..=10),
            Difficulty::Difficile => ((100, 999), 11..=25, 2..=9),
        };
        let operation = match focus {
            Some("plus") => Operation::Plus,
            Some("moins") => Operation::Moins,
            Some(_) => Operation::Fois,
            None => [Operation::Plus, Operation::Moins, Operation::Fois][fastrand::usize(..3)],
        };
        let (a, b) = match (operation, focus) {
            (Operation::Fois, Some("grand")) => (fastrand::i64(11..=25), fastrand::i64(2..=9)),
            (Operation::Fois, Some(id)) => {
                let table = id.trim_start_matches('t').parse().unwrap_or(2);
                (table, fastrand::i64(2..=10))
            }
            (Operation::Fois, None) => (fastrand::i64(table), fastrand::i64(factor)),
            _ => {
                let a = fastrand::i64(sum_min..=sum_max);
                let b = fastrand::i64(sum_min..=sum_max);
                if operation == Operation::Moins { (a.max(b), a.min(b)) } else { (a, b) }
            }
        };
        let (answer, sign, skill) = match operation {
            Operation::Plus => (a + b, '+', "plus".to_owned()),
            Operation::Moins => (a - b, '−', "moins".to_owned()),
            Operation::Fois if a > 10 => (a * b, '×', "grand".to_owned()),
            Operation::Fois => (a * b, '×', format!("t{a}")),
        };
        // Fausses réponses plausibles : table voisine, retenue oubliée, petite erreur.
        let gaps = if operation == Operation::Fois { [a, b, 1] } else { [10, 1, 2] };
        let mut wrong: Vec<i64> =
            gaps.iter().flat_map(|gap| [answer + gap, answer - gap]).filter(|n| *n >= 0 && *n != answer).collect();
        wrong.sort_unstable();
        wrong.dedup();

        let mut question = Self {
            text: format!("{a} {sign} {b}"),
            answer,
            skill,
            tip: explain(a, operation, b),
            choices: Vec::new(),
            review: false,
            wrong,
        };
        question.shuffle();
        question
    }

    fn shuffle(&mut self) {
        fastrand::shuffle(&mut self.wrong);
        self.choices = self.wrong.iter().take(3).copied().chain([self.answer]).collect();
        fastrand::shuffle(&mut self.choices);
    }

    pub fn view(&self) -> QuestionView {
        QuestionView { text: self.text.clone(), choices: self.choices.clone(), review: self.review }
    }
}

/// Enchaîne les étapes : « 47 + 30 = 77, puis 77 + 8 = 85 ».
fn chain(start: i64, plus: bool, steps: &[i64]) -> String {
    let sign = if plus { '+' } else { '−' };
    let mut total = start;
    let steps: Vec<String> = steps
        .iter()
        .filter(|step| **step != 0)
        .map(|step| {
            let from = total;
            total += if plus { *step } else { -step };
            format!("{from} {sign} {step} = {total}")
        })
        .collect();
    steps.join(", puis ")
}

/// Explique une façon simple de trouver le résultat, qui termine toujours l'astuce.
fn explain(a: i64, operation: Operation, b: i64) -> String {
    if operation != Operation::Fois {
        let plus = operation == Operation::Plus;
        // Petits nombres : on passe par la dizaine.
        let to_ten = if plus { (10 - a % 10) % 10 } else { a % 10 };
        if b < 10 && to_ten > 0 && to_ten < b {
            return chain(a, plus, &[to_ten, b - to_ten]);
        }
        return chain(a, plus, &[b / 100 * 100, b % 100 / 10 * 10, b % 10]);
    }
    let result = a * b;
    if a > 10 {
        let (tens, units) = (a / 10 * 10, a % 10);
        if units == 0 {
            return format!("{} × {b} = {}, donc {a} × {b} = {result}", a / 10, a / 10 * b);
        }
        let (x, y) = (tens * b, units * b);
        return format!("{tens} × {b} = {x} et {units} × {b} = {y}. En tout : {x} + {y} = {result}");
    }
    // L'autre nombre, si l'un des deux vaut n.
    let other = |n| {
        if a == n {
            Some(b)
        } else if b == n {
            Some(a)
        } else {
            None
        }
    };
    if let Some(n) = other(1) {
        format!("Une seule fois {n}, c'est {result}")
    } else if let Some(n) = other(10) {
        format!("{n} fois une dizaine, c'est {result}")
    } else if let Some(n) = other(2) {
        format!("C'est le double de {n} : {n} + {n} = {result}")
    } else if let Some(n) = other(9) {
        format!("{n} × 10 = {t}, puis on enlève {n} : {t} − {n} = {result}", t = n * 10)
    } else if let Some(n) = other(5) {
        format!("{n} × 10 = {}, et la moitié, c'est {result}", n * 10)
    } else {
        let before = a * (b - 1);
        format!("{a} × {} = {before}, puis on ajoute {a} : {before} + {a} = {result}", b - 1)
    }
}

#[derive(Clone, Debug, Serialize)]
pub struct Missed {
    pub text: String,
    pub answer: i64,
    pub fixed: bool,
}

pub struct Checked {
    pub correct: bool,
    pub question: Question,
}

/// Une suite de calculs, où les calculs ratés reviennent.
pub struct Quiz {
    pub question: Question,
    pub missed: Vec<Missed>,
    difficulty: Difficulty,
    focus: Option<String>,
    penalty_ms: i64,
    locked_until: i64,
    answered: u32,
    review: VecDeque<(Question, u32)>,
}

impl Quiz {
    /// `penalty_ms` : le temps laissé pour lire l'astuce après une erreur.
    pub fn new(difficulty: Difficulty, focus: Option<String>, penalty_ms: i64) -> Self {
        Self {
            question: Question::new(difficulty, focus.as_deref()),
            missed: Vec::new(),
            difficulty,
            focus,
            penalty_ms,
            locked_until: 0,
            answered: 0,
            review: VecDeque::new(),
        }
    }

    /// Vérifie la réponse et prépare le calcul suivant, une fois sur deux sur `weak`.
    /// Renvoie None si la réponse arrive trop tôt.
    pub fn answer(&mut self, choice: Option<i64>, weak: Option<&str>, now: i64) -> Option<Checked> {
        if now < self.locked_until {
            return None;
        }
        self.answered += 1;
        let question = self.question.clone();
        let correct = choice == Some(question.answer);
        let missed = self.missed.iter_mut().find(|m| m.text == question.text);
        if correct {
            if let Some(missed) = missed {
                missed.fixed = true;
            }
        } else {
            self.locked_until = now + self.penalty_ms;
            match missed {
                Some(missed) => missed.fixed = false,
                None => self.missed.push(Missed { text: question.text.clone(), answer: question.answer, fixed: false }),
            }
            self.review.push_back((question.clone(), self.answered + REVIEW_AFTER));
        }
        let due = self.review.front().is_some_and(|(_, due)| *due <= self.answered);
        self.question = match self.review.pop_front_if(|_| due) {
            Some((mut again, _)) => {
                again.review = true;
                again.shuffle();
                again
            }
            None => {
                let weak = weak.filter(|_| self.answered % 2 == 1);
                Question::new(self.difficulty, self.focus.as_deref().or(weak))
            }
        };
        Some(Checked { correct, question })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn number(word: &str) -> Option<i64> {
        word.trim_end_matches([',', '.']).parse().ok()
    }
    fn compute(a: &str, sign: &str, b: &str) -> Option<i64> {
        let (a, b) = (number(a)?, number(b)?);
        match sign {
            "+" => Some(a + b),
            "−" => Some(a - b),
            "×" => Some(a * b),
            _ => None,
        }
    }

    fn check(q: &Question) {
        let words: Vec<&str> = q.text.split(' ').collect();
        assert_eq!(compute(words[0], words[1], words[2]), Some(q.answer), "{}", q.text);
        let mut choices = q.choices.clone();
        choices.sort_unstable();
        choices.dedup();
        assert_eq!(choices.len(), 4, "{} : {:?}", q.text, q.choices);
        assert!(choices.contains(&q.answer) && choices.iter().all(|c| *c >= 0));
        assert!(SKILLS.iter().any(|(id, _)| *id == q.skill), "{}", q.skill);
        // L'astuce finit par le bon résultat, et chaque égalité qu'elle contient est juste.
        let tip: Vec<&str> = q.tip.split(' ').collect();
        assert_eq!(number(tip[tip.len() - 1]), Some(q.answer), "{} : {}", q.text, q.tip);
        for w in tip.windows(5).filter(|w| w[3] == "=") {
            assert_eq!(compute(w[0], w[1], w[2]), number(w[4]), "{} : {}", q.text, q.tip);
        }
    }

    #[test]
    fn calculs_choix_et_astuces_sont_justes() {
        for difficulty in [Difficulty::Facile, Difficulty::Moyen, Difficulty::Difficile] {
            for _ in 0..10_000 {
                check(&Question::new(difficulty, None));
            }
        }
    }

    #[test]
    fn l_entrainement_reste_sur_la_competence_choisie() {
        for (id, _) in SKILLS {
            for _ in 0..300 {
                let q = Question::new(Difficulty::Moyen, Some(id));
                check(&q);
                assert_eq!(q.skill, id);
            }
        }
    }

    #[test]
    fn un_calcul_rate_bloque_puis_revient_et_peut_etre_corrige() {
        let mut quiz = Quiz::new(Difficulty::Moyen, None, 2500);
        let text = quiz.question.text.clone();
        assert!(!quiz.answer(None, None, 1000).unwrap().correct);
        assert!(quiz.answer(Some(quiz.question.answer), None, 3499).is_none());
        for _ in 0..REVIEW_AFTER {
            assert!(!quiz.question.review);
            assert!(quiz.answer(Some(quiz.question.answer), None, 3500).unwrap().correct);
        }
        assert!(quiz.question.review);
        assert_eq!(quiz.question.text, text);
        quiz.answer(Some(quiz.question.answer), None, 3500);
        assert!(quiz.missed.iter().find(|m| m.text == text).unwrap().fixed);
    }
}
