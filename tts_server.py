"""
Kokoro Neural TTS Local Server (OpenAI-compatible /v1/audio/speech)
Run this script on your local PC (in C:\\Users\\Saidul) to stream natural neural voice to your IELTS App!

Requirements:
    pip install kokoro-onnx soundfile fastapi uvicorn pydantic requests huggingface_hub
"""

import os
import io
import urllib.request
import requests
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
import soundfile as sf
import uvicorn

app = FastAPI(title="Local Kokoro Neural TTS Server")

ONNX_FILE = "kokoro-v0_19.onnx"
VOICES_FILE = "voices.bin"

# Verified working HuggingFace / GitHub download URLs
URL_MAP = {
    "onnx": [
        "https://huggingface.co/onnx-community/Kokoro-82M-ONNX/resolve/main/onnx/model.onnx",
        "https://huggingface.co/remikzn/kokoro-onnx/resolve/main/kokoro-v0_19.onnx",
        "https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/kokoro-v0_19.onnx"
    ],
    "voices": [
        "https://huggingface.co/remikzn/kokoro-onnx/resolve/main/voices.bin",
        "https://huggingface.co/remikzn/kokoro-onnx/resolve/main/voices.json",
        "https://github.com/thewhig/kokoro-onnx/releases/download/v0.3.1/voices.json",
        "https://github.com/thewhig/kokoro-onnx/releases/download/v0.3.1/voices.bin"
    ]
}

kokoro_engine = None

def clean_and_get_file(kind, target_filename, urls):
    # 1. Check if target file exists. If it's < 100KB (e.g. 9 bytes "Not Found"), delete it!
    if os.path.exists(target_filename):
        size = os.path.getsize(target_filename)
        if size < 100000:  # less than 100KB means corrupted 404 file
            print(f"🗑️ Deleting corrupted 404 dummy file ({size} bytes): {target_filename}")
            try:
                os.remove(target_filename)
            except Exception as e:
                print(f"Warning: could not remove {target_filename}: {e}")
        else:
            print(f"✅ Found valid local file: {target_filename} ({size / (1024*1024):.1f} MB)")
            return target_filename

    # 2. Check for any valid existing .onnx or .bin/.json file in current folder
    for f in os.listdir("."):
        if kind == "onnx" and f.endswith(".onnx") and os.path.getsize(f) > 100000:
            print(f"✅ Found local ONNX model file: {f}")
            return f
        if kind == "voices" and (f.startswith("voices") or f.endswith(".bin") or f.endswith(".json")) and os.path.getsize(f) > 1000:
            print(f"✅ Found local voices file: {f}")
            return f

    # 3. Try Hugging Face Hub library if installed
    try:
        from huggingface_hub import hf_hub_download
        print(f"⬇️ Attempting automatic download via huggingface_hub for {kind}...")
        if kind == "onnx":
            path = hf_hub_download(repo_id="onnx-community/Kokoro-82M-ONNX", filename="onnx/model.onnx")
            print(f"✅ Downloaded {kind} via HuggingFace Hub: {path}")
            return path
        else:
            # Try remikzn/kokoro-onnx repo on HF
            try:
                path = hf_hub_download(repo_id="remikzn/kokoro-onnx", filename="voices.bin")
                print(f"✅ Downloaded {kind} via HuggingFace Hub (remikzn/kokoro-onnx): {path}")
                return path
            except Exception:
                path = hf_hub_download(repo_id="remikzn/kokoro-onnx", filename="voices.json")
                print(f"✅ Downloaded {kind} via HuggingFace Hub (remikzn/kokoro-onnx): {path}")
                return path
    except Exception as e:
        print(f"ℹ️ huggingface_hub note: {e}")

    # 4. Attempt downloading via urllib / requests
    for url in urls:
        try:
            print(f"⬇️ Downloading {target_filename} from {url}...")
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
            with urllib.request.urlopen(req) as response, open(target_filename, 'wb') as out_file:
                content = response.read()
                if len(content) > 1000:
                    out_file.write(content)
                    print(f"✅ Downloaded {target_filename} ({len(content)/(1024*1024):.1f} MB)")
                    return target_filename
                else:
                    print(f"⚠️ Received small payload ({len(content)} bytes) from {url}")
        except Exception as e:
            print(f"⚠️ Download failed for {url}: {e}")

    return None

@app.on_event("startup")
def init_kokoro():
    global kokoro_engine
    try:
        from kokoro_onnx import Kokoro
    except ImportError:
        print("\n❌ Error: kokoro-onnx package not found!")
        print("Run: pip install kokoro-onnx soundfile fastapi uvicorn pydantic requests huggingface_hub\n")
        return

    onnx_path = clean_and_get_file("onnx", ONNX_FILE, URL_MAP["onnx"])
    voices_path = clean_and_get_file("voices", VOICES_FILE, URL_MAP["voices"])

    if not onnx_path or not voices_path:
        print("\n" + "!"*60)
        print("⚠️ MODEL FILES NEEDED")
        print("Run this 1-line Python command in PowerShell to download model automatically:")
        print('python -c "from huggingface_hub import hf_hub_download; hf_hub_download(\'onnx-community/Kokoro-82M-ONNX\', \'onnx/model.onnx\', local_dir=\'.\'); hf_hub_download(\'remikzn/kokoro-onnx\', \'voices.bin\', local_dir=\'.\')"')
        print("!"*60 + "\n")
        return

    try:
        print(f"\n⚡ Initializing Kokoro Neural Engine ({onnx_path}, {voices_path})...")
        kokoro_engine = Kokoro(onnx_path, voices_path)
        print("\n" + "="*55)
        print("🚀 Kokoro Neural TTS is running successfully on http://localhost:8880")
        print("="*55 + "\n")
    except Exception as e:
        print(f"\n❌ Kokoro Engine load error: {e}")

class SpeechRequest(BaseModel):
    input: str
    voice: str = "af_heart"
    speed: float = 1.0

@app.post("/v1/audio/speech")
async def generate_speech(req: SpeechRequest):
    if not kokoro_engine:
        raise HTTPException(status_code=500, detail="Kokoro TTS model not loaded. Download model files first.")

    text = req.input.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text input cannot be empty")

    try:
        samples, sample_rate = kokoro_engine.create(text, voice=req.voice, speed=req.speed, lang="en-us")

        buffer = io.BytesIO()
        sf.write(buffer, samples, sample_rate, format='WAV')
        buffer.seek(0)

        return Response(content=buffer.read(), media_type="audio/wav")
    except Exception as e:
        print("TTS Generation Error:", e)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8880)
