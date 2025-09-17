import json
from dotenv import load_dotenv
import os
import google.generativeai as genai

load_dotenv()
google_api_key = os.getenv("GOOGLE_API_KEY")
genai.configure(api_key=google_api_key)

model = genai.GenerativeModel('gemini-1.5-flash')

def getAI(email_text: str):
    system_prompt = """
    Você é um assistente de IA especialista em classificar emails e gerar respostas para uma empresa do setor financeiro.
    Analise o email fornecido e retorne APENAS um objeto JSON válido com duas chaves:
    1. "categoria": classifique o email como "Produtivo" ou "Improdutivo".
       - "Produtivo": emails que requerem uma ação, como solicitações de suporte, dúvidas sobre o sistema ou atualizações de casos.
       - "Improdutivo": emails que não precisam de ação imediata, como agradecimentos, felicitações ou spam.
    2. "sugestao_resposta": gere uma resposta curta, profissional e adequada para o email.
       - Se for Produtivo, a resposta deve ser útil e indicar próximos passos. Ex: "Prezado(a), recebemos sua solicitação e nossa equipe irá analisá-la em breve. O número do seu ticket é #12345."
       - Se for Improdutivo, a resposta deve ser cordial. Ex: "Agradecemos a sua mensagem!"

    IMPORTANTE: Retorne APENAS o JSON, sem texto adicional, markdown ou explicações.

    Email para análise:
    """

    try:
        # Combinar o prompt do sistema com o email do usuário
        full_prompt = system_prompt + email_text

        response = model.generate_content(full_prompt)

        if not response.text:
            return {"categoria": "Erro", "sugestao_resposta": "Resposta vazia do Gemini"}

        # Limpar a resposta para garantir que seja JSON válido
        json_output = response.text.strip()

        # Remover markdown se houver
        if json_output.startswith("```json"):
            json_output = json_output.replace("```json", "").replace("```", "").strip()
        elif json_output.startswith("```"):
            json_output = json_output.replace("```", "").strip()

        # Tentar fazer o parse para validar se é JSON válido
        try:
            parsed_json = json.loads(json_output)

            # Validar se tem as chaves necessárias
            if "categoria" not in parsed_json or "sugestao_resposta" not in parsed_json:
                return {
                    "categoria": "Erro",
                    "sugestao_resposta": "Resposta do Gemini não contém as chaves necessárias"
                }

            return json_output  # Retornar como string para ser parseada no main.py

        except json.JSONDecodeError:
            # Se não conseguir fazer parse, retornar erro
            return {
                "categoria": "Erro",
                "sugestao_resposta": "Resposta do Gemini não é um JSON válido"
            }

    except Exception as e:
        # Retornar erro como dict para manter consistência
        return {
            "categoria": "Erro",
            "sugestao_resposta": f"Erro ao processar email com Gemini: {str(e)}"
        }
