
import requests
import json

url = "https://trends.google.com/trends/api/widgetdata/multiline"
params = {
    "req": '{"time":"2024-01-01 2024-12-31","geo":"CN-BJ","keyword":"电动车"}'
}
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7",
    "Referer": "https://trends.google.com/trends/explore?q=%E7%94%B5%E5%8A%A8%E8%BD%A6&geo=CN-BJ",
}
print(f"Testing URL: {url} with params: {params}")
try:
    response = requests.get(url, params=params, headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text[:500]}")
except Exception as e:
    print(f"Error: {e}")
