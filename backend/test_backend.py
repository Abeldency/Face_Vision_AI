import requests, json

BASE_URL = "http://127.0.0.1:8000"

def login(username: str, password: str):
    data = {
        "username": username,
        "password": password,
    }
    resp = requests.post(f"{BASE_URL}/auth/login", data=data)
    print("Login status:", resp.status_code)
    if resp.status_code != 200:
        print("Response:", resp.text)
        return None
    token = resp.json().get("access_token")
    print("Token received")
    return token

def get_people(token: str):
    headers = {"Authorization": f"Bearer {token}"}
    resp = requests.get(f"{BASE_URL}/people", headers=headers)
    print("People status:", resp.status_code)
    if resp.status_code == 200:
        print(json.dumps(resp.json(), indent=2))
    else:
        print("Response:", resp.text)

if __name__ == "__main__":
    token = login("admin", "admin123")
    if token:
        get_people(token)
