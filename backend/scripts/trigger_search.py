import requests
import json
import time

url = "http://127.0.0.1:8001/api/v1/search"
payload = {
    "query": "Machine Learning",
    "filters": {
        "year_start": 2023,
        "year_end": 2024,
        "min_citations": 0
    }
}

try:
    print(f"Sending request to {url}...")
    response = requests.post(url, json=payload, timeout=5)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
