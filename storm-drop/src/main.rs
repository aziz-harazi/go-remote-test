use std::net::{IpAddr, UdpSocket};
use std::{env, error::Error};
use tokio::net::TcpListener;

/// Adresse de cet ordinateur sur le réseau local. Aucun message n'est envoyé.
fn ip_locale() -> Option<IpAddr> {
    let prise = UdpSocket::bind("0.0.0.0:0").ok()?;
    prise.connect("192.0.2.1:9").ok()?;
    prise.local_addr().ok().map(|adresse| adresse.ip()).filter(|ip| !ip.is_loopback())
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let port: u16 = env::var("PORT").map_or(Ok(3001), |port| port.parse())?;
    let dossier = env::var("PARTIES").unwrap_or_else(|_| "parties".into());
    let ecoute = TcpListener::bind(("0.0.0.0", port))
        .await
        .map_err(|erreur| format!("Le port {port} n'est pas disponible : {erreur}"))?;
    println!("Sur cet ordinateur : http://localhost:{port}");
    if let Some(ip) = ip_locale() {
        println!("Sur le même Wi-Fi :   http://{ip}:{port}");
    }
    println!("Progression enregistrée dans {dossier}/. Ctrl+C pour arrêter.");
    tokio::select! {
        fin = axum::serve(ecoute, storm_drop::application(dossier.into())) => fin?,
        fin = tokio::signal::ctrl_c() => fin?,
    }
    Ok(())
}
