import requests
import json
import os

ACCESS_KEY = "29f3219c2a4149cb960eb6cee004ea19"
APP_KEY = "agent"

# Candidates based on dp/agent/server/storage/bohrium_storage.py and common patterns
BASE_URLS = [
    "https://openapi.dp.tech",
    "https://api.bohrium.dp.tech",
    "https://bohrium.dp.tech",
    "https://openapi.bohrium.dp.tech"
]

ENDPOINTS = [
    "/openapi/v1/science/paper/search",
    "/science/paper/search",
    "/paper/search",
    "/api/v1/paper/search",
    "/science-navigator/search"
]

HEADERS = {
    "Bohr-Access-Key": ACCESS_KEY,
    "Authorization": f"Bearer {ACCESS_KEY}",
    "x-app-key": APP_KEY,
    "Content-Type": "application/json"
}

def probe_all():
    print("🕵️ Probing Bohrium API Endpoints...")
    found = False
    
    for base in BASE_URLS:
        for ep in ENDPOINTS:
            url = base + ep
            print(f"   Trying: {url} ...", end="")
            try:
                # Try POST (search usually POST)
                payload = {
                     "query": "machine learning",
                     "limit": 1,
                     "page": 1
                }
                resp = requests.post(url, headers=HEADERS, json=payload, timeout=3)
                print(f" POST: {resp.status_code}")
                
                if resp.status_code == 200:
                    print(f"   🎉 SUCCESS! Response: {resp.text[:200]}")
                    found = True
                    break
                elif resp.status_code == 400:
                     print(f"   (400 Bad Request - Maybe correct endpoint but wrong payload?): {resp.text[:100]}")
                elif resp.status_code == 401:
                     print(f"   (401 Unauthorized - Key format might be wrong)")
                elif resp.status_code == 403:
                     print(f"   (403 Forbidden)")

            except Exception as e:
                print(f" Error: {e}")
        if found: break

    if not found:
        print("❌ Could not find a working endpoint.")

if __name__ == "__main__":
    probe_all()
