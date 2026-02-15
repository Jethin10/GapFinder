
import asyncio
import os
from dotenv import load_dotenv
import google.generativeai as genai

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
print(f"Checking API Key: {API_KEY[:5]}..." if API_KEY else "API Key NOT FOUND")

async def test_gemini():
    if not API_KEY or "TODO" in API_KEY:
        print("❌ Skipping Gemini test: API Key not set.")
        return

    try:
        genai.configure(api_key=API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        print("Sending request to Gemini...")
        response = await model.generate_content_async("Hello, are you working?")
        print(f"✅ Gemini Response: {response.text}")
    except Exception as e:
        print(f"❌ Gemini Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_gemini())
