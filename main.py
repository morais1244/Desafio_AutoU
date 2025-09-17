from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from models import EmailRequest
from gemini_client import getAI
import json

app = FastAPI(title="Desafio AutoU", version="1.0.0", description="API para o desafio AutoU", contact={"name": "Desafio AutoU", "email": "desafio@auto.com.br"})


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permite todas as origens (para o desafio, está ok)
    allow_credentials=True,
    allow_methods=["*"],  # Permite todos os métodos (GET, POST, etc.)
    allow_headers=["*"],  # Permite todos os cabeçalhos
)

# Mount static files to serve CSS, JS, and other frontend assets
app.mount("/static", StaticFiles(directory="frontend"), name="static")

# Serve specific files directly from frontend directory
@app.get("/styles.css")
async def serve_css():
    return FileResponse("frontend/styles.css", media_type="text/css")

@app.get("/script.js")
async def serve_js():
    return FileResponse("frontend/script.js", media_type="application/javascript")

# Serve main page
@app.get("/")
async def read_index():
    return FileResponse("frontend/index.html", media_type="text/html")

@app.post("/process-email")
async def process_email(request: EmailRequest):
    try:
        ai_response = getAI(request.text)

        # Check if response is already a dict (error case) or string (normal case)
        if isinstance(ai_response, dict):
            return ai_response
        elif isinstance(ai_response, str):
            if ai_response is None:
                raise ValueError("Gemini response content is None")
            result_json = json.loads(ai_response)
            return result_json
        else:
            raise ValueError(f"Unexpected response type: {type(ai_response)}")

    except Exception as e:
        return {"categoria": "Erro", "sugestao_resposta": f"Desculpe, ocorreu um erro ao processar o email: {str(e)}"}
