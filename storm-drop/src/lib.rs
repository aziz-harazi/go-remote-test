//! Sert la page du jeu et garde la progression de chaque joueur dans un fichier JSON.

use axum::Router;
use axum::body::Bytes;
use axum::extract::{DefaultBodyLimit, Path, State};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use rust_embed::RustEmbed;
use serde_json::Value;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::{fs, io};

const PARTIE_MAX: usize = 512 * 1024;

/// La page, les voix et le moteur 3D, inclus dans le programme.
#[derive(RustEmbed)]
#[folder = "web/"]
struct Web;

#[derive(Clone)]
struct Parties {
    dossier: PathBuf,
    /// Une seule écriture à la fois.
    verrou: Arc<Mutex<()>>,
}

pub fn application(dossier: PathBuf) -> Router {
    Router::new()
        .route("/", get(|headers| async move { fichier("index.html", &headers) }))
        .route("/api/etat", get(|| async { axum::Json(serde_json::json!({ "jeu": "storm-drop" })) }))
        .route("/api/joueurs/{nom}", get(lire).put(ecrire))
        .route("/{*chemin}", get(|Path(chemin): Path<String>, headers| async move { fichier(&chemin, &headers) }))
        .layer(DefaultBodyLimit::max(PARTIE_MAX))
        .with_state(Parties { dossier, verrou: Arc::default() })
}

impl Parties {
    /// Le pseudo est écrit en hexadécimal : il ne peut pas sortir du dossier.
    fn chemin(&self, nom: &str) -> Option<PathBuf> {
        let nom = nom.trim().to_lowercase();
        let permis = !nom.is_empty() && nom.chars().count() <= 16;
        permis.then(|| {
            let code: String = nom.bytes().map(|octet| format!("{octet:02x}")).collect();
            self.dossier.join(format!("{code}.json"))
        })
    }
}

async fn lire(State(parties): State<Parties>, Path(nom): Path<String>) -> Response {
    let Some(chemin) = parties.chemin(&nom) else {
        return StatusCode::BAD_REQUEST.into_response();
    };
    match fs::read(chemin) {
        Ok(texte) => {
            ([(header::CONTENT_TYPE, "application/json"), (header::CACHE_CONTROL, "no-store")], texte).into_response()
        }
        Err(erreur) if erreur.kind() == io::ErrorKind::NotFound => StatusCode::NOT_FOUND.into_response(),
        Err(erreur) => panne(&erreur),
    }
}

async fn ecrire(State(parties): State<Parties>, Path(nom): Path<String>, headers: HeaderMap, corps: Bytes) -> Response {
    if !meme_site(&headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let (Some(chemin), Ok(Value::Object(partie))) = (parties.chemin(&nom), serde_json::from_slice(&corps)) else {
        return StatusCode::BAD_REQUEST.into_response();
    };
    let _garde = parties.verrou.lock().unwrap_or_else(|poison| poison.into_inner());
    // Un appareil resté ouvert avec une vieille partie ne doit pas effacer la plus récente.
    let date = |partie: &serde_json::Map<String, Value>| partie.get("majLe").and_then(Value::as_i64).unwrap_or(0);
    let ancienne = fs::read(&chemin).ok().and_then(|texte| serde_json::from_slice(&texte).ok());
    if ancienne.is_some_and(|ancienne| date(&ancienne) > date(&partie)) {
        return StatusCode::CONFLICT.into_response();
    }
    // Écrit à côté puis renomme, pour ne jamais laisser un fichier à moitié écrit.
    let brouillon = chemin.with_extension("tmp");
    let ecrit = fs::create_dir_all(&parties.dossier)
        .and_then(|()| fs::write(&brouillon, &corps))
        .and_then(|()| fs::rename(&brouillon, &chemin));
    match ecrit {
        Ok(()) => StatusCode::NO_CONTENT.into_response(),
        Err(erreur) => panne(&erreur),
    }
}

fn panne(erreur: &io::Error) -> Response {
    eprintln!("Sauvegarde : {erreur}");
    StatusCode::INTERNAL_SERVER_ERROR.into_response()
}

/// Une page d'un autre site ne doit pas pouvoir modifier une partie.
fn meme_site(headers: &HeaderMap) -> bool {
    let texte = |nom| headers.get(nom).and_then(|valeur| valeur.to_str().ok());
    match (texte(header::ORIGIN), texte(header::HOST)) {
        (Some(origine), Some(hote)) => origine.split_once("://").is_some_and(|(_, site)| site == hote),
        (origine, _) => origine.is_none(),
    }
}

fn fichier(chemin: &str, headers: &HeaderMap) -> Response {
    let Some(fichier) = Web::get(chemin) else {
        return (StatusCode::NOT_FOUND, "Page introuvable").into_response();
    };
    let marque: String = fichier.metadata.sha256_hash().iter().take(12).map(|octet| format!("{octet:02x}")).collect();
    let marque = format!("\"{marque}\"");
    let cache = [(header::ETAG, marque.clone()), (header::CACHE_CONTROL, "no-cache".into())];
    if headers.get(header::IF_NONE_MATCH).is_some_and(|connue| connue.as_bytes() == marque.as_bytes()) {
        return (StatusCode::NOT_MODIFIED, cache).into_response();
    }
    let genre =
        [(header::CONTENT_TYPE, fichier.metadata.mimetype().to_owned()), (header::ACCEPT_RANGES, "bytes".into())];
    let total = fichier.data.len();
    let demande = headers.get(header::RANGE).and_then(|valeur| valeur.to_str().ok());
    if let Some((debut, fin)) = demande.and_then(|texte| morceau(texte, total)) {
        let place = [(header::CONTENT_RANGE, format!("bytes {debut}-{fin}/{total}"))];
        return (StatusCode::PARTIAL_CONTENT, cache, genre, place, fichier.data[debut..=fin].to_vec()).into_response();
    }
    (cache, genre, fichier.data.into_owned()).into_response()
}

/// Premier et dernier octets demandés. Sans cela, l'iPhone refuse de lire les voix.
fn morceau(texte: &str, total: usize) -> Option<(usize, usize)> {
    let (debut, fin) = texte.strip_prefix("bytes=")?.split_once('-')?;
    let dernier = total.checked_sub(1)?;
    let (debut, fin) = match (debut, fin) {
        ("", taille) => (total.saturating_sub(taille.parse().ok()?), dernier),
        (debut, "") => (debut.parse().ok()?, dernier),
        (debut, fin) => (debut.parse().ok()?, fin.parse::<usize>().ok()?.min(dernier)),
    };
    (debut <= fin).then_some((debut, fin))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn les_morceaux_restent_dans_le_fichier() {
        assert_eq!(morceau("bytes=0-1", 10), Some((0, 1)));
        assert_eq!(morceau("bytes=-3", 10), Some((7, 9)));
        assert_eq!(morceau("bytes=4-99", 10), Some((4, 9)));
        for faux in ["bytes=12-", "bytes=5-2", "bytes=a-b", "0-1"] {
            assert_eq!(morceau(faux, 10), None, "{faux}");
        }
    }

    #[test]
    fn chaque_texte_a_sa_voix() {
        let liste = Web::get("voix/textes.json").unwrap();
        let textes: std::collections::BTreeMap<String, String> = serde_json::from_slice(&liste.data).unwrap();
        assert!(textes.len() > 400);
        for cle in textes.keys() {
            assert!(Web::get(&format!("voix/{cle}.mp3")).is_some_and(|voix| voix.data.len() > 1000), "{cle}");
        }
    }
}
