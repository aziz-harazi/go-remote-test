//! Parties complètes, par de vraies connexions WebSocket.

use futures_util::{SinkExt, StreamExt};
use royaume_coquilles::server::App;
use serde_json::{Value, json};
use std::collections::VecDeque;
use std::path::PathBuf;
use tokio::net::{TcpListener, TcpStream};
use tokio_tungstenite::tungstenite::{Message, client::IntoClientRequest};
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream, connect_async};

struct Player {
    socket: WebSocketStream<MaybeTlsStream<TcpStream>>,
    waiting: VecDeque<Value>,
    question: Value,
    last: i64,
}

impl Player {
    async fn new(site: &str, name: &str) -> Self {
        let (player, resumed) = Self::open(site, name, None).await;
        assert!(!resumed);
        player
    }

    /// Se connecte, et dit si une partie en cours a été retrouvée.
    async fn open(site: &str, name: &str, token: Option<&str>) -> (Self, bool) {
        let (socket, _) = connect_async(format!("ws://{site}/ws")).await.unwrap();
        let mut player = Self { socket, waiting: VecDeque::new(), question: Value::Null, last: 0 };
        let reply = player.ask(json!({ "type": "hello", "name": name, "token": token })).await;
        assert!(reply["error"].is_null());
        (player, reply["resumed"] == true)
    }

    async fn read(&mut self) -> Value {
        loop {
            if let Message::Text(text) = self.socket.next().await.unwrap().unwrap() {
                return serde_json::from_str(&text).unwrap();
            }
        }
    }

    /// Envoie une action et attend sa réponse.
    async fn ask(&mut self, mut message: Value) -> Value {
        self.last += 1;
        message["id"] = json!(self.last);
        self.socket.send(Message::text(message.to_string())).await.unwrap();
        loop {
            let received = self.read().await;
            if received["type"] == "reply" {
                assert_eq!(received["id"], self.last);
                return received;
            }
            self.waiting.push_back(received);
        }
    }

    /// Le prochain message de ce type, déjà reçu ou à venir.
    async fn next(&mut self, kind: &str) -> Value {
        while let Some(message) = self.waiting.pop_front() {
            if message["type"] == kind {
                return message;
            }
        }
        loop {
            let message = self.read().await;
            if message["type"] == kind {
                return message;
            }
        }
    }

    async fn answer_well(&mut self) -> Value {
        let text = self.question["text"].as_str().unwrap().to_owned();
        let words: Vec<&str> = text.split(' ').collect();
        let (a, b): (i64, i64) = (words[0].parse().unwrap(), words[2].parse().unwrap());
        let choice = match words[1] {
            "+" => a + b,
            "−" => a - b,
            _ => a * b,
        };
        let reply = self.ask(json!({ "type": "answer", "choice": choice })).await;
        assert_eq!(reply["correct"], true, "{text}");
        self.question = reply["next"].clone();
        reply
    }
}

async fn serve(file: &str) -> (App, String, PathBuf) {
    let path = std::env::temp_dir().join(format!("coquilles-{}-{file}.json", std::process::id()));
    let app = App::open(path.clone()).unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let site = listener.local_addr().unwrap().to_string();
    let router = app.clone().router();
    tokio::spawn(async move { axum::serve(listener, router).await });
    (app, site, path)
}

#[tokio::test]
async fn une_bataille_complete_a_deux() {
    let (_, site, _) = serve("duel").await;
    let mut lina = Player::new(&site, "Lina").await;
    let mut sam = Player::new(&site, "Sam").await;

    let code = lina.ask(json!({ "type": "create" })).await["code"].as_str().unwrap().to_owned();
    assert!(sam.ask(json!({ "type": "join", "code": "????" })).await["error"].is_string());
    let joined = sam.ask(json!({ "type": "join", "code": code.to_lowercase() })).await;
    assert_eq!(joined["code"], code);
    assert!(sam.ask(json!({ "type": "start" })).await["error"].is_string());
    assert!(lina.ask(json!({ "type": "start" })).await["error"].is_null());
    lina.question = lina.next("question").await["question"].clone();
    let question = sam.next("question").await["question"].clone();
    assert_eq!(question.as_object().unwrap().len(), 3); // texte, choix, retour : pas la réponse

    while !lina.question.is_null() {
        lina.answer_well().await;
    }
    assert_eq!(lina.next("prize").await["prize"]["badges"].as_array().unwrap().len(), 2);
    let end = loop {
        let message = sam.next("room").await;
        if message["room"]["state"] == "done" {
            break message;
        }
    };
    assert_eq!(end["room"]["players"][0]["percent"], 100);
    assert_ne!(end["room"]["winnerId"], end["you"]);

    drop(lina);
    assert_eq!(sam.next("room").await["room"]["players"].as_array().unwrap().len(), 1);
    assert!(sam.ask(json!({ "type": "leave" })).await["error"].is_null());
}

#[tokio::test]
async fn on_attaque_on_construit_et_on_retrouve_son_village() {
    let (app, site, path) = serve("village").await;
    let mut lina = Player::new(&site, "Lina").await;
    assert!(lina.ask(json!({ "type": "attack", "fort": 2 })).await["error"].is_string());
    assert!(lina.ask(json!({ "type": "attack", "fort": 0 })).await["error"].is_string());
    lina.ask(json!({ "type": "attack", "fort": 1, "focus": "t7" })).await;
    lina.question = lina.next("question").await["question"].clone();
    assert!(lina.question["text"].as_str().unwrap().starts_with("7 × "));
    while !lina.question.is_null() {
        lina.answer_well().await;
    }
    lina.ask(json!({ "type": "leave" })).await;

    let work = lina.ask(json!({ "type": "build", "kind": "mine" })).await;
    lina.question = work["question"].clone();
    let done = loop {
        let reply = lina.answer_well().await;
        if reply["finished"].is_string() {
            break reply;
        }
    };
    assert_eq!(done["work"], json!({ "done": 3, "goal": 3 }));
    app.save();

    // Autre appareil, après un redémarrage.
    let again = App::open(path.clone()).unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let site = listener.local_addr().unwrap().to_string();
    tokio::spawn(async move { axum::serve(listener, again.router()).await });
    let mut tablet = Player::new(&site, " LINA ").await;
    let me = tablet.next("me").await["me"].clone();
    assert_eq!((&me["buildings"][1]["level"], &me["forts"][0]["stars"]), (&json!(1), &json!(3)));
    std::fs::remove_file(path).unwrap();
}

#[tokio::test]
async fn un_joueur_deconnecte_retrouve_sa_bataille() {
    let (_, site, _) = serve("retour").await;
    let mut lina = Player::new(&site, "Lina").await;
    let (mut sam, _) = Player::open(&site, "Sam", Some("sam")).await;
    let code = lina.ask(json!({ "type": "create" })).await["code"].clone();
    sam.ask(json!({ "type": "join", "code": code })).await;
    lina.ask(json!({ "type": "start" })).await;
    lina.question = lina.next("question").await["question"].clone();
    sam.question = sam.next("question").await["question"].clone();
    sam.answer_well().await;
    let question = sam.question.clone();

    // Coupure : les autres voient l'absence.
    lina.waiting.clear();
    drop(sam);
    while lina.next("room").await["room"]["players"][1]["away"] != true {}
    let (mut sam, resumed) = Player::open(&site, "Sam", Some("sam")).await;
    assert!(resumed);
    assert_eq!(sam.next("room").await["room"]["players"][1]["correct"], 1);
    assert_eq!(sam.next("question").await["question"], question);

    // Retour avant que l'ancienne connexion soit fermée, puis fin de partie pendant une absence.
    let (again, resumed) = Player::open(&site, "Sam", Some("sam")).await;
    assert!(resumed);
    lina.waiting.clear();
    drop((sam, again));
    while lina.next("room").await["room"]["players"][1]["away"] != true {}
    while !lina.question.is_null() {
        lina.answer_well().await;
    }
    let (mut sam, resumed) = Player::open(&site, "Sam", Some("sam")).await;
    assert!(resumed);
    assert_eq!(sam.next("prize").await["prize"]["xp"], 10);
    assert_eq!(sam.next("room").await["room"]["state"], "done");
}

#[tokio::test]
async fn les_messages_invalides_et_les_autres_sites_sont_refuses() {
    let (_, site, _) = serve("invalide").await;
    let mut lina = Player::new(&site, "Lina").await;
    for bad in [
        json!({}),
        json!({ "type": "zzz" }),
        json!({ "type": "hello", "name": "  " }),
        json!({ "type": "answer", "choice": 1, "target": -4 }),
        json!({ "type": "answer", "choice": 1 }),
        json!({ "type": "start" }),
        json!({ "type": "build", "kind": "hutte" }),
        json!({ "type": "collect" }),
        json!({ "type": "character", "id": "dragon" }),
        json!({ "type": "hat", "id": "couronne" }),
        json!({ "type": "buy_hat", "id": "couronne" }),
    ] {
        assert!(lina.ask(bad.clone()).await["error"].is_string(), "{bad}");
    }
    let mut request = format!("ws://{site}/ws").into_client_request().unwrap();
    request.headers_mut().insert("Origin", "https://autre-site.example".parse().unwrap());
    assert!(connect_async(request).await.is_err());
}
