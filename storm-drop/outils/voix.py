"""Enregistre tout l'anglais du jeu avec Piper, à partir de web/contenu.js.

    pip install piper-tts        # et ffmpeg, node
    python outils/voix.py en_GB-cori-medium.onnx en_US-john-medium.onnx

Seuls les fichiers manquants sont créés : supprimer un MP3 pour le refaire.
"""

import json
import subprocess
import sys
import wave
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"
LISTE = "import(process.argv[1]).then(m => console.log(JSON.stringify(m.aEnregistrer())))"


def main():
    from piper import PiperVoice, SynthesisConfig

    voix = {"f": PiperVoice.load(sys.argv[1]), "h": PiperVoice.load(sys.argv[2])}
    source = Path("/tmp/contenu-voix.mjs")
    source.write_text((WEB / "contenu.js").read_text())
    textes = json.loads(subprocess.check_output(["node", "-e", LISTE, str(source)]))
    brut = Path("/tmp/voix-en.wav")
    for cle, texte, qui in textes:
        mp3 = WEB / "voix" / f"{cle}.mp3"
        if mp3.exists():
            continue
        lu = texte if texte[-1] in ".!?" else texte + "."
        with wave.open(str(brut), "wb") as f:
            voix[qui].synthesize_wav(lu, f, syn_config=SynthesisConfig(length_scale=1.18, noise_scale=0.5))
        coupe = "silenceremove=start_periods=1:start_threshold=-55dB"
        filtre = f"{coupe},areverse,{coupe},areverse,loudnorm=I=-16:TP=-1.5,adelay=60,apad=pad_dur=0.15"
        subprocess.run(["ffmpeg", "-v", "quiet", "-y", "-i", brut, "-af", filtre, "-ac", "1", "-ar", "24000",
                        "-b:a", "40k", mp3], check=True)
    (WEB / "voix" / "textes.json").write_text(json.dumps({c: t for c, t, _ in textes}, indent=1) + "\n")


if __name__ == "__main__":
    main()
