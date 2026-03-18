import json
import time

import requests

AUTH_TOKEN = "Bearer eyJraWQiOiJmSTN6eUJ0aFNlUnpVOGtwdkFwUUtFQ3pLYW0weWNLSkdxcEZybHpMTUlZPSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiIxYzk5dHBqaW5lMjRtbGtocmVyb2I5Yzg1cyIsInRva2VuX3VzZSI6ImFjY2VzcyIsInNjb3BlIjoiaGd3ZWItc3VydmV5LW1vZGVsLXNlcnZpY2UtaHlkcmF0ZS1yZXNvdXJjZS1zZXJ2ZXJcL3JlYWQgaGd3ZWItcHJvdmlkZXItc2VhcmNoLWFwcC1oeWRyYXRlLXJlc291cmNlLXNlcnZlclwvcmVhZCBoZ3dlYi1mYWNpbGl0eS1zdmMtaHlkcmF0ZS1yZXNvdXJjZS1zZXJ2ZXJcL3JlYWQgaGd3ZWItY3Jvd2Rzb3VyY2Utc3ZjLWh5ZHJhdGUtcmVzb3VyY2Utc2VydmVyXC9yZWFkIGhnd2ViLXByb3ZpZGVyLXN2Yy1oeWRyYXRlLXJlc291cmNlLXNlcnZlclwvcmVhZCBvYXMtem9jZG9jXC9yZWFkIiwiYXV0aF90aW1lIjoxNzY2NTk1NTQ3LCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0xLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMV9aQjdoT1pNU2wiLCJleHAiOjE3NjY2MDI3NDcsImlhdCI6MTc2NjU5NTU0NywidmVyc2lvbiI6MiwianRpIjoiOGE2YTQwNWQtYTJiYi00NGIzLThlNWItOWI2ZDc1NzlmYjlmIiwiY2xpZW50X2lkIjoiMWM5OXRwamluZTI0bWxraHJlcm9iOWM4NXMifQ.lXNq5bxDuuWW2swE6mAP-GCiPz7Lip8eKpe3-tCsM3q8yUnGxDhBVLiozaBxCivfmSAs11lVIO2nEiUmsXrn3X6UksrnpjCykafDoQkMehOdZqNAbdapD9o7n4saqmntGExZh1r3ldB5kJsWWqH50Wh_PYDU4UQtlnvFnGqvBYbsIHdIoRC83zhuNF0uUlnkI1ZmSG__yFEAW5jx3KebpojZe6tOEk6dRC95W4Xq2__f6Z_5sdE52Qks4eYXWYaD17BhzLQCZscpqiVqNcgc89CTkNuu0Qdctc1yk_3foENSJQE80y3i78QiRCw4whatFD5xVFC4JxajZV0_jCmtJw"

GRAPHQL_URL = "https://sgvygmot05.execute-api.us-east-1.amazonaws.com/graphql"

headers = {
    "Authorization": AUTH_TOKEN,
    "Content-Type": "application/json",
    "Accept": "application/json",
    "Origin": "https://www.healthgrades.com",
    "Referer": "https://www.healthgrades.com/",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
}
biglist={}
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
biglist={}
for name, url in doctors.items():
    reviews_list = []
    i=url.rfind("-")
    done=False
    ind=1
    while not done:
        GRAPHQL_PAYLOAD = {
            # PASTE THE FULL JSON PAYLOAD FROM DEVTOOLS HERE
            "operationName": "GetProviderComments",
            "query": "\n  query GetProviderComments {\n      providerSurvey(\n        providerId: \"" + url[i+1:].upper() + "\"\n        pageNumber: "+str(ind)+"\n        sortOption: 1\n        numberPerPage: 5\n        includeProviderResponse: true\n        includeAnswers: true\n        debug: \"url=https://www.healthgrades.com/physician/dr-harold-agbahiwe-xwrvb\"\n      ) {\n        model {\n          cards {\n            title\n          }\n          comments {\n            suppressed\n            totalCommentCount\n            results {\n              allowFlagging\n              answers {\n                feltRespected\n                officeEnvironmentRating\n                officeSchedulingRating\n                providerAnswersRating\n                providerExplanationRating\n                providerStaffRating\n                providerTimeAllocationRating\n                providerTrustRating\n                waitTime\n              }\n              commentId\n              commentText\n              displayName\n              isTelehealth\n              languageCode\n              translatedCommentText\n              translatedReviewTitle\n              language\n              helpfulCount\n              location\n              notHelpfulCount\n              overallScore\n              providerResponse {\n                allowFlagging\n                commentStatusID\n                commentText\n                flagCount\n                isFromProvider\n                providerSurveyCommentID\n              }\n              reviewTitle\n              submittedDate\n              communityMemberDetails\n\n            }\n          }\n        }\n      }\n    }\n  "

        }

        r = requests.post(
            GRAPHQL_URL,
            headers=headers,
            json=GRAPHQL_PAYLOAD,
            timeout=30
        )

        # print("Status:", r.status_code)
        # print(r.text)

        # Parse JSON
        data = json.loads(r.text)

        # Navigate to the revi  ews list
        results = data['data']['providerSurvey']['model']['comments']['results']
        if results==None:
            done=True
        else:
        # Create a Python list of simplified reviews
            for r in results:
                reviews_list.append({
                    "comment": r.get("commentText"),
                    "overall_score": r.get("overallScore"),
                    "answers": r.get("answers")  # optional: keep detailed ratings
                })

        # Example output
        # print(reviews_list)
        print(len(reviews_list))
        time.sleep(0.1)
        ind+=1
    biglist[name]=reviews_list
out = open("healthgrades_reviews.txt", 'w')
out.write(str(biglist))