scores1= {
  "Ajay Dar": 0.606,
  "Alexander I Spira": 0.889,
  "Alina Huang": 0.735,
  "Amit Sarma": 0.777,
  "Anmol Singh": 0.619,
  "Anne Favret": 0.777,
  "Chao Yin": 0.720,
  "Christina Brzezniak": 0.657,
  "Christopher Johnson": 0.696,
  "Daniel Chong": 0.669,
  "Danijela Jelovac": 0.725,
  "David Weintritt": 0.712,
  "Dipti Patel-Donnelly": 0.823,
  "Elizabeth Feldman": 0.737,
  "Felasfa Wodajo": 0.671,
  "Geoffrey Moorer": 0.749,
  "Harold Agbahiwe": 0.830,
  "Hernan Vargas": 0.799,
  "Igryl Cordero": 0.716,
  "Ivan Aksentijevich": 0.861,
  "Jacob Ninan": 0.705,
  "Jessica Heintz": 0.790,
  "John Feigert": 0.798,
  "Keeran Sampat": 0.779,
  "Kevin Diasti": 0.719,
  "Lindy Rosal": 0.754,
  "Mark Esposito": 0.600,
  "Maryam Lustberg": 0.600,
  "Matthew Karsenty": 0.600,
  "Michael Allen": 0.600,
  "Mitul Gandhi": 0.749,
  "Muhammad Siddiqui": 0.744,
  "Neel Belani": 0.656,
  "Robert Christie": 0.735,
  "Robert Marsh": 0.797,
  "Samantha DiBenedetto": 0.698,
  "Samuel Lee": 0.747,
  "Sandeep Khandhar": 0.805,
  "Shruti Tiwari": 0.669,
  "Stephanie Akbari": 0.865,
  "Tejas Suresh": 0.760,
  "Timothy McCarthy": 0.757
}


scores2={
  "Ajay Dar": 0.587,
  "Alexander I Spira": 0.905,
  "Alina Huang": 0.777,
  "Amit Sarma": 0.743,
  "Anmol Singh": 0.576,
  "Anne Favret": 0.754,
  "Chao Yin": 0.636,
  "Christina Brzezniak": 0.546,
  "Christopher Johnson": 0.452,
  "Daniel Chong": 0.605,
  "Danijela Jelovac": 0.676,
  "David Weintritt": 0.747,
  "Dipti Patel-Donnelly": 0.789,
  "Elizabeth Feldman": 0.787,
  "Felasfa Wodajo": 0.766,
  "Geoffrey Moorer": 0.612,
  "Harold Agbahiwe": 0.815,
  "Hernan Vargas": 0.682,
  "Igryl Cordero": 0.662,
  "Ivan Aksentijevich": 0.919,
  "Jacob Ninan": 0.632,
  "Jessica Heintz": 0.742,
  "John Feigert": 0.838,
  "Keeran Sampat": 0.654,
  "Kevin Diasti": 0.666,
  "Lindy Rosal": 0.462,
  "Mark Esposito": 0.6,
  "Maryam Lustberg": 0.6,
  "Matthew Karsenty": 0.6,
  "Michael Allen": 0.6,
  "Mitul Gandhi": 0.828,
  "Muhammad Siddiqui": 0.651,
  "Neel Belani": 0.614,
  "Robert Christie": 0.774,
  "Robert Marsh": 0.729,
  "Samantha DiBenedetto": 0.660,
  "Samuel Lee": 0.608,
  "Sandeep Khandhar": 0.847,
  "Shruti Tiwari": 0.607,
  "Stephanie Akbari": 0.844,
  "Tejas Suresh": 0.617,
  "Timothy McCarthy": 0.871
}



doctors=list(scores1.keys())
print(len(scores2))
l = [scores2[doctor]-scores1[doctor] for doctor in doctors]
print(l)
print(max(l), min(l))

final = {}
for doctor in doctors:
  final[doctor]=(scores1[doctor]+scores2[doctor])/2
print(final)