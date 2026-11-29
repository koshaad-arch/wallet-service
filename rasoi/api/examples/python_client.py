import requests

API = "http://localhost:3000/api/v1"
HEADERS = {}  # {"x-api-key": "your-key"}

r = requests.get(f"{API}/recipes", params={"q": "biryani", "diet": "vegan", "limit": 5}, headers=HEADERS)
r.raise_for_status()
for recipe in r.json()["data"]:
    print(recipe["id"], recipe["name"], recipe["total_minutes"], "min")
