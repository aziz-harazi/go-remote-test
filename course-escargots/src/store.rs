//! Sauvegarde des joueurs dans un fichier JSON.

use crate::progress::Profile;
use std::collections::BTreeMap;
use std::path::Path;
use std::{fs, io};

/// Un profil par prénom, sans tenir compte des majuscules.
pub type Profiles = BTreeMap<String, Profile>;

/// Un fichier illisible est une erreur : l'écraser ferait perdre toute la progression.
pub fn load(path: &Path) -> io::Result<Profiles> {
    match fs::read(path) {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(io::Error::from),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(Profiles::new()),
        Err(error) => Err(error),
    }
}

/// Écrit à côté puis renomme, pour ne jamais laisser un fichier à moitié écrit.
pub fn save(path: &Path, profiles: &Profiles) -> io::Result<()> {
    let draft = path.with_extension("json.tmp");
    fs::write(&draft, serde_json::to_vec_pretty(profiles)?)?;
    fs::rename(draft, path)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn on_retrouve_ce_qu_on_a_enregistre() {
        let folder = std::env::temp_dir().join(format!("coquilles-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let path = folder.join("joueurs.json");
        assert!(load(&path).unwrap().is_empty());

        let mut profile = Profile { coins: 42, ..Profile::new("Zoé") };
        profile.forts.insert(3, 2);
        profile.record("t7", true);
        save(&path, &Profiles::from([("zoé".into(), profile)])).unwrap();
        let zoe = &load(&path).unwrap()["zoé"];
        assert_eq!((zoe.coins, zoe.forts[&3], zoe.skills["t7"].as_str()), (42, 2, "1"));

        fs::write(&path, "abîmé").unwrap();
        assert!(load(&path).is_err());
        fs::remove_dir_all(folder).unwrap();
    }
}
