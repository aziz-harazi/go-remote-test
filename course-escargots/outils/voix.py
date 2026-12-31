"""Enregistre les phrases du jeu avec Piper (voix française « siwis »).

    pip install piper-tts        # et ffmpeg
    python outils/voix.py chemin/vers/fr_FR-siwis-medium.onnx

Sans rien changer d'autre, on peut remplacer un fichier de web/voix/ par sa propre voix.
"""

import json
import subprocess
import sys
import wave
from pathlib import Path

COULEURS = "rouge bleu jaune vert orange violet rose marron noir blanc".split()
FORMES = {
    "rond": "le rond", "carre": "le carré", "triangle": "le triangle", "etoile": "l'étoile",
    "coeur": "le cœur", "rectangle": "le rectangle", "losange": "le losange", "ovale": "l'ovale",
}
ANIMAUX = {
    "chat": "le chat", "chien": "le chien", "vache": "la vache", "cochon": "le cochon",
    "mouton": "le mouton", "lapin": "le lapin", "canard": "le canard", "grenouille": "la grenouille",
    "lion": "le lion", "poisson": "le poisson", "elephant": "l'éléphant", "singe": "le singe",
}
CRIS = {
    "chat": "miaou, miaou", "chien": "wouaf, wouaf", "vache": "meuh", "cochon": "groin, groin",
    "mouton": "bè, bè", "canard": "coin, coin", "grenouille": "croa, croa",
}
# Le nom des lettres, écrit comme il se prononce.
LETTRES = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (
    "a, bé, cé, dé, eu, effe, gé, hache, i, ji, ka, elle, aime, haine, o, pé, ku, erre, esse, té, u, vé, "
    "double vé, ixe, i grec, zède").split(", ")))
NOMBRES = "un deux trois quatre cinq six sept huit neuf dix".split()

PHRASES = {
    "bonjour": "Bonjour ! Choisis ton petit yokaï !",
    "carte": "Touche la pierre qui brille !",
    "encore": "Essaie encore !",
    "comptons": "On compte ensemble !",
    "gagne": "Bravo ! Tu as réussi ! Touche la flèche pour continuer.",
    "ami": "Oh ! Tu as libéré un nouvel ami !",
    "fin": "Bravo ! Tu as fini tout le chemin ! C'est la fête !",
    "bravo-1": "Bravo !", "bravo-2": "Super !", "bravo-3": "Oui, c'est ça !", "bravo-4": "Bien joué !",
    "theme-couleur": "On joue avec les couleurs !",
    "theme-forme": "On joue avec les formes !",
    "theme-animal": "On joue avec les animaux !",
    "theme-lettre": "On joue avec les lettres !",
    "theme-chiffre": "On joue avec les chiffres !",
    "combien-luciole": "Combien y a-t-il de lucioles ?",
    "combien-gateau": "Combien y a-t-il de gâteaux ?",
    "combien-champignon": "Combien y a-t-il de champignons ?",
}
for nom in ("Lumi", "Kapi", "Goro", "Kitsou", "Paraplou", "Tanou", "Moki", "Rio"):
    PHRASES[f"moi-{nom.lower()}"] = f"Coucou ! Moi, c'est {nom} !"
for c in COULEURS:
    PHRASES[f"q-couleur-{c}"] = f"Touche la flamme {dict(vert='verte', violet='violette', noir='noire', blanc='blanche', bleu='bleue').get(c, c)} !"
    PHRASES[f"c-couleur-{c}"] = f"C'est la couleur {c} !"
for groupe, noms in (("forme", FORMES), ("animal", ANIMAUX)):
    for cle, nom in noms.items():
        PHRASES[f"q-{groupe}-{cle}"] = f"Où est {nom} ?" if groupe == "animal" else f"Touche {nom} !"
        PHRASES[f"c-{groupe}-{cle}"] = f"C'est {nom} !"
for cle, cri in CRIS.items():
    PHRASES[f"cri-{cle}"] = f"Quel animal fait : {cri} ?"
for lettre, son in LETTRES.items():
    PHRASES[f"q-lettre-{lettre}"] = f"Touche la lettre, {son} !"
    PHRASES[f"c-lettre-{lettre}"] = f"C'est la lettre, {son} !"
for i, nombre in enumerate(NOMBRES, 1):
    PHRASES[f"q-chiffre-{i}"] = f"Touche le chiffre, {nombre} !"
    PHRASES[f"c-chiffre-{i}"] = f"C'est le chiffre, {nombre} !"
    PHRASES[f"n-{i}"] = f"{nombre.capitalize()}."


def main():
    from piper import PiperVoice, SynthesisConfig

    voix = PiperVoice.load(sys.argv[1])
    dossier = Path(__file__).parent.parent / "web" / "voix"
    brut = Path("/tmp/phrase.wav")
    for cle, texte in PHRASES.items():
        with wave.open(str(brut), "wb") as f:
            voix.synthesize_wav(texte, f, syn_config=SynthesisConfig(length_scale=1.42, noise_scale=0.5))
        # Un peu plus aigu et plus gai, sans les silences, à un volume régulier.
        coupe = "silenceremove=start_periods=1:start_threshold=-58dB"
        filtre = f"asetrate=22050*1.06,aresample=44100,{coupe},areverse,{coupe},areverse,loudnorm=I=-16:TP=-1.5,adelay=60,apad=pad_dur=0.15"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", brut, "-af", filtre, "-ac", "1", "-ar", "44100",
                        "-b:a", "56k", dossier / f"{cle}.mp3"], check=True)
    (dossier / "phrases.json").write_text(json.dumps(PHRASES, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()
