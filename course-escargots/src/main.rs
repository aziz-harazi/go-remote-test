use royaume_coquilles::server::App;
use std::net::{IpAddr, UdpSocket};
use std::{env, error::Error};
use tokio::net::TcpListener;

/// Adresse de cet ordinateur sur le réseau local. Aucun message n'est envoyé.
fn local_ip() -> Option<IpAddr> {
    let socket = UdpSocket::bind("0.0.0.0:0").ok()?;
    socket.connect("192.0.2.1:9").ok()?;
    socket.local_addr().ok().map(|address| address.ip()).filter(|ip| !ip.is_loopback())
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let port: u16 = env::var("PORT").map_or(Ok(3000), |port| port.parse())?;
    let file = env::var("JOUEURS").unwrap_or_else(|_| "joueurs.json".into());
    let app = App::open(file.clone().into()).map_err(|error| format!("Impossible de lire {file} : {error}"))?;
    let listener = TcpListener::bind(("0.0.0.0", port))
        .await
        .map_err(|error| format!("Le port {port} n'est pas disponible : {error}"))?;

    println!("Sur cet ordinateur : http://localhost:{port}");
    if let Some(ip) = local_ip() {
        println!("Sur le même Wi-Fi :   http://{ip}:{port}");
    }
    println!("Progression enregistrée dans {file}. Ctrl+C pour arrêter.");

    tokio::spawn(app.clone().save_often());
    tokio::select! {
        result = axum::serve(listener, app.clone().router()) => result?,
        result = tokio::signal::ctrl_c() => result?,
    }
    app.save();
    Ok(())
}
