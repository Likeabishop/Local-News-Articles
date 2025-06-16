from google.cloud import translate_v2 as translate
from django.conf import settings
import os

# Set Google Cloud credentials
os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = os.path.join(
    settings.BASE_DIR, "app", "halogen-obelisk-455012-j2-99799b65077c.json"
)

# Initialize the Google Translate client
translate_client = translate.Client()

def translate_text(text, target_language):
    """
    Translates text into the target language using Google Translate API.
    
    :param text: The text to translate.
    :param target_language: The target language code (e.g., 'en' for English, 'xh' for Xhosa).
    :return: Translated text.
    """
    try:
        result = translate_client.translate(text, target_language=target_language)
        return result['translatedText']
    except Exception as e:
        return f"Error: {str(e)}"
