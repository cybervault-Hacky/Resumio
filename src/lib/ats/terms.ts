/**
 * Skills, tools and methods that job descriptions ask for. One term per line, spellings that mean
 * the same separated by "|". The first spelling is the one shown.
 *
 * A spelling only counts with exactly these capitals when it starts with "=", because in lower
 * case it is an ordinary word ("excel", "react"). With "~" it must also stand in a list or after
 * words such as "in" and "with", because it is a single letter or as good as one.
 */
const TERM_LIST = `
JavaScript|=JS|ECMAScript
TypeScript|=TS
Python
Java
C++|CPP
C#|C Sharp
~C|Embedded C|C programming
.NET|dotnet|ASP.NET|.NET Core
PHP
Ruby on Rails|=Rails
=Ruby
Golang|~Go
=Rust
Kotlin
=Swift
Objective-C
Scala
~R|R programming|RStudio
MATLAB
Perl
=Dart
Flutter
React Native
=React|ReactJS|React.js
Angular|AngularJS
Vue.js|VueJS|=Vue
Next.js|NextJS
Node.js|NodeJS|=Node
Express.js|ExpressJS|=Express
Full stack|full-stack|fullstack
Front-end development|frontend development|front end|frontend
Back-end development|backend development|back end|backend
Django
=Flask
FastAPI
Spring Boot
Spring Framework|Spring MVC|=Spring
Hibernate
Laravel
HTML|HTML5
CSS|CSS3
SASS|SCSS
Tailwind CSS|Tailwind
Bootstrap
jQuery
WordPress
Shopify
Magento
GraphQL
REST API|RESTful API|RESTful|RESTful web services|=REST
Microservices|microservice architecture
gRPC
Android|Android development
iOS|iOS development
Unity|Unity3D
Unreal Engine
SQL
MySQL
PostgreSQL|Postgres
SQL Server|MSSQL|MS SQL
Oracle Database|Oracle DB|=Oracle
PL/SQL
MongoDB
Redis
Elasticsearch
Cassandra
DynamoDB
Snowflake
BigQuery
Redshift
Databricks
Apache Spark|=Spark|PySpark
Hadoop
=Hive|Apache Hive
Kafka
Airflow
dbt
ETL|ELT
Data warehousing|data warehouse
Data modelling|data modeling|data model
Data visualisation|data visualization
Data analysis|data analytics
Data engineering
Data science
Data governance
Data cleaning|data cleansing|data wrangling
Data mining
Machine learning|=ML
Deep learning
Natural language processing|=NLP
Computer vision
Generative AI|GenAI|Gen AI
Large language models|LLM
TensorFlow
PyTorch
scikit-learn|sklearn
Pandas
NumPy
Statistics|statistical analysis|statistical modelling|statistical modeling
A/B testing|AB testing|split testing
Regression analysis
Time series
Power BI
Tableau
Looker|Looker Studio|Google Data Studio
QlikView|Qlik Sense|Qlik
Metabase
=Excel|MS Excel|Microsoft Excel|Advanced Excel
VBA|Excel macros
Power Query
=DAX
=SAS
SPSS
Stata
Alteryx
Google Sheets
AWS|Amazon Web Services
Azure|Microsoft Azure
Google Cloud|=GCP|Google Cloud Platform
Docker
Kubernetes|K8s
Terraform
Ansible
Jenkins
GitHub Actions
GitLab|GitLab CI
CI/CD|continuous integration|CICD
Git
GitHub
Linux
Unix
Shell scripting|=Bash|bash scripting
PowerShell
Nginx
Prometheus
Grafana
Splunk
Datadog
DevOps
Site reliability|=SRE
Serverless
Agile|agile methodology|agile methodologies
Scrum
Kanban
Jira
Confluence
Selenium
Cypress
Playwright
Postman
JUnit
Pytest
Unit testing|unit tests|unit test
Test automation|automation testing|automated testing|automated tests
Manual testing
Regression testing
Performance testing|load testing
User acceptance testing|=UAT
Quality assurance|=QA
Software development life cycle|SDLC|software development lifecycle
Object-oriented programming|=OOP|=OOPS|object oriented design
Data structures
Algorithms|algorithm
System design
Cybersecurity|cyber security|information security
Penetration testing
=SIEM
ISO 27001
TCP/IP
CCNA
Active Directory
VMware
ITIL
ServiceNow
Technical support|IT support
Figma
Adobe XD
=Sketch
Photoshop|Adobe Photoshop
Illustrator|Adobe Illustrator
InDesign|Adobe InDesign
After Effects|Adobe After Effects
Premiere Pro|Adobe Premiere Pro|Adobe Premiere
Adobe Creative Suite|Adobe Creative Cloud|Creative Suite|Creative Cloud
Canva
Blender
CorelDRAW
UI/UX|UX/UI|UI and UX|UX design|UI design|user experience design|user interface design|UI/UX design
Wireframing|wireframes|wireframe
Prototyping|prototypes|prototype
User research
Usability testing
Design systems|design system
Typography
Motion graphics
Video editing
Graphic design
SEO|search engine optimisation|search engine optimization
SEM|search engine marketing
Google Ads|AdWords|Google AdWords
Meta Ads|Facebook Ads
Google Analytics|GA4
Google Tag Manager
Social media marketing|social media management|social media
Content marketing
Content writing|content creation
Copywriting
Email marketing
Digital marketing
Performance marketing
PPC|pay per click
Keyword research
Link building
Landing pages
Content calendar
Conversion rate optimisation|conversion rate optimization|conversion rate|=CRO
Affiliate marketing
Influencer marketing
Brand management|branding
Market research
Marketing automation
HubSpot
Mailchimp
Marketo
Lead generation
Campaign management
Public relations
Event management|event planning
CRM|customer relationship management
Salesforce
Zoho CRM|=Zoho
Business development
B2B|B2B sales
B2C|B2C sales
Inside sales
Field sales
Channel sales
Key account management|account management
Cold calling
Sales forecasting
Negotiation|negotiating|contract negotiation
Customer service|customer support|customer care
Customer success
Customer retention
Cross-selling|upselling|cross selling
Point of sale|=POS
Zendesk
Freshdesk
Tendering|tender management|bid management
Financial analysis
Financial modelling|financial modeling|financial models
Financial reporting|financial reports
Financial planning|FP&A|financial planning and analysis
Financial statements
Budgeting|budgets|budget management
Forecasting|forecasts
Variance analysis
Valuation|valuations
Accounting|accountancy
Bookkeeping|book-keeping
Accounts payable
Accounts receivable
General ledger
Reconciliation|bank reconciliation|account reconciliation|reconciling|reconciled
Journal entries
Month-end closing|month end close|month-end close|monthly closing
Cash flow|cash flow management
Working capital|working capital management
Cost accounting|costing|cost analysis
Internal audit|internal auditing
Statutory audit
Auditing|audit
Taxation|income tax|direct tax|indirect tax
GST|goods and services tax
TDS|tax deducted at source
Ind AS|Indian Accounting Standards
IFRS
GAAP|US GAAP
Tally|Tally ERP|TallyPrime|Tally Prime
QuickBooks
Zoho Books
SAP FICO|SAP FI|SAP FI/CO
SAP MM
SAP SD
SAP HANA|S/4HANA|SAP S/4HANA
SAP
NetSuite
Payroll|payroll processing|payroll management
Invoicing|invoice processing|invoices
Credit analysis|credit risk|credit appraisal
Risk management|risk assessment|risk analysis
Treasury
Investment banking
Equity research
Portfolio management
Mutual funds
KYC|know your customer
Anti-money laundering|=AML
Underwriting
Claims processing|claims management
MIS reporting|=MIS|MIS reports
Companies Act
Chartered Accountant|~CA|qualified CA
=CPA
=CFA
Recruitment|recruiting
Talent acquisition
Onboarding|employee onboarding|induction
Employee relations
Employee engagement
Performance management|performance appraisal|performance appraisals
Compensation and benefits
HRIS|HRMS|human resource information system
Labour law|labor law|labour laws|labour legislation
Learning and development|=L&D|training and development
Workday
SuccessFactors
Statutory compliance
Succession planning
Supply chain|supply chain management
Logistics|logistics management
Procurement|purchasing
Strategic sourcing|sourcing
Vendor management|supplier management|vendor development
Inventory management|inventory control|stock control|stock management
Warehouse management|warehousing|warehouse operations
Demand planning|demand forecasting
Production planning|production planning and control
Order management|order processing|order fulfilment|order fulfillment
Import and export|import export|export documentation
Customs clearance|customs
Fleet management
S&OP|sales and operations planning
ERP|enterprise resource planning
Lean manufacturing|lean management|lean principles|=Lean
Six Sigma
Kaizen
=5S
Continuous improvement
Process improvement|process optimisation|process optimization|process improvements
Project management
Programme management|program management
PMP
PRINCE2
Microsoft Project|MS Project
Stakeholder management|stakeholder engagement
Change management
Business analysis
Requirements gathering|requirement gathering|requirements analysis|requirement analysis
KPIs|KPI|key performance indicators
SLA|service level agreement|SLAs
SOPs|SOP|standard operating procedures
Quality control|=QC
Quality management|quality management system|=QMS
ISO 9001
Root cause analysis|=RCA
CAPA
FMEA
Statistical process control|=SPC
Contract management
Facility management|facilities management
Health and safety|=EHS|=HSE|occupational health
AutoCAD
SolidWorks
CATIA
Creo|PTC Creo
ANSYS
Revit
STAAD Pro|STAAD
ETABS
Primavera
=BIM|building information modelling|building information modeling
SCADA
PLC|PLC programming
=HMI
CNC|CNC programming|CNC machining
GD&T
Finite element analysis|=FEA
=CFD|computational fluid dynamics
Mechanical design
Structural design|structural analysis
Quantity surveying|bill of quantities|=BOQ
Site supervision|site management
Preventive maintenance|preventative maintenance
HVAC
Embedded systems
Arduino
Raspberry Pi
Verilog|VHDL
FPGA
PCB design|=PCB
Simulink
IoT|internet of things
Robotics
Instrumentation
Injection moulding|injection molding
Patient care
Electronic health records|=EMR|=EHR|electronic medical records
Clinical research|clinical trials
Good manufacturing practice|=GMP|cGMP
Pharmacovigilance
Medical coding
Medical billing
Infection control
Medication administration
Phlebotomy
=BLS|basic life support
=ACLS
HPLC
=PCR
Microbiology
Regulatory affairs
Lesson planning|lesson plans
Classroom management
Curriculum development|curriculum design|curriculum planning
Student assessment
Special education
Learning management system|=LMS
E-learning
Instructional design
CBSE
ICSE
IELTS
Microsoft Office|MS Office|Office 365|Microsoft 365
PowerPoint|MS PowerPoint|Microsoft PowerPoint
Microsoft Word|MS Word|=Word
Microsoft Outlook|MS Outlook|=Outlook
Google Workspace|G Suite
Data entry
Office administration|office management
Calendar management
Front desk|front office
Legal research
Contract drafting|drafting contracts
Litigation
Intellectual property
Corporate law
Due diligence
Regulatory compliance|compliance
Report writing
Technical writing|technical documentation
Proofreading
Translation
Transcription
Photography
Food safety|=HACCP|=FSSAI
Housekeeping
Visual merchandising
Store operations|store management
`;

export interface Spelling {
  text: string;
  /** "exact": capitals matter. "listed": they matter, and the words around it do too. */
  rule: "any" | "exact" | "listed";
}

export const TERMS: Spelling[][] = TERM_LIST.trim()
  .split("\n")
  .map((line) =>
    line.split("|").map((spelling): Spelling => {
      if (spelling.startsWith("=")) return { text: spelling.slice(1), rule: "exact" };
      if (spelling.startsWith("~")) return { text: spelling.slice(1), rule: "listed" };
      return { text: spelling, rule: "any" };
    }),
  );

/** Degrees. `asked` finds them in a job description, `held` in a resume. */
export const DEGREES: { name: string; asked: RegExp; held: RegExp }[] = [
  {
    name: "B.Ed",
    asked: /\bB\.?\s?Ed\b|\bBachelor of Education\b/,
    held: /\bB\.?\s?Ed\b|\bBachelor of Education\b/i,
  },
  {
    name: "B.E. or B.Tech",
    asked:
      /\bB\.\s?E\b|\bBE\s*(?:[/,(]|or\b|in\b)|\bB\.?\s?Tech\b|\bBachelor of (?:Technology|Engineering)\b/,
    held: /\bB\.?\s?E\b|\bB\.?\s?Tech\b|\bBachelor of (?:Technology|Engineering)\b/i,
  },
  {
    name: "MBA",
    asked: /\bMBA\b|\bPGDM\b|\bMaster of Business Administration\b/,
    held: /\bMBA\b|\bPGDM\b|\bMaster of Business Administration\b/i,
  },
  {
    name: "Bachelor's degree",
    asked: /\bbachelor|\bgraduat(?:e|ion) (?:degree|in)\b|\bany graduate\b|\bB\.?\s?(?:Sc|Com|A|CA|BA)\b\.?/i,
    held: /\bbachelor|\bgraduat(?:e|ion)\b|\bB\.?\s?(?:Tech|E|Sc|Com|A|CA|BA|Arch|Pharm|Ed|Des)\b|\bLL\.?B\b|\bMBBS\b/i,
  },
  {
    name: "Master's degree",
    asked: /\bmaster['’]?s\b|\bpost[- ]?graduat/i,
    held: /\bmaster(?:['’]?s| of)\b|\bpost[- ]?graduat|\bM\.?\s?(?:Tech|E|Sc|Com|A|CA|BA|S)\b|\bPGDM\b/i,
  },
  { name: "PhD", asked: /\bPh\.?\s?D\b|\bdoctorate\b/i, held: /\bPh\.?\s?D\b|\bdoctorate\b/i },
  { name: "Diploma", asked: /\bdiploma\b/i, held: /\bdiploma\b/i },
];

/**
 * Words that end the name of a skill: "vendor management", "tax planning". Together with the words
 * before them they find skills that are not in the list above.
 */
export const SKILL_ENDINGS = new Set(
  `accounting acquisition administration analysis analytics architecture assessment assurance audit auditing
  automation billing budgeting calibration care coding commissioning compliance control coordination counselling
  counseling design development diagnostics documentation drafting editing engineering estimation fabrication
  forecasting governance inspection installation integration logistics machining maintenance management
  manufacturing marketing merchandising migration modelling modeling monitoring negotiation optimisation
  optimization packaging payable planning procurement production programming receivable reconciliation recruitment
  regulations reporting research safety sales scheduling security simulation sourcing strategy supervision
  surveying taxation testing therapy training troubleshooting underwriting validation valuation visualisation
  visualization warehousing welding writing`.split(/\s+/),
);

/** Common words that still name a skill in front of one of those endings: "product design". */
export const SKILL_BEGINNINGS = new Set(
  `application brand business client commercial content contract cost customer database document employee
  equipment event information market material network order performance platform process product project resource
  retail site software store system vendor`.split(/\s+/),
);

/** Words that say nothing about a skill: grammar, job-advert phrases, traits and places. */
export const COMMON_WORDS = new Set(
  `a about above across act action active actively activities activity actual ad add added additional address adhere
  advanced advantage after again age agency agenda ahead aim align aligned all allow along alongside already also
  always am ambitious among amount an analytical and annual annually any anyone anything applicable applicant
  applicants application applications apply appreciate appreciated approach appropriate approximately april are area
  areas around as aspect aspects assigned assist assisting assistant associate associates assure at attention
  attitude attractive august availability available average award based basic basics basis be bachelor because become
  been before behalf being below benefits best better between beyond big bonus both brand brief bring broad build
  building business businesses but buy by call calls can candidate candidates capability capable career careers carry
  case cases central certain certificate certification certifications certified challenge challenges challenging
  change changes chance check chief city clear clearly client clients close closely collaborate collaborating
  collaboration collaborative colleague colleagues college come comfortable commercial commitment committed common
  communicate communication communications community companies company compensation competitive complete completed
  completing complex comprehensive computer concept concepts conduct conducting confidence confident connect consider
  consistent consistently contact contacts continue continuous continuously contract contracts contribute
  contributing contribution cooperation coordinate coordinating coordinator core corporate cost costs country course
  create creating creative creativity critical cross cross-functional culture current currently customer customers
  cutting-edge cv daily date dates day days deadline deadlines deal december decision decisions dedicated deep define
  degree delhi deliver deliverables delivering delivery demand demonstrable demonstrate demonstrated department
  departments depth description design designation desirable desire desired detail detail-oriented detailed details
  detail determine develop developing development different digital direct directly director discipline discuss
  discussion diverse diversity do document documents domain driven drive driving due duration during duties duty
  dynamic each eager ease easily education effective effectively efficiency efficient efficiently effort efforts
  either eligibility eligible email employee employees employer employers employment enable encourage end end-to-end
  energetic engage engaged engagement engineer engineers english enhance ensure ensuring enter enterprise enthusiasm
  enthusiastic entire entry environment environments equal equipment equivalent especially essential establish
  established etc ethic ethics evaluate even events every everyone everything evolving exact example examples
  exceed excel excellence excellent exceptional excited exciting execute executing execution executive exercise
  existing expand expect expectations expected experience experienced experiences expert expertise experts explain
  explore exposure external extra eye face facilitate fair familiar familiarity fast fast-paced february feedback
  feel few field fields file files final find firm first fit five flexible flexibility focus focused follow following
  for form formal format forward foster four frame framework frameworks free freedom freelance freshers friday from
  full full-time fully function functional functions fun fundamental further future gain gender general get give given
  global go goal goals good government grade great group groups grow growing growth guide guidance guidelines handle
  handling hands-on happy hard hard-working have having head health healthy help helping here high high-quality
  higher highest highly hire hiring his her their its holiday holidays home honest hour hours how however human hybrid
  hyderabad idea ideas ideal ideally identify identifying if immediate immediately impact implement implementation
  implementing important improve improved improvement improvements improving in incentive incentives include included
  includes including income increase increasing independent independently india indian individual individuals
  industries industry inform information initiate initiative initiatives innovation innovative input inputs insight
  insights install instruction instructions insurance integrity intended interact interest interested interesting
  interfaces internal international internship interpersonal interview into introduce investigate involve involved
  involves is issue issues it item items january job jobs join joiner joiners joining july june junior just keen keep
  keeping key know knowledge knowledgeable large largest latest lead leader leaders leadership leading learn learning
  least leave less level levels leverage life like limited line lines list little live local locality location
  locations logical long look looking low lpa made main maintain maintaining major make making manage managed manager
  managers managing manner manual many march market markets master match material materials matter matters maximum may
  me mean meaningful means measure measures medical medium meet meeting meetings member members mentor mentoring
  method methods metrics middle might mindset minimum mission mobile model models modern monday month monthly months
  more most motivated move multiple multi multitask multitasking mumbai must my national nature near necessary need
  needed needs network new next nice night no non norms north not note notice november now number numbers objective
  objectives obtain october of off offer offered offers office officer official offline often on on-site one ongoing
  online onsite only open operate operating operation operational operations opportunities opportunity optimal or
  oral orders order organisation organisational organisations organise organised organization organizational
  organizations organize organized organizing orientation oriented origin other others our out outcome outcomes
  outlined output outside outstanding over overall oversee overseeing own owner ownership package paced page paid part
  part-time participate particular partner partners partnership parts passion passionate past pay people per perform
  performance performing period perks permanent person personal personnel perspective phase phone physical pioneer
  place plan plans platform platforms play please plus point points policies policy portfolio position positions
  positive possess possesses possible post potential power practical practice practices prefer preferable preferably
  preferred preparation prepare prepared preparing presence present presentation presentations presenting previous
  primary prior priorities prioritise prioritize priority pro proactive proactively problem problems problem-solving
  procedure procedures process processes produce product products profession professional professionalism professionals
  proficiency proficient profile profiles profit program programme programmes programs progress project projects
  promote prompt proper properly proposal proposals proposed prospective protect proven provide provided providing
  public pune purpose qualification qualifications qualified qualify quality quarter quarterly question questions
  quick quickly quite race raise range rapid rapidly rate rates reach read ready real real-time recent recommend
  recommendations record records recruit recruiter reduce region regional regions regular regularly related relation
  relations relationship relationships relevant reliable religion remote report reporting reports represent request
  requests require required requirement requirements requires requiring resolution resolve resolving resource
  resourceful resources respect respond response responsibilities responsibility responsible rest result results
  resume retail return review reviewing reviews reward rewarding right role roles room round routine rules run running
  salary sale same satisfaction saturday scale schedule schedules school science scope screen second section sector
  secure see seek seeking select selected selection self self-motivated self-starter send senior sense september
  serve service services set sets setting several shall shape share sharing she he shift shifts short should show
  sign significant similar simple since single site sites situation situations six size skill skilled skills small
  smart smooth so social society soft software solid solution solutions solve solving some someone something soon
  sound source sources south space speak speaking special specialist specific specifications specified speed spirit
  staff stage stakeholder stakeholders standard standards start start-up startup state statement status stay step
  steps still store stores strategic strategies strength strengths strong strongly structure structured student
  students study style subject submission submit success successful successfully such suitable suite summary sunday
  supervise supervisor support supported supporting sure system systems table take taking talent talented target
  targets task tasks team teams team-oriented teamwork technical technique techniques technologies technology tell
  ten term terms test tests than thank that the them then there these they thing things think thinking third this
  those three thrive through throughout thursday time timely times timelines title to today together tool tools top
  topic total touch toward towards track tracking trade trained trainee transform travel trends trust tuesday turn
  two type types ultimately under understand understanding unique unit university up update updated updates updating
  upload upon us usage use used useful user users uses using utilise utilize vacancy value values variety various
  vast vendor vendors verbal verify very via view vision visit visits vital want warehouse was way ways we website
  wednesday week weekend weekends weekly weeks welcome well were west what when where whether which while who whole
  whom whose why wide will willing willingness win with within without work worked worker workers working workplace
  works world worldwide would write written year yearly years yes you young your yourself zone
  ahmedabad bangalore bengaluru chandigarh chennai coimbatore gurgaon gurugram indore jaipur kochi kolkata lucknow
  nagpur nashik noida surat thane trivandrum vadodara visakhapatnam vizag maharashtra karnataka gujarat telangana
  kerala rajasthan punjab haryana usa uk uae singapore dubai europe asia america american british
  ctc inr usd rs am pm eoe hr it id ids faq wfh asap ltd pvt llp inc jd dob nda apply cv ug pg na tbd vs ie eg
  hindi marathi tamil telugu kannada bengali gujarati malayalam language languages fluent fluency
  accuracy accurate adaptability adaptable agile-minded analyse analyze analysing analyzing arrange arranging
  attend attending audience behaviour behavior capacity charge collect collecting compile compiling concerned
  consult correct cover daily-basis database deploy designing display distribute engagement-driven ensures estimate
  evaluate evaluating examine fresher freshly generate generating greet guiding inspect inspecting instruct interpret
  introduce investigate knowhow leads liaise liaising listen maintains manages monitor monitors motivate observe
  obtain operate operator operators oversight perform performs planning-related prepares processing promoting propose
  reviewed reviews stay stays strive successfully supervising supports teach teaching translate translating
  understands upcoming utilizing utilising validate verifying writes optimise optimize optimising optimizing streamline streamlining maximise
  maximize minimise minimize strengthen boost achieve achieving accelerate transform transforming solving
  developer developers hospital hospitals clinic school institute academy grade grades council board registration unit
  building private analyst accountant teacher nurse designer consultant architect technician trainer administrator
  representative`.split(/\s+/),
);
