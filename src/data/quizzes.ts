import { QuizQuestion } from "./types";

export const QUIZZES: QuizQuestion[] = [
  {
    id: "q01_1",
    chapter: "บทที่ 01",
    topic: "Viral Structure & Resistance",
    question: "เหตุใดไวรัสที่มีเปลือกหุ้ม (Enveloped virus) จึงถูกทำลายด้วยสบู่ แอลกอฮอล์ หรืออีเทอร์ได้ง่ายกว่า Naked virus?",
    options: [
      "เพราะ Enveloped virus มีขนาดเล็กกว่า 20 nm",
      "เพราะ Envelope ประกอบด้วยชั้นไขมัน (Lipid bilayer) ที่ละลายได้ในสารละลายไขมัน",
      "เพราะ Naked virus มีเอนไซม์ทำลายแอลกอฮอล์",
      "เพราะ Enveloped virus ไม่มี Capsid ห่อหุ้มสารพันธุกรรม",
    ],
    correctIndex: 1,
    explanation:
      "Envelope มีชั้นไขมัน 2 ชั้น (Lipid bilayer) จึงถูกทำลายได้ง่ายด้วยสารละลายไขมันและผงซักฟอก ส่วน Naked virus มีเพียงโปรตีน Capsid จึงทนทานกว่า",
  },
  {
    id: "q01_2",
    chapter: "บทที่ 01",
    topic: "Characteristics of Viruses",
    question: "ข้อใดคือเหตุผลที่ยาปฏิชีวนะ (Antibiotics) ไม่สามารถใช้รักษาการติดเชื้อไวรัสได้โดยตรง?",
    options: [
      "ไวรัสมีผนังเซลล์เป็นโปรตีนหนา",
      "ไวรัสไม่มี Ribosome, Mitochondria และ Metabolism ของตัวเอง",
      "ไวรัสมีทั้ง DNA และ RNA พร้อมกันในอนุภาคเดียว",
      "ไวรัสทนความร้อนได้ถึง 180°C",
    ],
    correctIndex: 1,
    explanation:
      "ไวรัสเป็น Obligatory intracellular parasite ที่ไม่มี ribosome หรือเมแทบอลิซึมของตัวเอง จึงไม่ไวต่อยาปฏิชีวนะ (แต่ไวต่อ Interferon)",
  },
  {
    id: "q02_1",
    chapter: "บทที่ 02",
    topic: "Host Immunity",
    question: "กลไกใดของแอนติบอดี (Antibody) ที่มีความสำคัญที่สุดในการต่อต้านการติดเชื้อไวรัส?",
    options: [
      "Complement mediated lysis",
      "Neutralization",
      "Passive agglutination",
      "Type I hypersensitivity",
    ],
    correctIndex: 1,
    explanation:
      "Neutralization คือการที่ Antibody จับกับโปรตีนผิวไวรัส เพื่อป้องกันไม่ให้ไวรัสเกาะติดกับ Receptor หรือเข้าสู่เซลล์โฮสต์ได้",
  },
  {
    id: "q02_2",
    chapter: "บทที่ 02",
    topic: "Pathogenesis",
    question: "ไวรัสกลุ่ม (+ss)RNA มักหลีกเลี่ยงระบบภูมิคุ้มกันของโฮสต์ได้ด้วยกลไกใดเป็นสำคัญ?",
    options: [
      "Viral RNA polymerase ไม่มี Proofreading mechanism ทำให้เกิด Antigenic variation สูง",
      "แทรกตัวเข้ากับโครโมโซมแบบ Latent infection เสมอ",
      "สร้าง IgE กระตุ้น Mast cell",
      "ทำลาย Lysozyme ในน้ำตา",
    ],
    correctIndex: 0,
    explanation:
      "(+ss)RNA virus อาศัย RdRp ที่ไม่มีกลไกตรวจสอบความถูกต้อง (Proofreading) จึงกลายพันธุ์และเปลี่ยนแอนติเจนได้บ่อย",
  },
  {
    id: "q03_1",
    chapter: "บทที่ 03",
    topic: "Parvoviridae",
    question: "เหตุใดเชื้อ Canine Parvovirus (CPV-2) จึงมักทำลายเซลล์ที่แบ่งตัวเร็ว เช่น เยื่อบุลำไส้และไขกระดูก?",
    options: [
      "เพราะไวรัสใช้ชั้นไขมันจากการแบ่งเซลล์สร้าง Envelope",
      "เพราะจีโนมเป็น ssDNA ต้องอาศัย Cellular DNA polymerase ของเซลล์ที่กำลังแบ่งตัวในนิวเคลียส",
      "เพราะไวรัสใช้ Penton fiber เจาะเฉพาะเซลล์ระยะ Mitosis",
      "เพราะไวรัสเพิ่มจำนวนใน Cytoplasm เท่านั้น",
    ],
    correctIndex: 1,
    explanation:
      "Parvovirus เป็น Naked ssDNA virus ที่ไม่มีเอนไซม์สร้าง DNA เอง จึงต้องอาศัยเซลล์ที่กำลังแบ่งตัว (S-phase) ในนิวเคลียส",
  },
  {
    id: "q03_2",
    chapter: "บทที่ 03",
    topic: "Adenoviridae",
    question: "เหตุใดสัตวแพทย์จึงนิยมใช้วัคซีน CAV-2 ป้องกันโรคตับอักเสบติดต่อ (CAV-1) ในสุนัข?",
    options: [
      "เพราะ CAV-2 ป้องกัน Parvovirus ได้ด้วย",
      "เพราะ CAV-2 ให้ความคุ้มครองข้ามสายพันธุ์ต่อ CAV-1 ได้โดยไม่เกิดภาวะกระจกตาขุ่นสีฟ้า (Blue eye)",
      "เพราะ CAV-1 เป็น Enveloped virus ที่ทำวัคซีนไม่ได้",
      "เพราะ CAV-2 ฆ่าเชื้อด้วย 1% Hypochlorite ได้",
    ],
    correctIndex: 1,
    explanation:
      "วัคซีน CAV-2 มีความใกล้เคียงทางแอนติเจนกับ CAV-1 จึงป้องกันข้ามสายพันธุ์ได้โดยไม่ก่อให้เกิด Immune complex corneal edema (Blue eye)",
  },
  {
    id: "q04_1",
    chapter: "บทที่ 04",
    topic: "Herpesviridae",
    question: "เอกลักษณ์สำคัญในการอยู่รอดของ Subfamily Alphaherpesvirinae (เช่น BHV-1, FHV-1) คือการแอบแฝง (Latency) ที่ใด?",
    options: [
      "ในเม็ดเลือดแดง",
      "ในเซลล์ประสาทและปมประสาท (Neurons / Trigeminal ganglia)",
      "ในเซลล์ตับ (Hepatocytes)",
      "ใน B-lymphocytes",
    ],
    correctIndex: 1,
    explanation:
      "Alphaherpesvirinae แอบแฝงตลอดชีวิตในเซลล์ประสาท (เช่น Trigeminal ganglion) และจะกลับมาแพร่เชื้อซ้ำได้เมื่อสัตว์เกิดความเครียด",
  },
  {
    id: "q04_2",
    chapter: "บทที่ 04",
    topic: "Pseudorabies (SuHV-1)",
    question: "เมื่อโค สุนัข หรือแมว (Secondary host) ติดเชื้อ Pseudorabies virus (SuHV-1) จากสุกร มักแสดงอาการจำเพาะใด?",
    options: [
      "ท้องเสียสีขาวและคอบิด",
      "อาการคันรุนแรงจนกัดแทะตัวเอง (Mad itch) และอัมพาต",
      "กระจกตาขุ่นสีฟ้า (Blue eye)",
      "ตุ่มฝีที่เต้านมรูปเกือกม้า",
    ],
    correctIndex: 1,
    explanation:
      "SuHV-1 ก่อโรค Pseudorabies ในสุกร (Primary host) แต่ในโค สุนัข แมว จะก่ออาการคันรุนแรงผิดปกติที่เรียกว่า Mad itch",
  },
  {
    id: "q05_1",
    chapter: "บทที่ 05",
    topic: "Asfarviridae (ASFV)",
    question: "ข้อใดกล่าวถูกต้องเกี่ยวกับเชื้อ African Swine Fever Virus (ASFV)?",
    options: [
      "มีวัคซีนเชื้อเป็นที่มีประสิทธิภาพสูงใช้กันทั่วโลก",
      "ทนทานต่อ pH 4–13 รอดในซากสุกรแช่แข็งได้นานถึง 15 ปี และมีเห็บอ่อนเป็นพาหะ",
      "ถูกทำลายง่ายที่ pH 5 ทันที",
      "เป็น Naked ssRNA virus ขนาดเล็ก",
    ],
    correctIndex: 1,
    explanation:
      "ASFV เป็น Enveloped complex dsDNA virus ที่ทน pH กว้างมาก (4-13) รอดในเนื้อแช่แข็งได้ถึง 15 ปี และปัจจุบันยังไม่มีวัคซีน",
  },
  {
    id: "q06_1",
    chapter: "บทที่ 06",
    topic: "Retroviridae",
    question: "เอนไซม์ใดของ Retrovirus (เช่น FeLV, FIV) ที่เปลี่ยนสาย +ssRNA ให้เป็น dsDNA เพื่อแทรกตัวเป็น Provirus?",
    options: [
      "RNA-dependent RNA polymerase",
      "Reverse transcriptase (RT)",
      "Neuraminidase (NA)",
      "Hemagglutinin-esterase (HE)",
    ],
    correctIndex: 1,
    explanation:
      "Retrovirus (Baltimore Class VI) ใช้ Reverse transcriptase สังเคราะห์ dsDNA จากสาย RNA แล้วใช้ Integrase แทรกเข้าสู่จีโนมโฮสต์",
  },
  {
    id: "q07_1",
    chapter: "บทที่ 07",
    topic: "Paramyxoviridae",
    question: "โปรตีนใดบน Envelope ของ Paramyxoviridae (เช่น CDV, NDV) ที่ทำให้เซลล์ที่ติดเชื้อหลอมรวมกันเป็น Syncytia?",
    options: [
      "Matrix protein (M)",
      "Fusion protein (F)",
      "Nucleoprotein (NP)",
      "Polymerase protein (L)",
    ],
    correctIndex: 1,
    explanation:
      "Fusion (F) protein ทำหน้าที่หลอมรวมเปลือกไวรัสเข้ากับเยื่อหุ้มเซลล์ และชักนำให้เซลล์ข้างเคียงหลอมรวมกันเป็น Giant cell (Syncytia)",
  },
  {
    id: "q08_1",
    chapter: "บทที่ 08",
    topic: "Orthomyxoviridae",
    question: "กลไกใดที่ทำให้ Influenza A virus เกิดสายพันธุ์ใหม่เปลี่ยน Subtype ของ H และ N จนเกิดการระบาดใหญ่ (Pandemic) ได้?",
    options: [
      "Point mutation ในโปรตีน M1",
      "Genetic reassortment (Antigenic shift) จากการสับเปลี่ยน RNA 8 segments",
      "การสร้าง Provirus ในสัตว์ปีก",
      "Antigenic drift ของโปรตีน NP",
    ],
    correctIndex: 1,
    explanation:
      "Influenza A มีจีโนมแยกเป็น 8 segments เมื่อติดเชื้อ 2 สายพันธุ์พร้อมกันในเซลล์เดียว (เช่น ในสุกร) จึงเกิดการสลับท่อน (Antigenic shift) ได้",
  },
  {
    id: "q09_1",
    chapter: "บทที่ 09",
    topic: "Coronaviridae (FIP)",
    question: "พยาธิกำเนิดสำคัญที่ทำให้ Feline enteric coronavirus (FECoV) กลายเป็นโรค FIP ที่รุนแรงถึงตายในแมวคือข้อใด?",
    options: [
      "การกลายพันธุ์ทำให้ไวรัสเปลี่ยนเป้าหมาย (Cell tropism) จาก Enterocytes ไปติดเชื้อใน Monocytes/Macrophages",
      "การเกิด Reassortment กับเชื้อ FeLV",
      "การสร้างสารพิษ NSP4 ในลำไส้",
      "การแอบแฝงในปมประสาทสมอง",
    ],
    correctIndex: 0,
    explanation:
      "FECoV กลายพันธุ์ทำให้สามารถเพิ่มจำนวนใน Macrophage/Monocyte ได้และแพร่กระจายผ่านกระแสเลือดเกิดเป็นหลอดเลือดอักเสบ (Wet/Dry FIP)",
  },
  {
    id: "q10_1",
    chapter: "บทที่ 10",
    topic: "Rhabdoviridae (Rabies)",
    question: "การตรวจชันสูตรโรคพิษสุนัขบ้าในเนื้อสมองจะมองหาพยาธิสภาพจำเพาะใด และไวรัสจับกับ Receptor ใดที่ปลายประสาท?",
    options: [
      "Negri bodies ในไซโทพลาซึม และจับกับ Acetylcholine receptor",
      "Intranuclear inclusion bodies และจับกับ Sialic acid",
      "Viroplasms และจับกับ ICAM-1",
      "Syncytia และจับกับ CD4",
    ],
    correctIndex: 0,
    explanation:
      "Rabies virus รูปกระสุนปืนจับกับ Nicotinic acetylcholine receptor ที่ NMJ เดินทางย้อนประสาทสู่สมองและสร้าง Negri bodies ในไซโทพลาซึม",
  },
  {
    id: "q10_2",
    chapter: "บทที่ 10",
    topic: "Birnaviridae (IBDV)",
    question: "เชื้อ Infectious Bursal Disease Virus (IBDV / Gumboro) ทำลายอวัยวะและเซลล์ใดในลูกไก่?",
    options: [
      "เซลล์ตับอ่อนในไก่โต",
      "Pre-B lymphocytes ใน Bursa of Fabricius ทำให้เกิดภูมิคุ้มกันบกพร่อง",
      "เซลล์ประสาทในสมองและไขสันหลัง",
      "เม็ดเลือดแดงในไขกระดูก",
    ],
    correctIndex: 1,
    explanation:
      "IBDV (Naked bisegmented dsRNA) ทำลาย Pre-B lymphocytes ใน Bursa of Fabricius เกิดภาวะ Viral bursectomy ในลูกไก่อายุ 3–6 สัปดาห์",
  },
  {
    id: "q11_1",
    chapter: "บทที่ 11",
    topic: "Flaviviridae (JEV & BVDV)",
    question: "ในวงจรของ Japanese Encephalitis Virus (JEV) สัตว์ชนิดใดเป็น Amplifying host และสัตว์ชนิดใดเป็น Dead-end host?",
    options: [
      "สุกรเป็น Amplifying host และม้า/คน เป็น Dead-end host",
      "ม้าเป็น Amplifying host และสุกรเป็น Dead-end host",
      "โคเป็น Amplifying host และนกน้ำเป็น Dead-end host",
      "สุนัขเป็น Amplifying host และยุงเป็น Dead-end host",
    ],
    correctIndex: 0,
    explanation:
      "สุกรและนกน้ำเพิ่มปริมาณไวรัสในเลือดสูงพอให้ยุง Culex ดูดไปแพร่ต่อได้ ส่วนม้าและคนเป็น Dead-end host ที่มีอาการสมองอักเสบแต่แพร่ต่อให้ยุงไม่ได้",
  },
  {
    id: "q12_1",
    chapter: "บทที่ 12",
    topic: "Reovirales (Rotavirus & BTV)",
    question: "เชื้อ Rotavirus ก่อให้เกิดอาการท้องเสีย (White scours) ในลูกสัตว์ผ่านกลไกใดเป็นหลัก?",
    options: [
      "ทำลาย Mature enterocytes ที่ปลาย Villi เกิด Villous atrophy ร่วมกับ NSP4 enterotoxin",
      "ทำลายกล้ามเนื้อหัวใจเฉียบพลัน",
      "ก่อให้เกิดหลอดเลือดอักเสบทั่วร่างกาย",
      "สร้าง Negri bodies ในลำไส้ใหญ่",
    ],
    correctIndex: 0,
    explanation:
      "Rotavirus (Naked 11-segmented dsRNA) ทำลาย enterocytes ปลาย villi ลดการดูดซึม ร่วมกับ NSP4 enterotoxin ที่กระตุ้นการหลั่งน้ำ",
  },
  {
    id: "q13_1",
    chapter: "บทที่ 13",
    topic: "Picornaviridae (FMDV vs SVDV)",
    question: "สารละลาย Sodium carbonate (Washing soda) ใช้ฆ่าเชื้อ FMDV ได้ผลดี แต่เหตุใดจึงใช้ไม่ได้ผลกับ SVDV?",
    options: [
      "เพราะ SVDV มีเปลือกไขมันหนา",
      "เพราะ SVDV (Genus Enterovirus) ทนทานต่อช่วง pH กว้างมากตั้งแต่ pH 2.5–12",
      "เพราะ FMDV เป็นไวรัส DNA",
      "เพราะ SVDV มี 7 serotypes",
    ],
    correctIndex: 1,
    explanation:
      "FMDV (Aphthovirus) แพ้กรด-ด่างจึงถูกทำลายด้วย Washing soda ได้ แต่ SVDV (Enterovirus) ทน pH 2.5–12 ต้องใช้ด่างเข้มข้น (Strong alkalis)",
  },
  {
    id: "q14_1",
    chapter: "บทที่ 14",
    topic: "Circoviridae & Roniviridae",
    question: "ข้อใดกล่าวถูกต้องเกี่ยวกับ Yellow head virus (YHV) ในกุ้ง และ Porcine circovirus 2 (PCV2) ในสุกร?",
    options: [
      "YHV มีรูปร่างท่อน (Bacilliform) มี Envelope ก่อโรคหัวเหลืองในกุ้ง ส่วน PCV2 เป็น Naked circular ssDNA ก่อโรค PMWS ในสุกร",
      "ทั้งคู่เป็น Naked dsDNA ที่ไม่ทนต่อสิ่งแวดล้อม",
      "YHV ติดต่อผ่านยุงก้นปล่อง ส่วน PCV2 ติดต่อทางเห็บอ่อน",
      "PCV2 มีจีโนมเป็น 8 segments",
    ],
    correctIndex: 0,
    explanation:
      "YHV (Roniviridae) เป็น Bacilliform enveloped +ssRNA ส่วน PCV2 (Circoviridae) เป็น Naked circular ssDNA ขนาดเล็กมากที่ทนทานสูง",
  },
  {
    id: "q15_1",
    chapter: "บทที่ 15",
    topic: "Prion (TSEs)",
    question: "เหตุใดความร้อนระดับ Autoclave ปกติ (121°C), Formalin และรังสี UV จึงไม่สามารถทำลาย Prion (PrP^Sc) ได้?",
    options: [
      "เพราะ Prion มีเปลือกหุ้มไขมันหนา 4 ชั้น",
      "เพราะ Prion เป็นอนุภาคโปรตีนล้วนที่ไม่มี DNA/RNA และพับตัวแบบ Beta-sheet ที่เสถียรสูงมาก",
      "เพราะ Prion ใช้ Reverse transcriptase ซ่อมแซมตัวเอง",
      "เพราะ Prion มีขนาดใหญ่กว่าแบคทีเรีย",
    ],
    correctIndex: 1,
    explanation:
      "Prion ไม่มีสารพันธุกรรม (DNA/RNA) จึงไม่ถูกทำลายด้วย UV หรือ Nuclease และโครงสร้าง Beta-sheet ทนต่อความร้อน Autoclave และสารเคมีทั่วไป",
  },
];
