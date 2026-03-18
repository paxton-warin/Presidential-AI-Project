from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import json

usnews_urls = {
    "Harold Aghabiwe": "https://health.usnews.com/doctors/harold-agbahiwe-805742",
    "Stephanie Akbari": "https://health.usnews.com/doctors/stephanie-akbari-275219",
    "Ivan Aksentijevich": "https://health.usnews.com/doctors/ivan-aksentijevich-288101",
    "Neel Belani": "https://health.usnews.com/doctors/neel-belani-1890302",
    "Christina Brzezniak": "https://health.usnews.com/doctors/christina-brzezniak-694311",
    "Daniel Chong": "https://health.usnews.com/doctors/daniel-chong-682439",
    "Robert Christie": -1,
    "Igryl Cordero": "https://health.usnews.com/doctors/igryl-cordero-1191563",
    "Ajay Dar": "https://health.usnews.com/doctors/ajay-dar-287111",
    "Samantha DiBenedetto": -1,
    "Kevin Diasti": "https://health.usnews.com/doctors/kevin-diasti-1419685",
    "Anne Favret": "https://health.usnews.com/doctors/anne-favret-287626",
    "John Feigert": "https://health.usnews.com/doctors/john-feigert-5992",
    "Elizabeth Feldman": "https://health.usnews.com/doctors/elizabeth-feldman-112725",
    "Mitul Gandhi": "https://health.usnews.com/doctors/mitul-gandhi-1012748",
    "Jessica Heintz": "http://health.usnews.com/doctors/jessica-heintz-170280",
    "Matthew Hueman": "https://health.usnews.com/doctors/matthew-hueman-376719",
    "Danijela Jelovac": -1,
    "Christopher Johnson": -1,
    "Alina Huang": "https://health.usnews.com/doctors/alina-huang-978165",
    "Sandeep Khandhar": "https://health.usnews.com/doctors/sandeep-khandhar-552926",
    "Isabelle Le": "https://health.usnews.com/doctors/isabelle-le-704329",
    "Samuel Lee": "https://health.usnews.com/doctors/samuel-lee-1176016",
    "Jey Maran": "https://health.usnews.com/doctors/jey-maran-294909",
    "Robert Marsh": "https://health.usnews.com/doctors/robert-marsh-289089",
    "Timothy McCarthy": "https://health.usnews.com/doctors/timothy-mccarthy-1518369",
    "Geoffrey Moorer": "https://health.usnews.com/doctors/geoffrey-moorer-659917",
    "Jacob Ninan": -1,
    "Dipti Patel-Donnelly": "https://health.usnews.com/doctors/dipti-patel-donnelly-288555",
    "Lindy Rosal": "https://health.usnews.com/doctors/lindy-rosal-1079836",
    "M. Adham Salkeni": "https://health.usnews.com/doctors/mohamad-salkeni-633120",
    "Keeran Sampat": "https://health.usnews.com/doctors/keeran-sampat-698756",
    "Amit Sarma": "https://health.usnews.com/doctors/amitabha-sarma-287097",
    "Gregory Sibley": "https://health.usnews.com/doctors/gregory-sibley-161673",
    "Muhammad Siddiqui": "https://health.usnews.com/doctors/muhammad-siddiqui-811141",
    "Anmol Singh": "https://health.usnews.com/doctors/anmol-singh-1182259",
    "Alexander I Spira": "https://health.usnews.com/doctors/alexander-spira-2326",
    "Tejas Suresh": "https://health.usnews.com/doctors/tejas-suresh-1071795",
    "Shruti Tiwari": "https://health.usnews.com/doctors/shruti-tiwari-819935",
    "Hernan Vargas": "https://health.usnews.com/doctors/hernan-vargas-25267",
    "David Weintritt": "https://health.usnews.com/doctors/david-weintritt-282528",
    "Felasfa Wodajo": "https://health.usnews.com/doctors/felasfa-wodajo-470664",
    "Chao Yin": "https://health.usnews.com/doctors/chao-yin-1142968"
}

result = {
    "Harold Aghabiwe": {"main_areas": []},
    "Stephanie Akbari": {"main_areas": []},
    "Ivan Aksentijevich": {"main_areas": []},
    "Neel Belani": {"main_areas": []},
    "Christina Brzezniak": {"main_areas": []},
    "Daniel Chong": {"main_areas": []},
    "Robert Christie": {"main_areas": []},
    "Igryl Cordero": {"main_areas": []},
    "Ajay Dar": {"main_areas": []},
    "Samantha DiBenedetto": {"main_areas": []},
    "Kevin Diasti": {"main_areas": []},
    "Anne Favret": {"main_areas": []},
    "John Feigert": {"main_areas": []},
    "Elizabeth Feldman": {"main_areas": []},
    "Mitul Gandhi": {"main_areas": []},
    "Jessica Heintz": {"main_areas": []},
    "Matthew Hueman": {"main_areas": []},
    "Danijela Jelovac": {"main_areas": []},
    "Christopher Johnson": {"main_areas": []},
    "Alina Huang": {"main_areas": []},
    "Sandeep Khandhar": {"main_areas": []},
    "Isabelle Le": {"main_areas": []},
    "Samuel Lee": {"main_areas": []},
    "Jey Maran": {"main_areas": []},
    "Robert Marsh": {"main_areas": []},
    "Timothy McCarthy": {"main_areas": []},
    "Geoffrey Moorer": {"main_areas": []},
    "Jacob Ninan": {"main_areas": []},
    "Dipti Patel-Donnelly": {"main_areas": []},
    "Lindy Rosal": {"main_areas": []},
    "M. Adham Salkeni": {"main_areas": []},
    "Keeran Sampat": {"main_areas": []},
    "Amit Sarma": {"main_areas": []},
    "Gregory Sibley": {"main_areas": []},
    "Muhammad Siddiqui": {"main_areas": []},
    "Anmol Singh": {"main_areas": []},
    "Alexander I Spira": {"main_areas": []},
    "Tejas Suresh": {"main_areas": []},
    "Shruti Tiwari": {"main_areas": []},
    "Hernan Vargas": {"main_areas": []},
    "David Weintritt": {"main_areas": []},
    "Felasfa Wodajo": {"main_areas": []},
    "Chao Yin": {"main_areas": []}
}
for k in result.keys():
    result[k]={ "accepts_medicaid": False, "plans": {}}

for name,url in usnews_urls.items():
    if url!=-1:
        with sync_playwright() as p:
            browser = p.firefox.launch(headless=True)

            context = browser.new_context(
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:122.0) "
                    "Gecko/20100101 Firefox/122.0"
                ),
                viewport={"width": 1280, "height": 800}
            )

            page = context.new_page()

            page.goto(url, wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(5000)

            html = page.content()

            # with open("usnews_profile_rendered.html", "w", encoding="utf-8") as f:
            #     f.write(html)
            #
            # browser.close()

        print("Saved rendered HTML successfully (Firefox)")

        soup = BeautifulSoup(html, "html.parser")


        # ---- find insurance section ----
        insurance_section = soup.find("section", id="insurance")
        if not insurance_section:
            raise ValueError("Insurance section not found")

        # ---- check Medicaid acceptance ----
        accepts_medicaid = False

        for p in insurance_section.find_all("p"):
            if "Accepts Medicaid" in p.get_text(strip=True):
                accepts_medicaid = True
                break
        result[name]["accepts_medicaid"] = accepts_medicaid

        # ---- extract insurance carriers and plans ----
        carrier_blocks = insurance_section.find_all(
            "div", class_="InsuranceForm__InsuranceCarrier-sc-1j36inz-7"
        )

        for carrier in carrier_blocks:
            # carrier name
            carrier_name_tag = carrier.find("a", class_="Anchor-byh49a-0")
            if not carrier_name_tag:
                continue
            carrier_name = carrier_name_tag.get_text(strip=True)

            # plan types
            plans = [
                li.get_text(strip=True)
                for li in carrier.find_all("li")
                if li.get_text(strip=True)
            ]

            result[name]["plans"][carrier_name] = plans


f=open('insurance.txt', 'w')
f.write(json.dumps(result))