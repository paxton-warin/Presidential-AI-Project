import requests
import time

 # widget ID for Dr. Agbahiwe
HEADERS = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "application/json"
}

def get_all_embedsocial_reviews(doctorid):
    all_reviews = []
    page = 1

    while True:
        url = f"https://embedsocial.com/api/widget_items/{doctorid}/?page={page}"
        r = requests.get(url, headers=HEADERS, timeout=30)
        r.raise_for_status()
        data = r.json()

        media = data.get("media", [])
        if not media:
            break  # no more reviews

        for item in media:
            all_reviews.append({
                "author": item.get("authorName"),
                "rating": item.get("rating"),
                "comment": item.get("caption"),
                "source": item.get("sourceType"),
                "date": item.get("mediaCreatedOn"),
                "link": item.get("mediaLink")
            })

        # stop if we've reached the last page
        total_reviews = data.get("totalNumMedias", 0)
        if len(all_reviews) >= total_reviews:
            break

        page += 1
        time.sleep(0.1)  # polite scraping

    return all_reviews

biglist={}
doctorids={
    "Harold Agbahiwe": 11025,
    "Stephanie Akbari": 11043,
    "Ivan Aksentijevich": 11027,
    "Neel Belani": 108227,
    "Christina Brzezniak": 11017,
    "Daniel Chong": 11018,
    "Robert Christie": 11038,
    "Igryl Cordero": 68893,
    "Ajay Dar": 11009,
    "Samantha DiBenedetto": 68701,
    "Kevin Diasti": 108225,
    "Anne Favret": 11015,
    "John Feigert": 11031,
    "Elizabeth Feldman": 11020,
    "Mitul Gandhi": 11034,
    "Jessica Heintz": 11029,
    "Matthew Hueman": 68894,
    "Danijela Jelovac": 108226,
    "Christopher Johnson": -1,
    "Alina Huang": 11011,
    "Sandeep Khandhar": 11041,
    "Isabelle Le": 28061,
    "Samuel Lee": 28062,
    "Jey Maran": 11030,
    "Robert Marsh": 11039,
    "Timothy McCarthy": 11045,
    "Geoffrey Moorer": 11022,
    "Jacob Ninan": 11028,
    "Dipti Patel-Donnelly": 11019,
    "Lindy Rosal": -1,
    "M. Adham Salkeni": 11035,
    "Keeran Sampat": 11032,
    "Amit Sarma": 11013,
    "Gregory Sibley": 11024,
    "Muhammad Siddiqui": 11036,
    "Anmol Singh": 68896,
    "Alexander I Spira": 11010,
    "Tejas Suresh": 11044,
    "Shruti Tiwari": 11042,
    "Hernan Vargas": 11026,
    "David Weintritt": 28060,
    "Felasfa Wodajo": 11021,
    "Chao Yin": 11016
}
for name, id in doctorids.items():
    if id!=-1:
        reviews = get_all_embedsocial_reviews(id)
        print(f"Collected {len(reviews)} reviews\n")
        biglist[name]=reviews
    else:
        biglist[name]=None
out=open('vcs_reviews.txt', 'w', encoding="utf-8")
out.write(str(biglist))

doctors={
    "Harold Agbahiwe": "https://www.healthgrades.com/physician/dr-harold-agbahiwe-xwrvb",
    "Stephanie Akbari": "https://www.healthgrades.com/physician/dr-stephanie-akbari-2frkh",
    "Ivan Aksentijevich": "https://www.healthgrades.com/physician/dr-ivan-aksentijevich-2t4ld",
    "Neel Belani": "https://www.healthgrades.com/physician/dr-neel-belani-xyntj6l",
    "Christina Brzezniak": "https://www.healthgrades.com/physician/dr-christina-brzezniak-x8344",
    "Daniel Chong": "https://www.healthgrades.com/physician/dr-daniel-chong-3gw5m",
    "Robert Christie": "https://www.healthgrades.com/physician/dr-robert-christie-yjqc7",
    "Igryl Cordero": "https://www.healthgrades.com/physician/dr-igryl-cordero-xyn754j",
    "Ajay Dar": "https://www.healthgrades.com/physician/dr-ajay-dar-xkldv",
    "Samantha DiBenedetto": "https://www.healthgrades.com/physician/dr-samantha-dibenedetto-xympr55",
    "Kevin Diasti": "https://www.healthgrades.com/physician/dr-kevin-diasti-xynpsd6",
    "Anne Favret": "https://www.healthgrades.com/physician/dr-anne-favret-2q2xf",
    "John Feigert": "https://www.healthgrades.com/physician/dr-john-feigert-yfm6w",
    "Elizabeth Feldman": "https://www.healthgrades.com/physician/dr-elizabeth-feldman-2thjr",
    "Mitul Gandhi": "https://www.healthgrades.com/physician/dr-mitul-gandhi-gd8pw",
    "Jessica Heintz": "https://www.healthgrades.com/physician/dr-jessica-heintz-39tkj",
    "Matthew Hueman": "https://www.healthgrades.com/physician/dr-matthew-hueman-3dknc",
    "Danijela Jelovac": "https://www.healthgrades.com/physician/dr-danijela-jelovac-ggc3l",
    "Christopher Johnson": "https://www.healthgrades.com/physician/dr-christopher-johnson-xymqmvg",
    "Alina Huang": "https://www.healthgrades.com/physician/dr-alina-huang-y927j",
    "Sandeep Khandhar": "https://www.healthgrades.com/physician/dr-sandeep-khandhar-yktdy",
    "Isabelle Le": "https://www.healthgrades.com/physician/dr-isabelle-le-gbf5g",
    "Samuel Lee": "https://www.healthgrades.com/physician/dr-samuel-lee-y9q97tz",
    "Jey Maran": "https://www.healthgrades.com/physician/dr-jey-maran-359t5",
    "Robert Marsh": "https://www.healthgrades.com/physician/dr-robert-marsh-yjpqn",
    "Timothy McCarthy": "https://www.healthgrades.com/physician/dr-timothy-mccarthy-wcpqb",
    "Geoffrey Moorer": "https://www.healthgrades.com/physician/dr-geoffrey-moorer-x38t6",
    "Jacob Ninan": "https://www.healthgrades.com/physician/dr-jacob-ninan-2c73q",
    "Dipti Patel-Donnelly": "https://www.healthgrades.com/physician/dr-dipti-patel-donnelly-2ptwr",
    "Lindy Rosal": "https://www.healthgrades.com/physician/dr-lindy-rosal-clpiz",
    "M. Adham Salkeni": "https://www.healthgrades.com/physician/dr-mohamad-salkeni-xl9ph",
    "Keeran Sampat": "https://www.healthgrades.com/physician/dr-keeran-sampat-xb3rf",
    "Amit Sarma": "https://www.healthgrades.com/physician/dr-amitabha-sarma-xp286",
    "Gregory Sibley": "https://www.healthgrades.com/physician/dr-gregory-sibley-225b3",
    "Muhammad Siddiqui": "https://www.healthgrades.com/physician/dr-muhammad-siddiqui-gdcc8",
    "Anmol Singh": "https://www.healthgrades.com/physician/dr-anmol-singh-xyn7xvr",
    "Alexander I Spira": "https://www.healthgrades.com/physician/dr-alexander-spira-xryrr",
    "Tejas Suresh": "https://www.healthgrades.com/physician/dr-tejas-suresh-e33oz",
    "Shruti Tiwari": "https://www.healthgrades.com/physician/dr-shruti-tiwari-gh7mh",
    "Hernan Vargas": "https://www.healthgrades.com/physician/dr-hernan-vargas-y9dtp",
    "David Weintritt": "https://www.healthgrades.com/physician/dr-david-weintritt-y2nht",
    "Felasfa Wodajo": "https://www.healthgrades.com/physician/dr-felasfa-wodajo-ydr44",
    "Chao Yin": "https://www.healthgrades.com/physician/dr-chao-yin-xymsvgb"
}

