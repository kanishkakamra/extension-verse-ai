import os
import io
import base64
from flask import Flask, request, jsonify
from flask_cors import CORS
from google import genai
from PIL import Image
from dotenv import load_dotenv

# Load hidden environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)  # Allows your Chrome Extension to communicate with this server

# Initialize Gemini Client securely
api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key)

@app.route('/analyze-screen', methods=['POST'])
def analyze_screen():
    try:
        data = request.json
        user_question = data.get("question", "What is on my screen?")
        image_data_url = data.get("image")  # Base64 image string from Chrome
        
        if not image_data_url:
            return jsonify({"error": "No image context received"}), 400
            
        # Decode the base64 image string sent by the browser extension
        header, encoded = image_data_url.split(",", 1)
        image_bytes = base64.b64decode(encoded)
        img = Image.open(io.BytesIO(image_bytes))
        
        print(f"🧠 Processing extension request: '{user_question}'")
        
        # Consult Gemini with the screenshot context
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[
                f"You are a helpful browser assistant analyzing the user's active tab. Answer concisely: {user_question}",
                img
            ]
        )
        
        return jsonify({"response": response.text})
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Runs a local server on http://127.0.0.1:5001
    app.run(port=5001, debug=True)