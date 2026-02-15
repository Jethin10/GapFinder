
import requests
import json
import os

ACCESS_KEY = "29f3219c2a4149cb960eb6cee004ea19"
APP_KEY = "agent"

BASE_URL = "https://openapi.dp.tech"

ENDPOINTS = [
    "/openapi/v1/user",
    "/openapi/v1/storage/token", # From storage code, should work if key is valid
    "/science/paper/search",
    "/paper/search",
    "/api/v1/paper/search",
    "/science_navigator/search"
]

HEADERS = {
    "x-app-key": APP_KEY,
    "Bohr-Access-Key": ACCESS_KEY, # Try header style 1
    "Authorization": f"Bearer {ACCESS_KEY}", # Try header style 2
    "Content-Type": "application/json"
}

# Also try query param style from storage code
PARAMS = {
    "accessKey": ACCESS_KEY
}

def probe():
    print(f"🕵️ Probing {BASE_URL}...")
    
    for ep in ENDPOINTS:
        url = BASE_URL + ep
        print(f"   Trying: {url} ...", end="")
        try:
            # Try GET with headers
            resp = requests.get(url, headers=HEADERS, timeout=5)
            print(f" GET Status: {resp.status_code}")
            if resp.status_code == 200:
                 print(f"   -> Response: {resp.text[:200]}")
                 
            # Try GET with query params (like storage code did)
            resp_q = requests.get(url, headers={"x-app-key": APP_KEY}, params=PARAMS, timeout=5)
            if resp_q.status_code == 200:
                 print(f"   -> QueryParam Response: {resp_q.text[:200]}")

            # Try POST if 404/405
            if resp.status_code in [404, 405]:
                 resp_post = requests.post(url, headers=HEADERS, json={"query": "machine learning"}, timeout=5)
                 print(f"      POST Status: {resp_post.status_code}")

        except Exception as e:
            print(f" Error: {e}")

if __name__ == "__main__":
    probe()
