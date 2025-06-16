import axios from 'axios';

const BASE_URL = "http://127.0.0.1:8000/api";

// Function to translate text
const translateText = async (text, targetLanguage) => {
  try {
    const tokenString = localStorage.getItem('authTokens');

    if (tokenString) {
        const tokens = JSON.parse(tokenString);
        if (tokens.access) {
            const response = await axios.post(`${BASE_URL}/translate/`, {
                text: text,
                target_language: targetLanguage, // e.g., "en" for English, "xh" for Xhosa
              }
              , {
                headers: { Authorization: `Bearer ${tokens.access}` }
              });
              return response.data.translated_text;
        }
    }
  } catch (error) {
    console.error("Translation error:", error);
    return text; // Return original text in case of error
  }
};

export default translateText;
