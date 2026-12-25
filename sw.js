self.options = {
    "domain": "3nbf4.com",
    "zoneId": 11816557
}
self.lary = ""
importScripts('https://3nbf4.com/act/files/service-worker.min.js?r=sw')
```[cite: 17]

---

### 4. `vercel.json`
```json
{
  "cleanUrls": false,
  "trailingSlash": false,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" }
      ]
    }
  ]
}
```[cite: 18]

---

### 5. `games.json`
```json
[
  { 
    "id": "game1", 
    "title": "Run Witch Run", 
    "category": "Arcade", 
    "thumb": "games/game1/thumb.png" 
  },
  { 
    "id": "game2", 
    "title": "Hurdles", 
    "category": "Sports", 
    "thumb": "games/game2/thumb.png" 
  },
  { 
    "id": "game3", 
    "title": "Real Cars Epic Stunts", 
    "category": "Action", 
    "thumb": "games/game3/thumb.png" 
  },
  { 
    "id": "game4", 
    "title": "Neon Drone Rush", 
    "category": "Action", 
    "thumb": "games/game4/thumb.png" 
  },
  { 
    "id": "game5", 
    "title": "Tentrix Block", 
    "category": "Puzzle", 
    "thumb": "games/game5/thumb.png" 
  },
  { 
    "id": "game6", 
    "title": "Extreme Motorcycle Simulator", 
    "category": "Action", 
    "thumb": "games/game6/thumb.png" 
  }
]
```[cite: 12]

---

### 6. `.gitignore`
```text
.vercel
```[cite: 10]

---

### خطوات رفع التعديلات مباشرة:
1. احفظ الملفات في المجلد الرئيسي للغيتها.
2. شغّل الأمر التالي في PowerShell:
   ```bash
   npx vercel --prod