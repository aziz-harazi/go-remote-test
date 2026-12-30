//! Serveur web : les fichiers de la page et une connexion WebSocket par joueur.

use crate::store;
use crate::world::World;
use axum::Router;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use futures_util::{SinkExt, StreamExt};
use rust_embed::RustEmbed;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tokio::sync::mpsc::unbounded_channel;

const MESSAGE_MAX: usize = 16 * 1024;

/// La page et les dessins, inclus dans le programme.
#[derive(RustEmbed)]
#[folder = "web/"]
struct Web;

#[derive(Clone)]
pub struct App {
    world: Arc<Mutex<World>>,
    file: PathBuf,
}

impl App {
    pub fn open(file: PathBuf) -> std::io::Result<Self> {
        let world = World::new(store::load(&file)?);
        Ok(Self { world: Arc::new(Mutex::new(world)), file })
    }

    fn world(&self) -> MutexGuard<'_, World> {
        self.world.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    pub fn save(&self) {
        let mut world = self.world();
        if world.dirty {
            match store::save(&self.file, &world.profiles) {
                Ok(()) => world.dirty = false,
                Err(error) => eprintln!("Sauvegarde impossible dans {} : {error}", self.file.display()),
            }
        }
    }

    /// Toutes les 2 secondes : enregistre ce qui a changé et libère les places abandonnées.
    pub async fn maintain(self) {
        loop {
            tokio::time::sleep(Duration::from_secs(2)).await;
            self.world().clean(now());
            self.save();
        }
    }

    pub fn router(self) -> Router {
        Router::new()
            .route("/ws", get(connect))
            .route("/", get(|headers| async move { file("index.html", &headers) }))
            .route("/{*path}", get(|Path(path): Path<String>, headers| async move { file(&path, &headers) }))
            .with_state(self)
    }
}

fn now() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |time| time.as_millis() as i64)
}

fn file(path: &str, headers: &HeaderMap) -> Response {
    let Some(file) = Web::get(path) else {
        return (StatusCode::NOT_FOUND, "Page introuvable").into_response();
    };
    // Le navigateur garde les dessins, et vérifie s'ils ont changé.
    let hash: String = file.metadata.sha256_hash().iter().take(12).map(|byte| format!("{byte:02x}")).collect();
    let tag = format!("\"{hash}\"");
    let cache = [(header::ETAG, tag.clone()), (header::CACHE_CONTROL, "no-cache".into())];
    if headers.get(header::IF_NONE_MATCH).is_some_and(|known| known.as_bytes() == tag.as_bytes()) {
        return (StatusCode::NOT_MODIFIED, cache).into_response();
    }
    let kind = [(header::CONTENT_TYPE, file.metadata.mimetype().to_owned())];
    (cache, kind, file.data.into_owned()).into_response()
}

/// Une page d'un autre site ne doit pas pouvoir jouer à la place du joueur.
fn same_site(headers: &HeaderMap) -> bool {
    let text = |name| headers.get(name).and_then(|value| value.to_str().ok());
    match (text(header::ORIGIN), text(header::HOST)) {
        (Some(origin), Some(host)) => origin.split_once("://").is_some_and(|(_, site)| site == host),
        (origin, _) => origin.is_none(),
    }
}

async fn connect(State(app): State<App>, headers: HeaderMap, upgrade: WebSocketUpgrade) -> Response {
    if !same_site(&headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    upgrade.max_message_size(MESSAGE_MAX).on_upgrade(|socket| talk(app, socket))
}

async fn talk(app: App, socket: WebSocket) {
    let (mut sender, mut receiver) = socket.split();
    let (out, mut messages) = unbounded_channel::<String>();
    let id = app.world().connect(out);
    let mut heartbeat = tokio::time::interval(Duration::from_secs(20));
    let mut answered = true;
    loop {
        tokio::select! {
            Some(text) = messages.recv() => {
                if sender.send(Message::Text(text.into())).await.is_err() { break }
            }
            message = receiver.next() => match message {
                Some(Ok(Message::Text(text))) => app.world().receive(id, &text, now()),
                Some(Ok(Message::Pong(_))) => answered = true,
                Some(Ok(Message::Close(_)) | Err(_)) | None => break,
                Some(Ok(_)) => {}
            },
            // Un téléphone éteint ne prévient pas : on le détecte ainsi.
            _ = heartbeat.tick() => {
                if !answered || sender.send(Message::Ping(Vec::new().into())).await.is_err() { break }
                answered = false;
            }
        }
    }
    app.world().disconnect(id, now());
}
