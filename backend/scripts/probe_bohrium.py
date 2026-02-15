
import requests
import json
import os

ACCESS_KEY = "29f3219c2a4149cb960eb6cee004ea19"

ENDPOINTS = [
    "https://openapi.bohrium.dp.tech/openapi/v1/user",
    "https://api.bohrium.dp.tech/v1/user",
    "https://api.bohrium.dp.tech/science-navigator/search",
    "https://openapi.bohrium.dp.tech/science/paper/search",
    "https://cn-openapi.bohrium.dp.tech/openapi/v1/user",
]

HEADERS = {
    "Authorization": f"Bearer {ACCESS_KEY}",
    "Bohr-Access-Key": ACCESS_KEY,
    "Content-Type": "application/json"
}

def probe():
    print("🕵️ Probing Bohrium Endpoints...")
    
    for url in ENDPOINTS:
        print(f"   Trying: {url} ...", end="")
        try:
            # Try GET
            resp = requests.get(url, headers=HEADERS, timeout=3)
            print(f" GET Status: {resp.status_code}")
            if resp.status_code in [200, 401, 403]:
                 print(f"   -> Response: {resp.text[:100]}")
                 
            # If 404, maybe it's POST?
            if resp.status_code == 404 or resp.status_code == 405:
                 resp_post = requests.post(url, headers=HEADERS, json={"query": "machine learning"}, timeout=3)
                 print(f"      POST Status: {resp_post.status_code}")

        except Exception as e:
            print(f" Error: {e}")

if __name__ == "__main__":
    probe()
