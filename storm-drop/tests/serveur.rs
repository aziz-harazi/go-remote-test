use axum::body::Body;
use axum::http::{Request, StatusCode};
use storm_drop::application;
use tower::ServiceExt;

async fn demander(app: &axum::Router, requete: Request<Body>) -> (StatusCode, String) {
    let reponse = app.clone().oneshot(requete).await.unwrap();
    let statut = reponse.status();
    let corps = axum::body::to_bytes(reponse.into_body(), usize::MAX).await.unwrap();
    (statut, String::from_utf8_lossy(&corps).into_owned())
}
fn lire(chemin: &str) -> Request<Body> {
    Request::get(chemin).body(Body::empty()).unwrap()
}
fn ecrire(chemin: &str, corps: &str) -> Request<Body> {
    Request::put(chemin).body(Body::from(corps.to_owned())).unwrap()
}

#[tokio::test]
async fn une_partie_se_retrouve_et_la_plus_recente_gagne() {
    let dossier = std::env::temp_dir().join(format!("storm-drop-{}", std::process::id()));
    let app = application(dossier.clone());
    assert_eq!(demander(&app, lire("/api/joueurs/neo")).await.0, StatusCode::NOT_FOUND);
    assert_eq!(demander(&app, ecrire("/api/joueurs/neo", r#"{"xp":10,"majLe":5}"#)).await.0, StatusCode::NO_CONTENT);
    assert_eq!(demander(&app, ecrire("/api/joueurs/NEO", r#"{"xp":2,"majLe":3}"#)).await.0, StatusCode::CONFLICT);
    assert!(demander(&app, lire("/api/joueurs/Neo")).await.1.contains("\"xp\":10"));
    // Le même programme relancé retrouve la partie.
    assert!(demander(&application(dossier.clone()), lire("/api/joueurs/neo")).await.1.contains("\"xp\":10"));
    for (chemin, corps) in [
        ("/api/joueurs/neo", "pas du json"),
        ("/api/joueurs/neo", "[1]"),
        ("/api/joueurs/un-pseudo-beaucoup-trop-long", "{}"),
    ] {
        assert_eq!(demander(&app, ecrire(chemin, corps)).await.0, StatusCode::BAD_REQUEST);
    }
    // Un pseudo piégé reste dans le dossier.
    assert_eq!(demander(&app, ecrire("/api/joueurs/..%2F..%2Fx", "{}")).await.0, StatusCode::NO_CONTENT);
    assert_eq!(std::fs::read_dir(&dossier).unwrap().count(), 2);
    std::fs::remove_dir_all(dossier).unwrap();
}

#[tokio::test]
async fn un_autre_site_ne_peut_pas_ecrire() {
    let app = application(std::env::temp_dir().join("storm-drop-jamais"));
    let requete =
        Request::put("/api/joueurs/neo").header("origin", "http://ailleurs.test").header("host", "localhost:3001");
    assert_eq!(demander(&app, requete.body(Body::from("{}")).unwrap()).await.0, StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn la_page_est_servie() {
    let app = application("inutile".into());
    assert!(demander(&app, lire("/")).await.1.contains("Storm Drop"));
    let requete = Request::get("/voix/hello.mp3").header("range", "bytes=0-1").body(Body::empty()).unwrap();
    assert_eq!(demander(&app, requete).await.0, StatusCode::PARTIAL_CONTENT);
    assert_eq!(demander(&app, lire("/rien")).await.0, StatusCode::NOT_FOUND);
}
