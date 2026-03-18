from bs4 import BeautifulSoup

doctor_links = {
    "Harold Aghabiwe": "https://virginiacancerspecialists.com/physician/harold-agbahiwe-m-d/",
    "Stephanie Akbari": "https://virginiacancerspecialists.com/physician/stephanie-akbari-m-d-f-c-s/",
    "Ivan Aksentijevich": "https://virginiacancerspecialists.com/physician/ivan-aksentijevich-m-d/",
    "Neel Belani": "https://virginiacancerspecialists.com/physician/neel-belani-md/",
    "Christina Brzezniak": "https://virginiacancerspecialists.com/physician/christina-brzezniak-d-o/",
    "Daniel Chong": "https://virginiacancerspecialists.com/physician/daniel-chong-m-d/",
    "Robert Christie": "https://virginiacancerspecialists.com/physician/robert-christie-m-d-f-a-c-p/",
    "Igryl Cordero": "https://virginiacancerspecialists.com/physician/igryl-s-cordero-md/",
    "Ajay Dar": "https://virginiacancerspecialists.com/physician/ajay-dar-m-d/",
    "Samantha DiBenedetto": "https://virginiacancerspecialists.com/physician/samantha-dibenedetto-md/",
    "Kevin Diasti": "https://virginiacancerspecialists.com/physician/kevin-diasti-md/",
    "Anne Favret": "https://virginiacancerspecialists.com/physician/anne-favret-m-d/",
    "John Feigert": "https://virginiacancerspecialists.com/physician/john-feigert-m-d/",
    "Elizabeth Feldman": "https://virginiacancerspecialists.com/physician/elizabeth-feldman-m-d-f-a-c-s/",
    "Mitul Gandhi": "https://virginiacancerspecialists.com/physician/mitul-gandhi-m-d/",
    "Jessica Heintz": "https://virginiacancerspecialists.com/physician/jessica-heintz-md-faahpm/",
    "Matthew Hueman": "https://virginiacancerspecialists.com/physician/matthew-t-hueman-md-facs-fsso/",
    "Danijela Jelovac": "https://virginiacancerspecialists.com/physician/danijela-jelovac-md/",
    "Christopher Johnson": "https://virginiacancerspecialists.com/physician/christopher-r-johnson-md/",
    "Alina Huang": "https://virginiacancerspecialists.com/physician/alina-m-huang-m-d/",
    "Sandeep Khandhar": "https://virginiacancerspecialists.com/physician/sandeep-j-khandhar-m-d-f-c-s/",
    "Isabelle Le": "https://virginiacancerspecialists.com/physician/isabelle-le-md/",
    "Samuel Lee": "https://virginiacancerspecialists.com/physician/samuel-lee-md/",
    "Jey Maran": "https://virginiacancerspecialists.com/physician/jey-a-maran-m-d/",
    "Robert Marsh": "https://virginiacancerspecialists.com/physician/robert-l-marsh-m-d/",
    "Timothy McCarthy": "https://virginiacancerspecialists.com/physician/timothy-a-mccarthy-m-d/",
    "Geoffrey Moorer": "https://virginiacancerspecialists.com/physician/geoffrey-d-moorer-m-d/",
    "Jacob Ninan": "https://virginiacancerspecialists.com/physician/jacob-a-ninan-m-d/",
    "Dipti Patel-Donnelly": "https://virginiacancerspecialists.com/physician/dipti-patel-donnelly-m-d/",
    "Lindy Rosal": "https://virginiacancerspecialists.com/physician/lindy-michelle-rosal-md-facs/",
    "M. Adham Salkeni": "https://virginiacancerspecialists.com/physician/m-adham-salkeni-md/",
    "Keeran Sampat": "https://virginiacancerspecialists.com/physician/keeran-r-sampat-m-d/",
    "Amit Sarma": "https://virginiacancerspecialists.com/physician/amit-sarma-m-d/",
    "Gregory Sibley": "https://virginiacancerspecialists.com/physician/gregory-s-sibley-m-d/",
    "Muhammad Siddiqui": "https://virginiacancerspecialists.com/physician/muhammad-siddiqui-md/",
    "Anmol Singh": "https://virginiacancerspecialists.com/physician/anmol-singh-md/",
    "Alexander I Spira": "https://virginiacancerspecialists.com/physician/alex-spira-m-d-phd-f-a-c-p/",
    "Tejas Suresh": "https://virginiacancerspecialists.com/physician/tejas-suresh-md/",
    "Shruti Tiwari": "https://virginiacancerspecialists.com/physician/shruti-tiwari-md/",
    "Hernan Vargas": "https://virginiacancerspecialists.com/physician/hernan-vargas-m-d/",
    "David Weintritt": "https://virginiacancerspecialists.com/physician/david-weintritt-md-facs/",
    "Felasfa Wodajo": "https://virginiacancerspecialists.com/physician/felasfa-m-wodajo-m-d/",
    "Chao Yin": "https://virginiacancerspecialists.com/physician/chao-yin-md/"
}
import urllib.request
from bs4 import BeautifulSoup
doctor_info={}
for name, link in doctor_links.items():
    req = urllib.request.Request(link)
    req.add_header('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:106.0) Gecko/20100101 Firefox/106.0')
    req.add_header('Accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8')
    req.add_header('Accept-Language', 'en-US,en;q=0.5')

    r = urllib.request.urlopen(req).read().decode('utf-8')
    soup = BeautifulSoup(r, "html.parser")
    bio_div = soup.find("div", class_="bio-section")
    bio_paragraphs = bio_div.find_all("p")
    bio_text = "\n".join(p.get_text(strip=True) for p in bio_paragraphs)
    print(bio_text)
    credentials_div = soup.find("div", class_="credentials-section")
    credentials = {}
    for cred in credentials_div.select("div.credential"):
        title = cred.find("h4", class_="title").get_text(strip=True)
        value = cred.find("p").get_text(strip=True)
        credentials[title] = value
    print(credentials)
    awards_div = soup.find("div", id="awards-inner")
    awards = []
    if awards_div:
        for award in awards_div.select("div.award"):
            title = award.select_one("h2.aw-title").get_text(strip=True)
            date = award.select_one("p.aw-date").get_text(strip=True)

            awards.append(title)
    print(awards)
    doctor_info[name]={
        "bio": bio_text,
        "credentials": credentials,
        "awards": awards
    }
    print(name)
out = open('doctor_info.txt', 'w', encoding="utf-8")
out.write(str(doctor_info))