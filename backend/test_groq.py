 
from dotenv import load_dotenv
from groq import Groq
import os

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("Groq API key not found!")

client = Groq(api_key=api_key)

response = client.chat.completions.create(
    model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),

    messages=[
        {
            "role": "user",
            "content": "Explain wildfire risk in simple language."
        }
    ],

    temperature=0.2,
    max_tokens=200
)

print("\nGroq Response:")
print(response.choices[0].message.content)
