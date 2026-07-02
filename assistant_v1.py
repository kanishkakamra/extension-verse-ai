import os
import time
from google import genai
from PIL import Image
import mss
import speech_recognition as r_local
from dotenv import load_dotenv  # 🔒 1. Tell Python to bring the dotenv tool

# 🔒 2. Look for the hidden .env file right now and load its data into memory
load_dotenv()

def listen_to_user():
    recognizer = r_local.Recognizer()
    with r_local.Microphone() as source:
        print("\n🎙️ Listening... (Say 'exit' or 'stop' to quit)")
        recognizer.adjust_for_ambient_noise(source, duration=0.5)
        recognizer.pause_threshold = 2.0  # Gives you 2 seconds of breathing room
        audio = recognizer.listen(source, phrase_time_limit=15)
        
    try:
        print("🗣️ Processing your voice...")
        text_query = recognizer.recognize_google(audio)
        print(f"👉 You said: \"{text_query}\"")
        return text_query
    except r_local.UnknownValueError:
        print("❌ Sorry, I didn't catch that audio clearly.")
        return None
    except r_local.RequestError:
        print("❌ Voice service is down.")
        return None

def run_assistant():
    # 🔒 3. Safely pull your REAL key out of system memory, NOT hardcoded here
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        print("❌ Error: GEMINI_API_KEY not found in your environment or .env file.")
        return
        
    client = genai.Client(api_key=api_key)
    
    # Kept inside a loop so it stays active like Siri until you say 'exit'
    while True:
        user_question = listen_to_user()
        if not user_question:
            continue  # Keep listening if it didn't catch anything
            
        lower_question = user_question.lower()
        
        # Break out of the loop if you want to close the assistant
        if "exit" in lower_question or "stop" in lower_question:
            print("👋 Goodbye!")
            break
            
        screen_trigger_phrases = ["look at the screen", "look at my screen", "what is this", "on my screen", "see this"]
        needs_vision = any(phrase in lower_question for phrase in screen_trigger_phrases)
        
        contents_payload = []
        screenshot_path = None
        
        if needs_vision:
            print("📸 Screen intent detected! Snapping context via mss...")
            screenshot_path = "current_screen.png"
            with mss.mss() as sct:
                sct.shot(output=screenshot_path)
                
            img = Image.open(screenshot_path)
            contents_payload = [
                f"You are a real-time voice assistant. The user explicitly asked you to look at their screen. Answer their question concisely based on the image context: {user_question}",
                img
            ]
        else:
            print("💬 Pure voice intent detected! Skipping screenshot...")
            contents_payload = [
                f"You are a real-time conversational voice assistant. Give a highly concise, conversational answer to this user question: {user_question}"
            ]
        
        print("🧠 Consulting Gemini...")
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=contents_payload
            )
            print("\n🤖 Assistant Response:")
            print("=" * 40)
            print(response.text)
            print("=" * 40)
        except Exception as e:
            print(f"❌ Gemini Error: {e}")
        
        # Clean up screenshot immediately before next loop iteration
        if screenshot_path and os.path.exists(screenshot_path):
            os.remove(screenshot_path)

if __name__ == "__main__":
    run_assistant()